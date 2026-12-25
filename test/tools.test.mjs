import test from 'node:test'
import assert from 'node:assert/strict'
import http from 'node:http'
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { readEntityRows } from './sqlite-inspect.mjs'

function listen(handler) {
  return new Promise((resolve) => {
    const server = http.createServer(handler)
    server.listen(0, '127.0.0.1', () => resolve({ server, url: `http://127.0.0.1:${server.address().port}` }))
  })
}

const td = await listen(async (req, res) => {
  const chunks = []
  for await (const chunk of req) chunks.push(chunk)
  const sql = Buffer.concat(chunks).toString('utf8')
  res.setHeader('Content-Type', 'application/json')
  if (req.headers.authorization !== `Basic ${Buffer.from('root:td-secret').toString('base64')}`) {
    res.writeHead(401)
    res.end(JSON.stringify({ code: 0x0357, desc: 'Authentication failure' }))
    return
  }
  if (sql.startsWith('DESCRIBE')) {
    res.end(JSON.stringify({
      code: 0, rows: 2,
      column_meta: [['field', 'VARCHAR', 64], ['type', 'VARCHAR', 32], ['length', 'INT', 4], ['note', 'VARCHAR', 32]],
      data: [['ts', 'TIMESTAMP', 8, ''], ['voltage', 'FLOAT', 4, '']],
    }))
  } else if (sql.includes('SELECT 1 AS ok')) {
    res.end(JSON.stringify({ code: 0, rows: 1, column_meta: [['ok', 'INT', 4]], data: [[1]] }))
  } else if (sql.trim() === 'SHOW STABLES') {
    res.end(JSON.stringify({
      code: 0, rows: 2,
      column_meta: [['name', 'VARCHAR', 64]],
      data: [['meters'], ['meter_alarms']],
    }))
  } else if (sql.includes('FROM meters')) {
    res.end(JSON.stringify({
      code: 0, rows: 2,
      column_meta: [['ts', 'TIMESTAMP', 8], ['voltage', 'FLOAT', 4]],
      data: [['2026-01-01T00:00:00.000Z', 220.5], ['2026-01-01T01:00:00.000Z', 221.25]],
    }))
  } else {
    res.end(JSON.stringify({ code: 0, rows: 0, column_meta: [], data: [] }))
  }
})

const tmp = await mkdtemp(path.join(tmpdir(), 'database-studio-tools-test-'))
const oldHome = process.env.DSH_HOME
process.env.DSH_HOME = tmp
const storeDir = path.join(tmp, 'dsh-database-studio')
await mkdir(storeDir, { recursive: true })
const now = new Date().toISOString()
const connection = {
  id: 'conn-test', name: '测试电表', kind: 'tdengine', url: td.url, database: 'demo', superTable: 'meters',
  username: 'root', createdAt: now, updatedAt: now,
}
await writeFile(path.join(storeDir, 'store.json'), JSON.stringify({
  version: 1, connections: [connection], reports: [], dashboards: [],
}), 'utf8')

const records = new Map([['dsh-database-studio/conn-test', { kind: 'grant', payload: { password: 'td-secret', token: '' } }]])
const credentials = {
  async readRecord(key) { return records.get(key) },
  async modifyRecord(key, mutate) {
    const next = await mutate(records.get(key))
    if (next !== undefined) records.set(key, next)
    return next
  },
  async deleteRecord(key) { records.delete(key) },
}

const { apply } = await import('../index.js')
const tools = new Map()
const channels = new Map()
const context = {
  effect(fn) { const cleanup = fn(); return cleanup || (() => {}) },
  credentials,
  tools: { register(tool) { tools.set(tool.name, tool); return () => tools.delete(tool.name) } },
  connection: {
    rpc: {
      handle(channel, handler) {
        channels.set(channel, handler)
        return async () => { channels.delete(channel) }
      },
    },
  },
}
apply(context)

