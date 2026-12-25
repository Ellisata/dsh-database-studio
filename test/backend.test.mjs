import test from 'node:test'
import assert from 'node:assert/strict'
import http from 'node:http'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { StudioStore } from '../lib/store.js'
import { StudioService } from '../lib/studio.js'
import { normalizeConnectionAddress, validateReadOnlySql } from '../lib/adapters.js'
import { RPC_ACTIONS } from '../shared/rpc-actions.js'
import { readEntityRows } from './sqlite-inspect.mjs'

class MemoryCredentials {
  constructor() { this.records = new Map() }
  async readRecord(key) { return this.records.get(key) }
  async modifyRecord(key, mutate) {
    const next = await mutate(this.records.get(key))
    if (next === undefined) return this.records.get(key)
    this.records.set(key, next)
    return next
  }
  async deleteRecord(key) { this.records.delete(key) }
}

async function listen(handler) {
  const server = http.createServer(handler)
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  const address = server.address()
  return { server, url: `http://127.0.0.1:${address.port}` }
}

async function readBody(req) {
  const chunks = []
  for await (const chunk of req) chunks.push(chunk)
  return Buffer.concat(chunks).toString('utf8')
}

function tdResponse(res, payload, status = 200) {
  res.writeHead(status, { 'Content-Type': 'application/json' })
  res.end(JSON.stringify(payload))
}

const tdQueries = []
const td = await listen(async (req, res) => {
  const body = await readBody(req)
  tdQueries.push(body)
  if (req.url.startsWith('/rest/sql/demo')) {
    if (req.headers.authorization !== `Basic ${Buffer.from('root:td-secret').toString('base64')}`) {
      tdResponse(res, { code: 0x0357, desc: 'Authentication failure' }, 401)
      return
    }
    if (body.startsWith('DESCRIBE')) {
      tdResponse(res, {
        code: 0, rows: 3,
        column_meta: [['field', 'VARCHAR', 64], ['type', 'VARCHAR', 32], ['length', 'INT', 4], ['note', 'VARCHAR', 32]],
        data: [['ts', 'TIMESTAMP', 8, ''], ['voltage', 'FLOAT', 4, ''], ['location', 'VARCHAR', 24, 'TAG']],
      })
      return
    }
    if (body.includes('SELECT 1 AS ok')) {
      tdResponse(res, { code: 0, rows: 1, column_meta: [['ok', 'INT', 4]], data: [[1]] })
      return
    }
    if (body.trim() === 'SHOW STABLES') {
      tdResponse(res, {
        code: 0, rows: 2,
        column_meta: [['name', 'VARCHAR', 64], ['created_time', 'TIMESTAMP', 8]],
        data: [['meters', '2026-01-01T00:00:00.000Z'], ['meter_alarms', '2026-01-01T00:00:00.000Z']],
      })
      return
    }
    if (body.includes('FROM meters')) {
      tdResponse(res, {
        code: 0, rows: 3,
        column_meta: [['ts', 'TIMESTAMP', 8], ['voltage', 'FLOAT', 4]],
        data: [['2026-01-01T00:00:00.000Z', 220.5], ['2026-01-01T01:00:00.000Z', 221.25], ['2026-01-01T02:00:00.000Z', 219.75]],
      })
      return
    }
    tdResponse(res, { code: 0, rows: 0, column_meta: [], data: [] })
    return
  }
  tdResponse(res, { code: 0x0216, desc: 'syntax error' })
})

