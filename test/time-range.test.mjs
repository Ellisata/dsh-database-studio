import assert from 'node:assert/strict'
import http from 'node:http'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { StudioStore } from '../lib/store.js'
import { StudioService } from '../lib/studio.js'
import { validateReadOnlySql } from '../lib/adapters.js'
import { findSqlPlaceholder } from '../lib/sql.js'
import { createTools } from '../tools.js'
import {
  DASHBOARD_TEMPLATE_FORMAT,
  DASHBOARD_TEMPLATE_VERSION,
} from '../shared/dashboard-template.js'
import {
  DASHBOARD_DEFAULT_TIME_RANGE,
  DASHBOARD_TIME_RANGE_OPTIONS,
  expandTimeRangeSql,
  normalizeDashboardTimeRange,
  timeRangeBucketExpression,
  timeRangeStartExpression,
} from '../shared/time-range.js'
import { dashboardTimeRangeLabel } from '../src/client/dashboard-logic.js'
import { en, zh } from '../src/client/locales.js'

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

function withService(name, callback) {
  return (async () => {
    const dir = await mkdtemp(path.join(tmpdir(), `database-studio-time-range-${name}-`))
    try {
      const file = path.join(dir, 'store.sqlite')
      const service = new StudioService({
        store: new StudioStore({ file }),
        credentials: new MemoryCredentials(),
      })
      return await callback({ service, dir, file })
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })()
}

test('dashboard time-range presets normalize and map to engine-native expressions', () => {
  assert.deepEqual([...DASHBOARD_TIME_RANGE_OPTIONS], ['1h', '6h', '24h', '7d', '30d'])
  assert.equal(DASHBOARD_DEFAULT_TIME_RANGE, '24h')
  for (const range of DASHBOARD_TIME_RANGE_OPTIONS) {
    assert.equal(normalizeDashboardTimeRange(range), range)
  }
  assert.equal(normalizeDashboardTimeRange(' 7D '), '7d')
  assert.equal(normalizeDashboardTimeRange(undefined), '24h')
  assert.equal(normalizeDashboardTimeRange(null), '24h')
  assert.equal(normalizeDashboardTimeRange(''), '24h')
  assert.equal(normalizeDashboardTimeRange('2h'), '24h')
  assert.equal(normalizeDashboardTimeRange('2h', '7d'), '7d')
  assert.equal(normalizeDashboardTimeRange('1h', '7d'), '1h')

  assert.equal(timeRangeStartExpression('tdengine', '1h'), 'NOW() - 1h')
  assert.equal(timeRangeStartExpression('tdengine', '7d'), 'NOW() - 7d')
  assert.equal(timeRangeStartExpression('influxdb3', '1h'), "now() - INTERVAL '1 hour'")
  assert.equal(timeRangeStartExpression('influxdb3', '24h'), "now() - INTERVAL '24 hours'")
  assert.equal(timeRangeStartExpression('influxdb3', '7d'), "now() - INTERVAL '7 days'")
  assert.equal(timeRangeStartExpression('unknown', '24h'), '')

  assert.equal(timeRangeBucketExpression('tdengine', '24h'), '1h')
  assert.equal(timeRangeBucketExpression('influxdb3', '24h'), "INTERVAL '1 hour'")
  assert.equal(timeRangeBucketExpression('influxdb3', '30d'), "INTERVAL '1 day'")
  assert.equal(timeRangeBucketExpression('unknown', '24h'), '')
})

test('macro expansion respects engine, range, strings and comments', () => {
  const td = 'SELECT _wstart AS ts, AVG(voltage) AS v FROM meters WHERE ts >= {{range}} INTERVAL({{bucket}})'
  assert.equal(
    expandTimeRangeSql(td, { kind: 'tdengine', timeRange: '7d' }),
    'SELECT _wstart AS ts, AVG(voltage) AS v FROM meters WHERE ts >= NOW() - 7d INTERVAL(6h)',
  )
  assert.equal(
    expandTimeRangeSql(td, { kind: 'tdengine' }),
    'SELECT _wstart AS ts, AVG(voltage) AS v FROM meters WHERE ts >= NOW() - 24h INTERVAL(1h)',
  )
  assert.equal(
    expandTimeRangeSql(td, { kind: 'tdengine', timeRange: 'bogus' }),
    'SELECT _wstart AS ts, AVG(voltage) AS v FROM meters WHERE ts >= NOW() - 24h INTERVAL(1h)',
  )
  const influx = "SELECT date_bin({{bucket}}, time) AS ts, avg(temp) AS t FROM sensors WHERE time >= {{range}} GROUP BY 1"
  assert.equal(
    expandTimeRangeSql(influx, { kind: 'influxdb3', timeRange: '30d' }),
    "SELECT date_bin(INTERVAL '1 day', time) AS ts, avg(temp) AS t FROM sensors WHERE time >= now() - INTERVAL '30 days' GROUP BY 1",
  )
  assert.equal(
    expandTimeRangeSql('SELECT {{ range }} AS r FROM meters WHERE ts >= {{  bucket  }}', {
      kind: 'tdengine', timeRange: '6h',
    }),
    'SELECT NOW() - 6h AS r FROM meters WHERE ts >= 5m',
  )

  // Quoted literals and comments are data, never macros.
  const quoted = "SELECT '{{range}}' AS label, ts FROM meters WHERE ts >= {{range}} -- keep {{range}}"
  assert.equal(
    expandTimeRangeSql(quoted, { kind: 'tdengine', timeRange: '1h' }),
    "SELECT '{{range}}' AS label, ts FROM meters WHERE ts >= NOW() - 1h -- keep {{range}}",
  )
  const commented = 'SELECT ts /* {{range}} */ FROM meters WHERE ts >= {{range}}'
  assert.equal(
    expandTimeRangeSql(commented, { kind: 'influxdb3', timeRange: '1h' }),
    "SELECT ts /* {{range}} */ FROM meters WHERE ts >= now() - INTERVAL '1 hour'",
  )
  assert.equal(expandTimeRangeSql('SELECT {{start}} FROM meters', { kind: 'tdengine' }), 'SELECT {{start}} FROM meters')
  assert.equal(expandTimeRangeSql('SELECT 1', { kind: 'unknown', timeRange: '7d' }), 'SELECT 1')
  assert.equal(expandTimeRangeSql(undefined, { kind: 'tdengine' }), '')
})

test('only supported macros pass report validation; other placeholders stay rejected', () => {
  const td = { kind: 'tdengine', database: 'demo', superTable: 'meters' }
  const influx = { kind: 'influxdb3', database: 'metrics', superTable: '' }
  const tdTemplate = 'SELECT ts, voltage FROM meters WHERE ts >= {{range}}'
  // Ad-hoc / raw validation still rejects macros because nothing expanded them.
  assert.throws(
    () => validateReadOnlySql(tdTemplate, td),
    (error) => error.code === 'sql-placeholder' && /\{\{range\}\}/.test(error.message) && /\{\{bucket\}\}/.test(error.message),
  )
  assert.equal(findSqlPlaceholder(tdTemplate), '{{…}}')
  assert.equal(findSqlPlaceholder(tdTemplate, ['range']), null)
  // Expanded SQL passes the read-only precheck for both engines.
  validateReadOnlySql(expandTimeRangeSql(tdTemplate, { kind: 'tdengine', timeRange: '7d' }), td)
  validateReadOnlySql(expandTimeRangeSql(
    'SELECT date_bin({{bucket}}, time) AS ts, avg(temp) AS t FROM sensors WHERE time >= {{range}} GROUP BY 1',
    { kind: 'influxdb3', timeRange: '7d' },
  ), influx)
  // Unknown macros are not expanded and are still rejected.
  assert.throws(
    () => validateReadOnlySql(expandTimeRangeSql('SELECT * FROM meters WHERE ts >= {{start}}', { kind: 'tdengine' }), td),
    (error) => error.code === 'sql-placeholder' && /NOW\(\) - 24h/.test(error.message),
  )
})

test('reports keep macros, validate expanded SQL, and run with the requested range', async () => {
  const received = []
  const tdPayload = {
    code: 0, rows: 2,
    column_meta: [['ts', 'TIMESTAMP', 8], ['avg_voltage', 'FLOAT', 4]],
    data: [['2026-12-25T00:00:00.000Z', 220], ['2026-12-25T01:00:00.000Z', 221]],
  }
  const server = http.createServer(async (req, res) => {
    const chunks = []
    for await (const chunk of req) chunks.push(chunk)
    const body = Buffer.concat(chunks).toString('utf8')
    const sql = req.url.startsWith('/api/v3/query_sql') ? JSON.parse(body).q : body
    received.push(sql)
    res.setHeader('Content-Type', 'application/json')
    if (req.url.startsWith('/api/v3/query_sql')) {
      res.end(JSON.stringify({
        columns: [{ name: 'ts', type: 'timestamp' }, { name: 't', type: 'double' }],
        rows: [['2026-12-25T00:00:00Z', 22]],
      }))
      return
    }
    res.end(JSON.stringify(tdPayload))
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  try {
    await withService('run', async ({ service }) => {
      const url = `http://127.0.0.1:${server.address().port}`
      const td = await service.saveConnection({
        name: 'meters', kind: 'tdengine', url, database: 'demo', username: 'root', password: 'secret',
      })
      const influx = await service.saveConnection({
        name: 'sensors', kind: 'influxdb3', url, database: 'sensors',
      })
      const tdSql = 'SELECT _wstart AS ts, AVG(voltage) AS avg_voltage FROM meters WHERE ts >= {{range}} INTERVAL({{bucket}})'
      const report = await service.saveReport({
        name: '电压趋势', connectionId: td.id, sql: tdSql, chartType: 'line', xField: 'ts', yFields: ['avg_voltage'],
      })
      assert.equal(report.sql, tdSql, 'the saved report keeps its macro SQL')

      received.length = 0
      const defaulted = await service.runReport({ id: report.id })
      assert.equal(defaulted.timeRange, '24h')
      assert.equal(received.length, 1)
      assert.match(received[0], /WHERE ts >= NOW\(\) - 24h INTERVAL\(1h\)/)

      received.length = 0
      const week = await service.rpc('reports.run', { id: report.id, timeRange: '7d' })
      assert.equal(week.timeRange, '7d')
      assert.match(received[0], /WHERE ts >= NOW\(\) - 7d INTERVAL\(6h\)/)
      assert.equal(JSON.stringify(week).includes('{{range}}'), false)

      received.length = 0
      await service.runReport({ id: report.id, timeRange: 'bogus' })
      assert.match(received[0], /WHERE ts >= NOW\(\) - 24h INTERVAL\(1h\)/)

      const influxSql = 'SELECT date_bin({{bucket}}, time) AS ts, avg(temp) AS t FROM sensors WHERE time >= {{range}} GROUP BY 1'
      const influxReport = await service.saveReport({
        name: '温度', connectionId: influx.id, sql: influxSql, chartType: 'line', xField: 'ts', yFields: ['t'],
      })
      received.length = 0
      await service.runReport({ id: influxReport.id, timeRange: '1h' })
      assert.match(received[0], /date_bin\(INTERVAL '1 minute', time\)/)
      assert.match(received[0], /WHERE time >= now\(\) - INTERVAL '1 hour'/)

      // Reports without macros are unaffected by the dashboard range.
      const fixed = await service.saveReport({
        name: '固定窗口', connectionId: td.id,
        sql: 'SELECT ts, voltage FROM meters WHERE ts >= NOW() - 6h',
        chartType: 'line', xField: 'ts', yFields: ['voltage'],
      })
      received.length = 0
      await service.runReport({ id: fixed.id, timeRange: '30d' })
      assert.match(received[0], /^SELECT ts, voltage FROM meters WHERE ts >= NOW\(\) - 6h(?: LIMIT \d+)?$/)

      // Preview expands macros too, defaulting to 24h (used by the report editor).
      received.length = 0
      const preview = await service.previewQuery({ connectionId: td.id, sql: tdSql })
      assert.equal(preview.timeRange, '24h')
      assert.match(received[0], /WHERE ts >= NOW\(\) - 24h INTERVAL\(1h\)/)
      await service.previewQuery({ connectionId: td.id, sql: tdSql, timeRange: '6h' })
      assert.match(received[1], /WHERE ts >= NOW\(\) - 6h INTERVAL\(5m\)/)
      await assert.rejects(
        () => service.previewQuery({ connectionId: td.id, sql: 'SELECT ts, voltage FROM meters WHERE ts >= {{start}}' }),
        (error) => error.code === 'sql-placeholder',
      )
      // Agent db_query never expands macros.
      await assert.rejects(
        () => service.queryForAgent(td.id, tdSql),
        (error) => error.code === 'sql-placeholder',
      )

      // Guardrails apply to the expanded SQL at save time.
      await assert.rejects(
        () => service.saveReport({
          name: '无时间条件', connectionId: td.id, sql: 'SELECT ts, voltage FROM meters', chartType: 'line',
        }),
        (error) => error.code === 'sql-time-range',
      )
      await assert.rejects(
        () => service.saveReport({
          name: '坏占位符', connectionId: td.id,
          sql: 'SELECT ts, voltage FROM meters WHERE ts >= {{start}}', chartType: 'line',
        }),
        (error) => error.code === 'sql-placeholder',
      )
    })
  } finally {
    server.closeAllConnections?.()
    await new Promise((resolve) => server.close(resolve))
  }
})

test('dashboards persist timeRange, default legacy dashboards, and round-trip templates', async () => {
  await withService('dashboards', async ({ service }) => {
    const defaulted = await service.saveDashboard({ name: '默认范围', widgets: [] })
    assert.equal(defaulted.timeRange, '24h')

    const weekly = await service.saveDashboard({ name: '近一周', timeRange: '7d', widgets: [] })
    assert.equal(weekly.timeRange, '7d')
    let state = await service.state()
    assert.equal(state.dashboards.find((item) => item.id === weekly.id).timeRange, '7d')

    const kept = await service.saveDashboard({ id: weekly.id, name: '保留范围', widgets: [] })
    assert.equal(kept.timeRange, '7d')
    const invalid = await service.saveDashboard({ name: '非法范围', timeRange: '2h', widgets: [] })
    assert.equal(invalid.timeRange, '24h')

    const proposed = await service.proposeDashboardSuggestion({
      name: '推荐看板', timeRange: '30d', widgets: [],
    })
    assert.equal(proposed.timeRange, '30d')
    const accepted = await service.acceptDashboardSuggestion({ id: proposed.id })
    assert.equal(accepted.timeRange, '30d')

    const report = await service.saveReport({
      name: '宏报表', connectionId: (await service.saveConnection({
        name: 'meters', kind: 'tdengine', url: 'http://127.0.0.1:6041', database: 'demo',
        username: 'root', password: 'secret',
      })).id,
      sql: 'SELECT ts, voltage FROM meters WHERE ts >= {{range}}',
      chartType: 'line', xField: 'ts', yFields: ['voltage'],
    })
    const macroDash = await service.saveDashboard({
      name: '宏看板', timeRange: '6h', widgets: [{ reportId: report.id, w: 6, h: 4 }],
    })
    const template = await service.rpc('dashboards.export', { id: macroDash.id })
    assert.equal(template.dashboard.timeRange, '6h')
    assert.equal(template.reports[0].sql, report.sql)
    const imported = await service.rpc('dashboards.import', {
      template,
      connectionMap: { 'connection-1': report.connectionId },
    })
    assert.equal(imported.dashboard.timeRange, '6h')
    assert.equal(imported.reports[0].sql, report.sql)

    // Older templates without timeRange import with the default range.
    const legacyTemplate = JSON.parse(JSON.stringify(template))
    delete legacyTemplate.dashboard.timeRange
    const legacyImported = await service.rpc('dashboards.import', {
      template: legacyTemplate,
      connectionMap: { 'connection-1': report.connectionId },
    })
    assert.equal(legacyImported.dashboard.timeRange, '24h')

    // Malformed timeRange types are rejected by the template parser.
    const badTemplate = JSON.parse(JSON.stringify(template))
    badTemplate.dashboard.timeRange = { value: '7d' }
    await assert.rejects(
      () => service.rpc('dashboards.import', {
        template: badTemplate,
        connectionMap: { 'connection-1': report.connectionId },
      }),
      (error) => error.code === 'template-shape',
    )
    state = await service.state()
    assert.ok(state.dashboards.every((dashboard) => DASHBOARD_TIME_RANGE_OPTIONS.includes(dashboard.timeRange)))
  })
})

test('legacy dashboards without timeRange load with the default range', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'database-studio-time-range-legacy-'))
  try {
    const file = path.join(dir, 'store.sqlite')
    const legacyFile = path.join(dir, 'legacy-store.json')
    await writeFile(legacyFile, JSON.stringify({
      version: 1,
      connections: [],
      reports: [],
      dashboards: [{ id: 'dash-legacy', name: '旧看板', widgets: [] }],
    }))
    const service = new StudioService({
      store: new StudioStore({ file, legacyFile }),
      credentials: new MemoryCredentials(),
    })
    const state = await service.state()
    assert.equal(state.dashboards[0].timeRange, '24h')
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('dashboard agent tools accept, store and report timeRange', async () => {
  await withService('tools', async ({ service }) => {
    const report = await service.saveReport({
      name: '电压', connectionId: (await service.saveConnection({
        name: 'meters', kind: 'tdengine', url: 'http://127.0.0.1:6041', database: 'demo',
        username: 'root', password: 'secret',
      })).id,
      sql: 'SELECT ts, voltage FROM meters WHERE ts >= {{range}}',
      chartType: 'line', xField: 'ts', yFields: ['voltage'],
    })
    const tools = new Map(createTools(service).map((tool) => [tool.name, tool]))
    const proposeDashboard = tools.get('db_propose_dashboard')
    assert.deepEqual(proposeDashboard.parameters.properties.timeRange.enum, [...DASHBOARD_TIME_RANGE_OPTIONS])
    assert.match(proposeDashboard.description, /timeRange/)
    assert.deepEqual(tools.get('db_save_dashboard').parameters.properties.timeRange.enum, [...DASHBOARD_TIME_RANGE_OPTIONS])
    assert.match(tools.get('db_save_report').description, /\{\{range\}\}/)
    assert.match(tools.get('db_query').description, /\{\{range\}\}/)

    const proposed = await proposeDashboard.execute({
      name: '近一周看板', timeRange: '7d', widgets: [{ reportId: report.id, w: 6, h: 4 }],
    }, {})
    assert.equal(proposed.timeRange, '7d')
    const listedProposal = await service.listDashboardsForAgent()
    assert.equal(listedProposal.dashboards.length, 0)

    const saved = await tools.get('db_save_dashboard').execute({
      name: '近一周看板', timeRange: '7d', widgets: [{ reportId: report.id, w: 6, h: 4 }],
    }, {})
    assert.equal(saved.timeRange, '7d')
    const listed = await tools.get('db_list_dashboards').execute({}, {})
    assert.equal(listed.dashboards[0].timeRange, '7d')
    assert.match(tools.get('db_list_dashboards').output.render({}, listed)[0].text, /range=7d/)
    const detail = await tools.get('db_get_dashboard').execute({ id: saved.id }, {})
    assert.equal(detail.timeRange, '7d')
  })
})

test('client dashboards expose configured and view time-range controls and cleanup on range change', async () => {
  const here = path.dirname(fileURLToPath(import.meta.url))
  const source = (await Promise.all([
    'dashboard.js', 'dashboard-widget.js', 'dashboard-suggestions.js', 'dashboard-logic.js',
  ].map((file) => readFile(path.join(here, '..', 'src', 'client', file), 'utf8')))).join('\n')
  assert.match(source, /id: 'ts-dash-timerange'/)
  assert.match(source, /id: 'ts-dash-view-timerange'/)
  assert.match(source, /timeRange: normalizeDashboardTimeRange\(draft\.timeRange\)/)
  assert.match(source, /normalizeDashboardTimeRange\(viewTimeRange \?\? configuredTimeRange\)/)
  assert.match(source, /timeRange: activeTimeRange/)
  assert.match(source, /callApi\(RPC_ACTIONS\.REPORTS_RUN, \{ id: report\.id, timeRange: activeTimeRange \}/)
  assert.match(source, /report\.xField, yKey, activeTimeRange/)
  assert.match(source, /dash\.suggestions\.timeRange/)
  assert.match(source, /dash\.template\.timeRange/)
  assert.match(source, /dash\.timeRangeHint/)

  const enT = (key) => en[key]
  const zhT = (key) => zh[key]
  for (const range of DASHBOARD_TIME_RANGE_OPTIONS) {
    assert.ok(zh[`dash.timeRange.${range}`], `zh missing label for ${range}`)
    assert.ok(en[`dash.timeRange.${range}`], `en missing label for ${range}`)
  }
  assert.equal(dashboardTimeRangeLabel(zhT, '7d'), zh['dash.timeRange.7d'])
  assert.equal(dashboardTimeRangeLabel(enT, '1h'), en['dash.timeRange.1h'])
  assert.equal(dashboardTimeRangeLabel(enT, 'bogus'), en['dash.timeRange.24h'])
  for (const key of [
    'dash.timeRange', 'dash.timeRangeHint', 'dash.viewTimeRange',
    'dash.suggestions.timeRange', 'dash.template.timeRange',
  ]) {
    assert.ok(key in zh, `zh missing ${key}`)
    assert.ok(key in en, `en missing ${key}`)
  }
})

test('template parser exposes timeRange as optional text', async () => {
  // Keep the format version stable: timeRange is an optional field in v1.
  assert.equal(DASHBOARD_TEMPLATE_FORMAT, 'dsh-database-studio.dashboard-template')
  assert.equal(DASHBOARD_TEMPLATE_VERSION, 1)
})