test('host plugin registers the Connection RPC channel and all agent tools', async () => {
  const handler = channels.get('/dsh-database-studio')
  assert.equal(typeof handler, 'function')
  const state = await handler('rpc', { action: 'state', payload: {} }, new AbortController().signal)
  assert.equal(state.ok, true)
  assert.equal(state.value.connections.length, 1)
  const missing = await handler('unknown', {}, new AbortController().signal)
  assert.equal(missing.ok, false)
  assert.equal(missing.error.code, 'not-found')
  assert.deepEqual([...tools.keys()].sort(), [
    'db_describe', 'db_get_dashboard', 'db_get_report', 'db_list_connections', 'db_list_dashboards',
    'db_list_reports', 'db_propose_dashboard', 'db_propose_report', 'db_query', 'db_save_dashboard', 'db_save_report',
  ])
  for (const tool of tools.values()) {
    assert.equal(tool.parameters.type, 'object')
    assert.equal(typeof tool.output.render, 'function')
    assert.equal(typeof tool.execute, 'function')
    assert.ok(tool.description.length > 20)
  }
  const saveReport = tools.get('db_save_report')
  for (const chartType of [
    'combo', 'stackedBar', 'stackedArea', 'gauge', 'scatter', 'heatmap', 'histogram', 'alarmList', 'stateTimeline',
    'dualCombo', 'tank', 'pie', 'donut', 'sparkline',
  ]) {
    assert.ok(saveReport.parameters.properties.chartType.enum.includes(chartType))
  }
  assert.equal(saveReport.parameters.properties.gaugeMin.type, 'number')
  assert.equal(saveReport.parameters.properties.unit.type, 'string')
  assert.equal(saveReport.parameters.properties.seriesField.type, 'string')
  assert.equal(saveReport.parameters.properties.severityField.type, 'string')
  assert.equal(saveReport.parameters.properties.messageField.type, 'string')
  assert.equal(saveReport.parameters.properties.stateField.type, 'string')
  assert.equal(saveReport.parameters.properties.histogramBins.type, 'integer')
  assert.equal(saveReport.parameters.properties.histogramBins.minimum, 3)
  assert.equal(saveReport.parameters.properties.histogramBins.maximum, 40)
  assert.match(saveReport.description, /dualCombo/)
  assert.match(saveReport.description, /tank、pie、donut、sparkline/)

  const proposeReport = tools.get('db_propose_report')
  assert.ok(proposeReport.parameters.properties.chartType.enum.includes('dualCombo'))
  assert.deepEqual([...proposeReport.parameters.required].sort(), ['chartType', 'connectionId', 'name', 'sql'])
  assert.equal(proposeReport.parameters.properties.description.type, 'string')
  assert.equal(proposeReport.parameters.properties.gaugeMin.type, 'number')
  assert.equal(proposeReport.parameters.properties.histogramBins.maximum, 40)
  assert.match(proposeReport.description, /db_save_report/)
  assert.match(proposeReport.description, /不写入正式报表/)

  const proposeDashboard = tools.get('db_propose_dashboard')
  assert.deepEqual([...proposeDashboard.parameters.required].sort(), ['name', 'widgets'])
  assert.ok(proposeDashboard.parameters.properties.theme.enum.includes('cockpit'))
  assert.ok(proposeDashboard.parameters.properties.refreshIntervalSec.enum.includes(30))
  assert.equal(proposeDashboard.parameters.properties.widgets.items.required[0], 'reportId')
  assert.match(proposeDashboard.description, /不写入正式看板/)
  const saveDashboard = tools.get('db_save_dashboard')
  assert.deepEqual([...saveDashboard.parameters.required].sort(), ['name', 'widgets'])
  assert.match(saveDashboard.description, /未经用户确认不要调用/)
})