const influxQueries = []
const influx = await listen(async (req, res) => {
  const body = await readBody(req)
  influxQueries.push({ url: req.url, body, authorization: req.headers.authorization })
  if (req.url !== '/api/v3/query_sql') {
    res.writeHead(404)
    res.end('not found')
    return
  }
  if (req.headers.authorization !== 'Bearer influx-token') {
    res.writeHead(401, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({ error: 'unauthorized' }))
    return
  }
  let payload
  try { payload = JSON.parse(body) } catch { payload = null }
  const sql = payload?.q || ''
  res.writeHead(200, { 'Content-Type': 'application/json' })
  if (sql.includes('SELECT 1 AS ok')) {
    res.end(JSON.stringify([{ ok: 1 }]))
  } else if (sql.includes('information_schema.tables')) {
    res.end(JSON.stringify([{ table_name: 'cpu' }, { table_name: 'memory' }]))
  } else if (sql.includes('information_schema.columns')) {
    res.end(JSON.stringify([
      { column_name: 'time', data_type: 'Timestamp(Nanosecond, None)' },
      { column_name: 'value', data_type: 'Float64' },
    ]))
  } else {
    res.end(JSON.stringify([
      { time: '2026-01-01T00:00:00Z', value: 1.5 },
      { time: '2026-01-01T01:00:00Z', value: 2.25 },
    ]))
  }
})

const tmp = await mkdtemp(path.join(tmpdir(), 'database-studio-studio-test-'))
const file = path.join(tmp, 'store.sqlite')
const credentials = new MemoryCredentials()
const store = new StudioStore({ file })
const service = new StudioService({ store, credentials })

let tdConnection
let influxConnection

test('connection address and SQL validation', () => {
  assert.equal(normalizeConnectionAddress('127.0.0.1:6041/rest/sql', 'tdengine'), 'http://127.0.0.1:6041')
  assert.equal(normalizeConnectionAddress('https://example.com/influx/api/v3/query_sql/', 'influxdb3'), 'https://example.com/influx')
  assert.throws(() => normalizeConnectionAddress('ftp://example.com', 'tdengine'), /仅支持 http/)
  assert.throws(() => normalizeConnectionAddress('http://u:p@example.com', 'tdengine'), /内嵌/)
  const td = { id: 'c1', kind: 'tdengine', superTable: 'meters', database: 'demo' }
  assert.match(validateReadOnlySql("SELECT 'delete drop table' AS text FROM meters", td), /SELECT/)
  assert.throws(() => validateReadOnlySql('DELETE FROM meters', td), /只读/)
  assert.throws(() => validateReadOnlySql('SELECT * FROM meters; DROP TABLE meters', td), /一条 SQL/)
  assert.match(validateReadOnlySql('WITH x AS (SELECT voltage FROM meters) SELECT AVG(voltage) AS v FROM x', td), /^WITH/)
  assert.match(validateReadOnlySql('SELECT * FROM meters WHERE x = 1 -- delete\n', td), /-- delete/)
  assert.match(validateReadOnlySql('SELECT * FROM meters WHERE label = \'drop table x\'', { kind: 'tdengine', database: 'demo', superTable: 'other' }), /drop table x/)
  // TDengine connections are database-level: any super table in the database is in scope.
  assert.match(validateReadOnlySql('SELECT * FROM other', td), /SELECT/)
  assert.match(validateReadOnlySql('SELECT * FROM meter_alarms', { kind: 'tdengine', database: 'demo', superTable: '' }), /SELECT/)
  assert.match(validateReadOnlySql('SHOW TABLES', { kind: 'influxdb3', database: 'demo' }), /^SHOW/)
})

