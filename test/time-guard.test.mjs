import assert from 'node:assert/strict'
import http from 'node:http'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import test from 'node:test'
import { analyzeTimeRange, findSqlPlaceholder } from '../lib/sql.js'
import {
  CONNECTION_TEST_TIMEOUT_MS,
  DEFAULT_TIMEOUT_MS,
  validateReadOnlySql,
  validateTimeRange,
} from '../lib/adapters.js'
import { StudioStore } from '../lib/store.js'
import { StudioService } from '../lib/studio.js'

class MemoryCredentials {
  constructor() {
    this.records = new Map()
  }

  async readRecord(key) { return this.records.get(key) }

  async modifyRecord(key, mutate) {
    const next = await mutate(this.records.get(key))
    if (next !== undefined) this.records.set(key, next)
    return next
  }

  async deleteRecord(key) { this.records.delete(key) }

  async listRecords() {
    return [...this.records].map(([key, record]) => ({ key, kind: record.kind }))
  }
}

test('time-range analysis recognizes relative, absolute and missing bounds', () => {
  const relativeTd = analyzeTimeRange('SELECT _wstart AS ts, AVG(temp) AS avg FROM meters WHERE ts >= NOW() - 24h INTERVAL(1h)')
  assert.equal(relativeTd.applicable, true)
  assert.equal(relativeTd.hasTimeFilter, true)
  assert.equal(relativeTd.relativeTime, true)
  assert.deepEqual(relativeTd.timeColumns, ['ts'])

  const relativeInflux = analyzeTimeRange("SELECT date_bin(INTERVAL '1 hour', time) AS ts, avg(value) AS v FROM cpu WHERE time >= now() - INTERVAL '24 hours' GROUP BY 1")
  assert.equal(relativeInflux.hasTimeFilter, true)
  assert.equal(relativeInflux.relativeTime, true)
  assert.deepEqual(relativeInflux.timeColumns, ['time'])

  const absolute = analyzeTimeRange("SELECT * FROM meters WHERE ts BETWEEN '2026-12-01T00:00:00Z' AND '2026-12-02T00:00:00Z'")
  assert.equal(absolute.hasTimeFilter, true)
  assert.equal(absolute.relativeTime, false)

  const cte = analyzeTimeRange('WITH x AS (SELECT ts, voltage FROM meters WHERE ts >= NOW() - 1d) SELECT * FROM x')
  assert.equal(cte.applicable, true)
  assert.equal(cte.hasTimeFilter, true)

  const limited = analyzeTimeRange('SELECT * FROM meters LIMIT 10')
  assert.equal(limited.applicable, true)
  assert.equal(limited.hasTimeFilter, false)
  assert.equal(limited.hasLimit, true)

  const joinOnly = analyzeTimeRange("SELECT * FROM a JOIN b ON a.ts = b.ts WHERE a.location = 'x' LIMIT 5")
  assert.equal(joinOnly.hasTimeFilter, false, 'time-column joins are not time bounds')
})

test('time-range analysis exempts metadata, CTE-only and system-table queries', () => {
  for (const sql of [
    'SHOW TABLES',
    'DESCRIBE meters',
    'EXPLAIN SELECT * FROM meters',
    'SELECT 1',
    'WITH x AS (SELECT 1) SELECT * FROM x',
    'SELECT table_name FROM information_schema.tables',
    'SELECT EXTRACT(YEAR FROM ts)',
  ]) {
    assert.equal(analyzeTimeRange(sql).applicable, false, sql)
  }
})

test('placeholder syntax is rejected while casts and quoted literals are allowed', () => {
  const td = { kind: 'tdengine', database: 'demo', superTable: 'meters' }
  for (const sql of [
    'SELECT * FROM meters WHERE ts >= {{start}}',
    'SELECT * FROM meters WHERE ts >= ${start}',
    'SELECT * FROM meters WHERE ts >= :start',
  ]) {
    assert.notEqual(findSqlPlaceholder(sql), null, sql)
    assert.throws(
      () => validateReadOnlySql(sql, td),
      (error) => error.code === 'sql-placeholder' && /NOW\(\) - 24h/.test(error.message),
    )
  }
  const allowed = "SELECT ts::timestamp AS t, '{{x}}' AS label FROM meters WHERE ts >= NOW() - 24h"
  assert.equal(findSqlPlaceholder(allowed), null)
  assert.match(validateReadOnlySql(allowed, td), /SELECT/)
})