test('agent tools list connections, describe, query, and save a report through one host service', async () => {
  const exec = { signal: new AbortController().signal }
  const handler = channels.get('/dsh-database-studio')
  const listed = await tools.get('db_list_connections').execute({}, exec)
  assert.equal(listed.connections.length, 1)
  assert.equal(listed.connections[0].id, 'conn-test')
  assert.equal(listed.connections[0].superTable, 'meters')
  assert.equal(JSON.stringify(listed).includes('td-secret'), false)

  const described = await tools.get('db_describe').execute({ connectionId: 'conn-test' }, exec)
  assert.deepEqual(described.columns.map((column) => column.name), ['ts', 'voltage'])

  const result = await tools.get('db_query').execute({
    connectionId: 'conn-test', sql: 'SELECT ts, voltage FROM meters ORDER BY ts LIMIT 10', maxRows: 1,
  }, exec)
  assert.equal(result.rowCount, 1)
  assert.equal(result.columns[1].name, 'voltage')
  assert.equal(result.truncated, true)
  await assert.rejects(() => tools.get('db_query').execute({
    connectionId: 'conn-test', sql: 'DELETE FROM meters',
  }, exec), /只读/)
  // Database-level TDengine connection: other super tables are in scope.
  const other = await tools.get('db_query').execute({
    connectionId: 'conn-test', sql: 'SELECT * FROM other LIMIT 5', maxRows: 5,
  }, exec)
  assert.equal(other.rowCount, 0)
  const describedOther = await tools.get('db_describe').execute({
    connectionId: 'conn-test', table: 'meter_alarms',
  }, exec)
  assert.equal(describedOther.table, 'meter_alarms')
  assert.deepEqual(describedOther.columns.map((column) => column.name), ['ts', 'voltage'])

  const saved = await tools.get('db_save_report').execute({
    connectionId: 'conn-test', name: '电压趋势', sql: 'SELECT ts, voltage FROM meters ORDER BY ts LIMIT 10',
    chartType: 'line', xField: 'ts', yFields: ['voltage'],
  }, exec)
  assert.equal(saved.name, '电压趋势')
  const storedReports = readEntityRows(path.join(storeDir, 'store.sqlite'), 'reports')
  assert.equal(storedReports.length, 1)
  assert.equal(storedReports[0].id, saved.id)
  const storedConnections = readEntityRows(path.join(storeDir, 'store.sqlite'), 'connections')
  assert.equal(JSON.stringify([...storedConnections, ...storedReports]).includes('td-secret'), false)

  const foundReports = await tools.get('db_list_reports').execute({ query: '电压 趋势' }, exec)
  assert.equal(foundReports.total, 1)
  assert.equal(foundReports.truncated, false)
  assert.equal(foundReports.reports[0].id, saved.id)
  assert.equal(foundReports.reports[0].connectionName, '测试电表')
  assert.equal(foundReports.reports[0].chartType, 'line')
  assert.equal(JSON.stringify(foundReports).includes('SELECT ts'), false)
  const noMatch = await tools.get('db_list_reports').execute({ query: '不存在的关键词' }, exec)
  assert.equal(noMatch.total, 0)
  const byFacet = await tools.get('db_list_reports').execute({
    connectionId: 'conn-test', chartType: 'gauge',
  }, exec)
  assert.equal(byFacet.total, 0)

  const detail = await tools.get('db_get_report').execute({ id: saved.id }, exec)
  assert.equal(detail.sql, 'SELECT ts, voltage FROM meters ORDER BY ts LIMIT 10')
  assert.equal(detail.connectionName, '测试电表')
  assert.deepEqual(detail.yFields, ['voltage'])
  await assert.rejects(() => tools.get('db_get_report').execute({ id: 'missing' }, exec), /未找到报表/)

  const rendered = tools.get('db_query').output.render({}, result)
  assert.equal(rendered[0].type, 'text')
  assert.match(rendered[0].text, /"rowCount": 1/)

  const proposeInput = {
    connectionId: 'conn-test', name: '电压趋势推荐', description: 'ts 为时间戳，voltage 为 FLOAT，适合折线图。',
    sql: 'SELECT ts, voltage FROM meters ORDER BY ts LIMIT 10',
    chartType: 'line', xField: 'ts', yFields: ['voltage'],
  }
  const proposed = await tools.get('db_propose_report').execute(proposeInput, exec)
  assert.equal(proposed.connectionId, 'conn-test')
  assert.equal(proposed.chartType, 'line')
  assert.equal(proposed.name, '电压趋势推荐')
  assert.match(tools.get('db_propose_report').output.render({}, proposed)[0].text, /AI 推荐（待确认）/)
  const dbFile = path.join(storeDir, 'store.sqlite')
  assert.equal(readEntityRows(dbFile, 'reports').length, 1)
  const storedSuggestions = readEntityRows(dbFile, 'report_suggestions')
  assert.equal(storedSuggestions.length, 1)
  assert.equal(storedSuggestions[0].id, proposed.id)
  assert.equal(storedSuggestions[0].description, proposeInput.description)
  const stateWithSuggestion = await handler('rpc', { action: 'state', payload: {} }, new AbortController().signal)
  assert.equal(stateWithSuggestion.value.suggestions.length, 1)
  // Identical submissions replace the same pending suggestion.
  const proposedAgain = await tools.get('db_propose_report').execute(proposeInput, exec)
  assert.equal(proposedAgain.id, proposed.id)
  assert.equal(readEntityRows(dbFile, 'report_suggestions').length, 1)
  // Accepting turns the suggestion into a saved report.
  const accepted = await handler('rpc', { action: 'suggestions.accept', payload: { id: proposed.id } }, new AbortController().signal)
  assert.equal(accepted.ok, true)
  assert.equal(accepted.value.name, '电压趋势推荐')
  assert.equal(readEntityRows(dbFile, 'reports').length, 2)
  assert.equal(readEntityRows(dbFile, 'report_suggestions').length, 0)
  // Dismiss and clear remove pending suggestions without saving reports.
  const second = await tools.get('db_propose_report').execute({ ...proposeInput, name: '第二条推荐' }, exec)
  const dismissed = await handler('rpc', { action: 'suggestions.dismiss', payload: { id: second.id } }, new AbortController().signal)
  assert.equal(dismissed.ok, true)
  assert.equal(readEntityRows(dbFile, 'report_suggestions').length, 0)
  await tools.get('db_propose_report').execute(proposeInput, exec)
  const cleared = await handler('rpc', { action: 'suggestions.clear', payload: {} }, new AbortController().signal)
  assert.equal(cleared.ok, true)
  assert.equal(cleared.value.removed, 1)
  assert.equal(readEntityRows(dbFile, 'report_suggestions').length, 0)
  assert.equal(readEntityRows(dbFile, 'reports').length, 2)
  // Invalid chart types and writes are rejected before anything is stored.
  await assert.rejects(() => tools.get('db_propose_report').execute({
    connectionId: 'conn-test', name: '坏推荐', sql: 'SELECT ts, voltage FROM meters LIMIT 10', chartType: 'unknown',
  }, exec), /不支持的图表类型/)
  await assert.rejects(() => tools.get('db_propose_report').execute({
    connectionId: 'conn-test', name: '坏推荐', sql: 'DELETE FROM meters', chartType: 'line',
  }, exec), /只读/)

  // Dashboard tools compose saved reports, propose pending candidates and save on request.
  const proposedDashboard = await tools.get('db_propose_dashboard').execute({
    name: '电压总览', description: '电压趋势与推荐趋势同属测试电表，适合并排展示。',
    theme: 'cockpit', refreshIntervalSec: 30,
    widgets: [{ reportId: saved.id, w: 6, h: 4 }],
  }, exec)
  assert.equal(proposedDashboard.theme, 'cockpit')
  assert.equal(proposedDashboard.widgetCount, 1)
  assert.match(tools.get('db_propose_dashboard').output.render({}, proposedDashboard)[0].text, /AI 推荐（待确认）/)
  assert.equal(readEntityRows(dbFile, 'dashboards').length, 0)
  const storedDashboardSuggestions = readEntityRows(dbFile, 'dashboard_suggestions')
  assert.equal(storedDashboardSuggestions.length, 1)
  assert.equal(storedDashboardSuggestions[0].id, proposedDashboard.id)
  assert.equal(storedDashboardSuggestions[0].refreshIntervalSec, 30)
  const stateWithDashboardSuggestion = await handler('rpc', { action: 'state', payload: {} }, new AbortController().signal)
  assert.equal(stateWithDashboardSuggestion.value.dashboardSuggestions.length, 1)
  // Identical submissions replace the same pending dashboard suggestion.
  const proposedDashboardAgain = await tools.get('db_propose_dashboard').execute({
    name: '电压总览', description: '电压趋势与推荐趋势同属测试电表，适合并排展示。',
    theme: 'cockpit', refreshIntervalSec: 30,
    widgets: [{ reportId: saved.id, w: 6, h: 4 }],
  }, exec)
  assert.equal(proposedDashboardAgain.id, proposedDashboard.id)
  assert.equal(readEntityRows(dbFile, 'dashboard_suggestions').length, 1)
  // Accepting turns the suggestion into a saved dashboard.
  const acceptedDashboard = await handler('rpc', { action: 'dashboardSuggestions.accept', payload: { id: proposedDashboard.id } }, new AbortController().signal)
  assert.equal(acceptedDashboard.ok, true)
  assert.equal(acceptedDashboard.value.name, '电压总览')
  assert.equal(readEntityRows(dbFile, 'dashboards').length, 1)
  assert.equal(readEntityRows(dbFile, 'dashboard_suggestions').length, 0)
  const listedDashboards = await tools.get('db_list_dashboards').execute({}, exec)
  assert.equal(listedDashboards.dashboards.length, 1)
  assert.equal(listedDashboards.dashboards[0].widgetCount, 1)
  assert.deepEqual(listedDashboards.dashboards[0].reportIds, [saved.id])
  assert.deepEqual(listedDashboards.dashboards[0].reportNames, ['电压趋势'])
  assert.match(tools.get('db_list_dashboards').output.render({}, listedDashboards)[0].text, /电压总览/)
  const dashboardDetail = await tools.get('db_get_dashboard').execute({ id: acceptedDashboard.value.id }, exec)
  assert.equal(dashboardDetail.widgets.length, 1)
  assert.equal(dashboardDetail.widgets[0].x, 0)
  assert.equal(dashboardDetail.widgets[0].y, 0)
  assert.equal(dashboardDetail.reportNames[saved.id], '电压趋势')
  assert.equal(dashboardDetail.theme, 'cockpit')
  await assert.rejects(() => tools.get('db_get_dashboard').execute({ id: 'missing' }, exec), /未找到看板/)
  // Dismiss and clear remove pending dashboard suggestions without saving dashboards.
  const secondDashboard = await tools.get('db_propose_dashboard').execute({
    name: '第二条看板推荐', widgets: [{ reportId: saved.id, w: 6, h: 4 }],
  }, exec)
  const dismissedDashboard = await handler('rpc', { action: 'dashboardSuggestions.dismiss', payload: { id: secondDashboard.id } }, new AbortController().signal)
  assert.equal(dismissedDashboard.ok, true)
  assert.equal(readEntityRows(dbFile, 'dashboard_suggestions').length, 0)
  await tools.get('db_propose_dashboard').execute({
    name: '第三条看板推荐', widgets: [{ reportId: saved.id, w: 6, h: 4 }],
  }, exec)
  const clearedDashboards = await handler('rpc', { action: 'dashboardSuggestions.clear', payload: {} }, new AbortController().signal)
  assert.equal(clearedDashboards.ok, true)
  assert.equal(clearedDashboards.value.removed, 1)
  assert.equal(readEntityRows(dbFile, 'dashboard_suggestions').length, 0)
  const savedDashboard = await tools.get('db_save_dashboard').execute({
    name: '直接保存看板', theme: 'sea', themePalette: 'cool',
    widgets: [{ reportId: saved.id, w: 4, h: 4 }],
  }, exec)
  assert.equal(savedDashboard.theme, 'sea')
  assert.equal(readEntityRows(dbFile, 'dashboards').length, 2)
  assert.equal(readEntityRows(dbFile, 'dashboard_suggestions').length, 0)
  // Unknown report ids are rejected before anything is stored.
  await assert.rejects(() => tools.get('db_propose_dashboard').execute({
    name: '坏看板', widgets: [{ reportId: 'missing', w: 6, h: 4 }],
  }, exec), /不存在的报表/)
})

test('cleanup tools test', async () => {
  await new Promise((resolve) => td.server.close(resolve))
  await rm(tmp, { recursive: true, force: true })
  if (oldHome === undefined) delete process.env.DSH_HOME
  else process.env.DSH_HOME = oldHome
})