test('save, inspect, and test TDengine connection without persisting secrets to SQLite', async () => {
  tdConnection = await service.saveConnection({
    name: '车间电表', kind: 'tdengine', url: `${td.url}/rest/sql`, database: 'demo',
    superTable: 'meters', username: 'root', password: 'td-secret',
  })
  assert.equal(tdConnection.kind, 'tdengine')
  assert.equal(tdConnection.url, td.url)
  assert.equal(tdConnection.hasSecret, true)
  assert.equal(tdConnection.password, undefined)
  const persisted = readEntityRows(file, 'connections')
  assert.equal(JSON.stringify(persisted).includes('td-secret'), false)
  assert.equal(credentials.records.size, 1)
  const state = await service.state()
  assert.equal(state.connections.length, 1)
  assert.equal(state.connections[0].hasSecret, true)

  const tested = await service.testConnection({ id: tdConnection.id })
  assert.equal(tested.ok, true)
  assert.equal(tested.fieldCount, 3)
  // The advisor scope picker lists the database's super tables for TDengine too.
  const tdTables = await service.rpc(RPC_ACTIONS.CONNECTIONS_TABLES, { connectionId: tdConnection.id })
  assert.deepEqual(tdTables, {
    connectionId: tdConnection.id, kind: 'tdengine', database: 'demo',
    superTable: 'meters', tables: ['meters', 'meter_alarms'], tableCount: 2, truncated: false,
  })
  assert.ok(tdQueries.includes('SHOW STABLES'))
  await assert.rejects(() => service.connectionTables({ connectionId: 'missing' }), /数据连接不存在/)
  await assert.rejects(() => service.connectionTables({}), /请选择数据连接/)
  const described = await service.describeForAgent(tdConnection.id)
  assert.deepEqual(described.columns.map((column) => column.name), ['ts', 'voltage', 'location'])
  assert.equal(described.columns[2].note, 'TAG')
  const describedStable = await service.describeForAgent(tdConnection.id, 'meter_alarms')
  assert.equal(describedStable.table, 'meter_alarms')
  assert.deepEqual(describedStable.columns.map((column) => column.name), ['ts', 'voltage', 'location'])

  const result = await service.queryForAgent(tdConnection.id, 'SELECT ts, voltage FROM meters LIMIT 10', 2)
  assert.deepEqual(result.columns.map((column) => column.name), ['ts', 'voltage'])
  assert.equal(result.rowCount, 2)
  assert.equal(result.totalRows, 3)
  assert.equal(result.truncated, true)
  assert.match(tdQueries.at(-1), /LIMIT 3$/)
  await assert.rejects(() => service.queryForAgent(tdConnection.id, 'DELETE FROM meters'), /只读/)
  // Database-level connection: another super table is queryable, not rejected.
  const otherStable = await service.queryForAgent(tdConnection.id, 'SELECT * FROM other WHERE ts >= NOW() - 24h', 5)
  assert.equal(otherStable.rowCount, 0)
  assert.equal(tdQueries.some((sql) => sql.startsWith('DELETE')), false)
})

test('TDengine accepts a database-level connection without a default super table', async () => {
  const describesBefore = tdQueries.filter((sql) => sql.startsWith('DESCRIBE')).length
  const plain = await service.saveConnection({
    name: '车间电表（无默认超级表）', kind: 'tdengine', url: td.url, database: 'demo',
    username: 'root', password: 'td-secret',
  })
  assert.equal(plain.superTable, '')
  const tested = await service.testConnection({ id: plain.id })
  assert.equal(tested.ok, true)
  assert.equal(tested.fieldCount, undefined)
  assert.match(tested.message, /数据库「demo」可访问/)
  assert.equal(tdQueries.filter((sql) => sql.startsWith('DESCRIBE')).length, describesBefore)

  const listed = await service.describeForAgent(plain.id)
  assert.deepEqual(listed.tables, ['meters', 'meter_alarms'])
  assert.equal(listed.tableCount, 2)
  assert.equal(listed.truncated, false)
  const schema = await service.describeForAgent(plain.id, 'meter_alarms')
  assert.equal(schema.table, 'meter_alarms')
  assert.equal(schema.superTable, '')
  assert.deepEqual(schema.columns.map((column) => column.name), ['ts', 'voltage', 'location'])

  const tables = await service.connectionTables({ connectionId: plain.id })
  assert.deepEqual(tables, {
    connectionId: plain.id, kind: 'tdengine', database: 'demo', superTable: '',
    tables: ['meters', 'meter_alarms'], tableCount: 2, truncated: false,
  })
  const result = await service.queryForAgent(plain.id, 'SELECT ts, voltage FROM meters WHERE ts >= NOW() - 24h', 5)
  assert.equal(result.rowCount, 3)
  assert.deepEqual(result.warnings, [])

  const listedForAgent = await service.listConnectionsForAgent()
  assert.equal(listedForAgent.connections.find((item) => item.id === plain.id).superTable, '')
  await service.deleteConnection({ id: plain.id })
  assert.equal((await service.state()).connections.length, 1)
})