test('time-range guard rejects unbounded scans and warns for bounded or absolute queries', () => {
  const td = { kind: 'tdengine', database: 'demo', superTable: 'meters' }
  const influx = { kind: 'influxdb3', database: 'metrics', superTable: '' }
  assert.throws(
    () => validateTimeRange('SELECT * FROM meters', td),
    (error) => error.code === 'sql-time-range' && /NOW\(\) - 24h/.test(error.message) && /20 秒/.test(error.message),
  )
  assert.throws(() => validateTimeRange('SELECT COUNT(*) FROM meters', td), (error) => error.code === 'sql-time-range')
  assert.throws(
    () => validateTimeRange('SELECT * FROM cpu', influx),
    (error) => error.code === 'sql-time-range' && /now\(\) - INTERVAL '24 hours'/.test(error.message),
  )
  const missing = validateTimeRange('SELECT * FROM meters LIMIT 10', td)
  assert.deepEqual(missing.warnings.map((warning) => warning.code), ['time-range-missing'])
  const absolute = validateTimeRange("SELECT * FROM meters WHERE ts BETWEEN '2026-12-01' AND '2026-12-02'", td)
  assert.deepEqual(absolute.warnings.map((warning) => warning.code), ['time-range-absolute'])
  const relative = validateTimeRange('SELECT * FROM meters WHERE ts >= NOW() - 24h', td)
  assert.deepEqual(relative.warnings, [])
  assert.equal(relative.hasTimeFilter, true)
  assert.equal(relative.relativeTime, true)
  assert.deepEqual(validateTimeRange('SHOW TABLES', td).warnings, [])
})

test('report saving uses the same time guard and query results carry warnings', async () => {
  const server = http.createServer(async (req, res) => {
    const chunks = []
    for await (const chunk of req) chunks.push(chunk)
    const sql = Buffer.concat(chunks).toString('utf8')
    res.setHeader('Content-Type', 'application/json')
    if (sql.includes('SELECT 1 AS ok')) {
      res.end(JSON.stringify({ code: 0, rows: 1, column_meta: [['ok', 'INT', 4]], data: [[1]] }))
      return
    }
    res.end(JSON.stringify({
      code: 0, rows: 2,
      column_meta: [['ts', 'TIMESTAMP', 8], ['voltage', 'FLOAT', 4]],
      data: [['2026-12-25T00:00:00.000Z', 220], ['2026-12-25T01:00:00.000Z', 221]],
    }))
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  const dir = await mkdtemp(path.join(tmpdir(), 'database-studio-time-guard-'))
  try {
    const service = new StudioService({
      store: new StudioStore({ file: path.join(dir, 'store.sqlite') }),
      credentials: new MemoryCredentials(),
    })
    const connection = await service.saveConnection({
      name: 'meters', kind: 'tdengine', url: `http://127.0.0.1:${server.address().port}`,
      database: 'demo', username: 'root', password: 'secret',
    })
    await assert.rejects(
      () => service.queryForAgent(connection.id, 'SELECT * FROM meters'),
      (error) => error.code === 'sql-time-range',
    )
    const limited = await service.queryForAgent(connection.id, 'SELECT * FROM meters LIMIT 5')
    assert.deepEqual(limited.warnings.map((warning) => warning.code), ['time-range-missing'])
    const absolute = await service.queryForAgent(connection.id, "SELECT ts, voltage FROM meters WHERE ts >= '2026-12-01T00:00:00Z'")
    assert.deepEqual(absolute.warnings.map((warning) => warning.code), ['time-range-absolute'])
    const relative = await service.queryForAgent(connection.id, 'SELECT ts, voltage FROM meters WHERE ts >= NOW() - 24h')
    assert.deepEqual(relative.warnings, [])

    await assert.rejects(
      () => service.saveReport({
        name: '无界', connectionId: connection.id, sql: 'SELECT * FROM meters', chartType: 'line',
      }),
      (error) => error.code === 'sql-time-range',
    )
    await assert.rejects(
      () => service.saveReport({
        name: '占位符', connectionId: connection.id,
        sql: 'SELECT * FROM meters WHERE ts >= {{start}}', chartType: 'line',
      }),
      (error) => error.code === 'sql-placeholder',
    )
    const saved = await service.saveReport({
      name: '相对窗口', connectionId: connection.id,
      sql: 'SELECT ts, voltage FROM meters WHERE ts >= NOW() - 24h',
      chartType: 'line', xField: 'ts', yFields: ['voltage'],
    })
    const run = await service.runReport({ id: saved.id })
    assert.deepEqual(run.warnings, [])
  } finally {
    server.closeAllConnections?.()
    await new Promise((resolve) => server.close(resolve))
    await rm(dir, { recursive: true, force: true })
  }
})

test('query timeouts abort and report timeout guidance', async () => {
  const server = http.createServer(() => {})
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  const dir = await mkdtemp(path.join(tmpdir(), 'database-studio-timeout-'))
  try {
    const service = new StudioService({
      store: new StudioStore({ file: path.join(dir, 'store.sqlite') }),
      credentials: new MemoryCredentials(),
      timeoutMs: 40,
    })
    const connection = await service.saveConnection({
      name: 'slow', kind: 'tdengine', url: `http://127.0.0.1:${server.address().port}`,
      database: 'demo', username: 'root', password: 'secret',
    })
    await assert.rejects(
      () => service.queryForAgent(connection.id, 'SELECT ts, voltage FROM meters WHERE ts >= NOW() - 24h'),
      (error) => error.code === 'db-timeout'
        && /查询已中止/.test(error.message)
        && /更小的时间范围/.test(error.message),
    )
    assert.equal(DEFAULT_TIMEOUT_MS, 20000)
    assert.equal(CONNECTION_TEST_TIMEOUT_MS, 10000)
  } finally {
    server.closeAllConnections?.()
    await new Promise((resolve) => server.close(resolve))
    await rm(dir, { recursive: true, force: true })
  }
})