test('duplicating a connection carries its credential without exposing it to the browser', async () => {
  const copyDraft = {
    name: '车间电表（副本）', kind: 'tdengine', url: tdConnection.url, database: 'demo',
    superTable: 'meters', username: 'root', password: '', copySecretFrom: tdConnection.id,
  }
  const tested = await service.testConnection(copyDraft)
  assert.equal(tested.ok, true)
  const copied = await service.saveConnection(copyDraft)
  assert.notEqual(copied.id, tdConnection.id)
  assert.equal(copied.hasSecret, true)
  assert.equal(copied.password, undefined)
  assert.equal(credentials.records.size, 2)
  assert.equal(JSON.stringify(await service.state()).includes('td-secret'), false)
  assert.equal((await service.testConnection({ id: copied.id })).ok, true)

  await service.deleteConnection({ id: copied.id })
  assert.equal((await service.state()).connections.length, 1)
  assert.equal(credentials.records.size, 1)
})

test('reports and dashboards share validation, and deleting reports removes widgets', async () => {
  const report = await service.saveReport({
    name: '电压趋势', connectionId: tdConnection.id,
    sql: 'SELECT ts, voltage FROM meters ORDER BY ts LIMIT 100',
    chartType: 'line', xField: 'ts', yFields: ['voltage'],
  })
  assert.equal(report.chartType, 'line')
  const run = await service.runReport({ id: report.id })
  assert.equal(run.rowCount, 3)
  assert.equal(run.rows[0][1], 220.5)

  const dashboard = await service.saveDashboard({
    name: '车间总览', widgets: [{ reportId: report.id, w: 8, h: 4 }],
  })
  assert.equal(dashboard.widgets.length, 1)
  assert.equal(dashboard.widgets[0].w, 8)
  assert.deepEqual([dashboard.widgets[0].x, dashboard.widgets[0].y], [0, 0])
  assert.equal(dashboard.theme, 'classic')
  const updated = await service.saveDashboard({
    id: dashboard.id, name: '车间总览', theme: 'cockpit', widgets: [{ ...dashboard.widgets[0], w: 99, h: 0 }],
  })
  assert.equal(updated.widgets[0].w, 12)
  assert.equal(updated.widgets[0].h, 4)
  assert.deepEqual([updated.widgets[0].x, updated.widgets[0].y], [0, 0])
  assert.equal(updated.theme, 'cockpit')
  await assert.rejects(() => service.deleteConnection({ id: tdConnection.id }), /正被 1 个报表使用/)
  const deleted = await service.deleteReport({ id: report.id })
  assert.equal(deleted.removedWidgets, 1)
  const state = await service.state()
  assert.equal(state.dashboards[0].widgets.length, 0)
})

test('AI dashboard suggestions validate saved reports, resolve layout and prune on report deletion', async () => {
  const dashboardsBefore = (await service.state()).dashboards.length
  const first = await service.saveReport({
    name: '电压趋势甲', connectionId: tdConnection.id,
    sql: 'SELECT ts, voltage FROM meters ORDER BY ts LIMIT 100',
    chartType: 'line', xField: 'ts', yFields: ['voltage'],
  })
  const second = await service.saveReport({
    name: '电压趋势乙', connectionId: tdConnection.id,
    sql: 'SELECT ts, voltage FROM meters ORDER BY ts LIMIT 50',
    chartType: 'line', xField: 'ts', yFields: ['voltage'],
  })
  const proposed = await service.proposeDashboardSuggestion({
    name: 'AI 看板', description: '两张趋势图覆盖电压主题。', theme: 'cockpit', refreshIntervalSec: 30,
    widgets: [{ reportId: first.id, w: 6, h: 4 }, { reportId: second.id, w: 6, h: 4 }],
  })
  assert.equal(proposed.theme, 'cockpit')
  assert.equal(proposed.refreshIntervalSec, 30)
  assert.equal(proposed.widgets.length, 2)
  assert.ok(proposed.widgets.every((widget) => Number.isFinite(widget.x) && Number.isFinite(widget.y)))
  const duplicate = await service.proposeDashboardSuggestion({
    name: 'AI 看板', description: '两张趋势图覆盖电压主题。', theme: 'cockpit', refreshIntervalSec: 30,
    widgets: [{ reportId: first.id, w: 6, h: 4 }, { reportId: second.id, w: 6, h: 4 }],
  })
  assert.equal(duplicate.id, proposed.id)
  assert.equal((await service.state()).dashboardSuggestions.length, 1)
  const accepted = await service.rpc(RPC_ACTIONS.DASHBOARD_SUGGESTIONS_ACCEPT, { id: proposed.id })
  assert.equal(accepted.name, 'AI 看板')
  assert.equal(accepted.widgets.length, 2)
  assert.equal((await service.state()).dashboards.length, dashboardsBefore + 1)
  assert.equal((await service.state()).dashboardSuggestions.length, 0)

  await service.proposeDashboardSuggestion({
    name: '待清理看板',
    widgets: [{ reportId: first.id, w: 6, h: 4 }, { reportId: second.id, w: 6, h: 4 }],
  })
  const deleted = await service.deleteReport({ id: first.id })
  assert.equal(deleted.removedWidgets, 1)
  const remaining = (await service.state()).dashboardSuggestions
  assert.equal(remaining.length, 1)
  assert.deepEqual(remaining[0].widgets.map((widget) => widget.reportId), [second.id])
  await service.deleteReport({ id: second.id })
  assert.equal((await service.state()).dashboardSuggestions.length, 0)
  await assert.rejects(
    () => service.proposeDashboardSuggestion({ name: '坏看板', widgets: [{ reportId: 'missing', w: 6, h: 4 }] }),
    /不存在的报表/,
  )
})

test('InfluxDB 3 schema, token auth, preview, and persistence', async () => {
  influxConnection = await service.saveConnection({
    name: 'Influx 生产', kind: 'influxdb3', url: influx.url, database: 'metrics', token: 'influx-token',
  })
  assert.equal(influxConnection.superTable, '')
  assert.equal(influxConnection.username, '')
  assert.equal(influxConnection.hasSecret, true)
  assert.equal((await service.testConnection({ id: influxConnection.id })).ok, true)
  const tables = await service.describeForAgent(influxConnection.id)
  assert.deepEqual(tables.tables, ['cpu', 'memory'])
  const scopedTables = await service.rpc(RPC_ACTIONS.CONNECTIONS_TABLES, { connectionId: influxConnection.id })
  assert.deepEqual(scopedTables, {
    connectionId: influxConnection.id, kind: 'influxdb3', database: 'metrics', superTable: '',
    tables: ['cpu', 'memory'], tableCount: 2, truncated: false,
  })
  const schema = await service.describeForAgent(influxConnection.id, 'cpu')
  assert.deepEqual(schema.columns.map((column) => column.name), ['time', 'value'])
  const preview = await service.previewQuery({
    connectionId: influxConnection.id,
    sql: 'SELECT time, value FROM cpu ORDER BY time LIMIT 100',
  })
  assert.deepEqual(preview.columns.map((column) => column.name), ['time', 'value'])
  assert.equal(preview.rows[1][1], 2.25)
  assert.equal(preview.columns[0].type, 'timestamp')
  assert.equal(preview.columns[1].type, 'number')
  const unauthorized = await service.testConnection({
    kind: 'influxdb3', url: influx.url, database: 'metrics', token: 'wrong-token',
  }).catch((error) => error)
  assert.equal(unauthorized.code, 'auth-failed')

  // A new store instance reads the same SQLite database and sees both connections.
  const reopened = new StudioStore({ file })
  const state = await reopened.snapshot()
  assert.equal(state.connections.length, 2)
  assert.equal(state.reports.length, 0)

  await service.deleteConnection({ id: tdConnection.id })
  assert.equal((await service.state()).connections.length, 1)
  assert.equal(credentials.records.size, 1)

  const badJson = await service.saveReport({
    name: 'bad', connectionId: influxConnection.id, sql: 'SELECT 1; SELECT 2', chartType: 'table',
  }).catch((error) => error)
  assert.equal(badJson.code, 'sql-readonly')
})

test('cleanup', async () => {
  await new Promise((resolve) => td.server.close(resolve))
  await new Promise((resolve) => influx.server.close(resolve))
  await rm(tmp, { recursive: true, force: true })
})
