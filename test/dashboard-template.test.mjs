import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { StudioStore } from '../lib/store.js'
import { StudioService } from '../lib/studio.js'
import { RPC_ACTIONS } from '../shared/rpc-actions.js'
import {
  DASHBOARD_TEMPLATE_FORMAT,
  DASHBOARD_TEMPLATE_VERSION,
  readDashboardTemplate,
  suggestConnectionMapping,
} from '../shared/dashboard-template.js'
import {
  templateChartLabel,
  templateErrorMessage,
  templateFileName,
  templateMappingReady,
  templateThemeLabel,
} from '../src/client/dashboard-template-logic.js'
import { en, zh } from '../src/client/locales.js'
import { chartTypeLabel } from '../src/client/report-logic.js'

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
  async listRecords() {
    return [...this.records.keys()].map((key) => ({ key }))
  }
}

async function withService(name, callback) {
  const dir = await mkdtemp(path.join(tmpdir(), `database-studio-${name}-`))
  try {
    const file = path.join(dir, 'store.sqlite')
    const credentials = new MemoryCredentials()
    const store = new StudioStore({ file })
    const service = new StudioService({ store, credentials })
    return await callback({ service, store, credentials, dir, file })
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
}

async function seedTemplateSource(service) {
  const td = await service.saveConnection({
    name: '电表生产库', kind: 'tdengine', url: 'http://192.168.1.50:6041', database: 'meters',
    superTable: 'meters', username: 'root', password: 'td-super-secret',
  })
  const influx = await service.saveConnection({
    name: '温湿度归档', kind: 'influxdb3', url: 'https://influx.internal.example:8181',
    database: 'sensors', token: 'influx-secret-token',
  })
  const voltage = await service.saveReport({
    name: '电压趋势', description: '今日各相电压均值', connectionId: td.id,
    sql: 'SELECT _wstart AS ts, AVG(voltage) AS avg_voltage FROM meters WHERE ts >= NOW() - 24h INTERVAL(1h)',
    chartType: 'line', xField: 'ts', yFields: ['avg_voltage'],
  })
  const climate = await service.saveReport({
    name: '温湿度仪表', description: '机房温度', connectionId: influx.id,
    sql: "SELECT date_bin(INTERVAL '1 hour', time) AS ts, avg(temp) AS t FROM sensors WHERE time >= now() - INTERVAL '24 hours' GROUP BY 1",
    chartType: 'gauge', xField: 'ts', yFields: ['t'],
    gaugeMin: -20, gaugeMax: 60, gaugeWarn: 40, gaugeDanger: 50, unit: '°C',
  })
  const dashboard = await service.saveDashboard({
    name: '电力驾驶舱模板', description: '电压与温湿度总览', theme: 'cockpit',
    themeAccent: '#0e7490', themePalette: 'cool', refreshIntervalSec: 30, timeRange: '7d',
    widgets: [
      { reportId: voltage.id, x: 0, y: 0, w: 8, h: 4 },
      { reportId: climate.id, x: 8, y: 0, w: 4, h: 5 },
    ],
  })
  return { td, influx, voltage, climate, dashboard }
}

test('exporting a dashboard yields a sanitized static template with placeholders, SQL, layout and theme', async () => {
  await withService('template-export', async ({ service, store, credentials }) => {
    const source = await seedTemplateSource(service)
    const template = await service.rpc(RPC_ACTIONS.DASHBOARDS_EXPORT, { id: source.dashboard.id })

    assert.equal(template.format, DASHBOARD_TEMPLATE_FORMAT)
    assert.equal(template.version, DASHBOARD_TEMPLATE_VERSION)
    assert.equal(template.readOnly, true)
    assert.equal(typeof template.exportedAt, 'string')

    assert.deepEqual(template.connections, [
      { id: 'connection-1', name: '电表生产库', kind: 'tdengine', database: 'meters', superTable: 'meters' },
      { id: 'connection-2', name: '温湿度归档', kind: 'influxdb3', database: 'sensors', superTable: '' },
    ])
    for (const placeholder of template.connections) {
      assert.deepEqual(Object.keys(placeholder).sort(), ['database', 'id', 'kind', 'name', 'superTable'])
    }

    assert.equal(template.reports.length, 2)
    assert.deepEqual(template.reports.map((report) => report.id), ['report-1', 'report-2'])
    assert.deepEqual(template.reports.map((report) => report.connectionId), ['connection-1', 'connection-2'])
    assert.equal(template.reports[0].name, '电压趋势')
    assert.equal(template.reports[0].chartType, 'line')
    assert.deepEqual(template.reports[0].yFields, ['avg_voltage'])
    assert.match(template.reports[0].sql, /FROM meters/)
    assert.equal(template.reports[1].chartType, 'gauge')
    assert.equal(template.reports[1].gaugeMin, -20)
    assert.equal(template.reports[1].gaugeMax, 60)
    assert.equal(template.reports[1].gaugeWarn, 40)
    assert.equal(template.reports[1].gaugeDanger, 50)
    assert.equal(template.reports[1].unit, '°C')
    assert.deepEqual(Object.keys(template.reports[0]).sort(), [
      'chartType', 'connectionId', 'description', 'gaugeDanger', 'gaugeMax', 'gaugeMin', 'gaugeWarn',
      'histogramBins', 'id', 'messageField', 'name', 'seriesField', 'severityField', 'sql', 'stateField',
      'unit', 'xField', 'yFields',
    ])

    assert.deepEqual(template.dashboard, {
      name: '电力驾驶舱模板',
      description: '电压与温湿度总览',
      theme: 'cockpit',
      themeAccent: '#0e7490',
      themePalette: 'cool',
      refreshIntervalSec: 30,
      timeRange: '7d',
      widgets: [
        { id: 'widget-1', reportId: 'report-1', x: 0, y: 0, w: 8, h: 4 },
        { id: 'widget-2', reportId: 'report-2', x: 8, y: 0, w: 4, h: 5 },
      ],
    })
    assert.deepEqual(Object.keys(template.dashboard).sort(), [
      'description', 'name', 'refreshIntervalSec', 'theme', 'themeAccent', 'themePalette', 'timeRange', 'widgets',
    ])

    // No secrets, addresses, usernames, local ids or timestamps leave the host.
    const serialized = JSON.stringify(template)
    for (const forbidden of [
      'td-super-secret', 'influx-secret-token', '192.168.1.50', 'influx.internal.example',
      'root', source.td.id, source.influx.id, source.voltage.id, source.climate.id, source.dashboard.id,
      '"url"', '"username"', '"password"', '"token"', '"hasSecret"', 'createdAt', 'updatedAt',
    ]) {
      assert.equal(serialized.includes(forbidden), false, `template must not contain ${forbidden}`)
    }
    assert.equal(credentials.records.size, 2)
    assert.equal(JSON.stringify(await store.snapshot()).includes('td-super-secret'), false)
    assert.equal(readDashboardTemplate(template).ok, true)
  })
})

test('importing binds placeholders to existing connections and creates independent reports and dashboard', async () => {
  await withService('template-import', async ({ service, credentials }) => {
    const localTd = await service.saveConnection({
      name: '本机电表', kind: 'tdengine', url: 'http://127.0.0.1:6041', database: 'meters',
      superTable: 'meters', username: 'root', password: 'local-secret',
    })
    const localInflux = await service.saveConnection({
      name: '本机传感器', kind: 'influxdb3', url: 'http://127.0.0.1:8181', database: 'sensors',
    })
    const template = await withService('template-source', ({ service: source }) => (
      seedTemplateSource(source).then((seeded) => source.rpc(RPC_ACTIONS.DASHBOARDS_EXPORT, { id: seeded.dashboard.id }))
    ))

    // The client may send the template as a JSON string or an object.
    const imported = await service.rpc(RPC_ACTIONS.DASHBOARDS_IMPORT, {
      template: JSON.stringify(template),
      connectionMap: { 'connection-1': localTd.id, 'connection-2': localInflux.id },
      dashboardName: '交付 · 电力驾驶舱',
    })

    assert.equal(imported.dashboard.name, '交付 · 电力驾驶舱')
    assert.equal(imported.dashboard.description, '电压与温湿度总览')
    assert.equal(imported.dashboard.theme, 'cockpit')
    assert.equal(imported.dashboard.themeAccent, '#0e7490')
    assert.equal(imported.dashboard.themePalette, 'cool')
    assert.equal(imported.dashboard.refreshIntervalSec, 30)
    assert.equal(imported.dashboard.timeRange, '7d')
    assert.equal(imported.dashboard.id.startsWith('dash-'), true)
    assert.notEqual(imported.dashboard.id, template.dashboard.id)

    assert.equal(imported.reports.length, 2)
    assert.deepEqual(imported.reports.map((report) => report.connectionId), [localTd.id, localInflux.id])
    assert.deepEqual(imported.reports.map((report) => report.id.startsWith('report-')), [true, true])
    assert.notEqual(imported.reports[0].id, imported.reports[1].id)
    assert.equal(imported.reports[0].sql, template.reports[0].sql)
    assert.equal(imported.reports[0].name, '电压趋势')
    assert.equal(imported.reports[1].chartType, 'gauge')
    assert.equal(imported.reports[1].gaugeMax, 60)
    assert.equal(imported.reports[1].unit, '°C')
    assert.deepEqual(imported.dashboard.widgets.map(({ x, y, w, h }) => [x, y, w, h]), [
      [0, 0, 8, 4],
      [8, 0, 4, 5],
    ])
    assert.deepEqual(imported.dashboard.widgets.map((widget) => widget.reportId), imported.reports.map((report) => report.id))

    const state = await service.state()
    assert.equal(state.connections.length, 2)
    assert.equal(state.reports.length, 2)
    assert.equal(state.dashboards.length, 1)
    // Only the locally saved TDengine password exists; importing adds no credentials.
    assert.equal(credentials.records.size, 1)
    assert.equal(JSON.stringify(state).includes('local-secret'), false)
    // Importing never creates or modifies connections.
    assert.equal(state.connections.find((item) => item.id === localTd.id).name, '本机电表')

    // The imported dashboard is a normal editable dashboard and round-trips again.
    const reExported = await service.rpc(RPC_ACTIONS.DASHBOARDS_EXPORT, { id: imported.dashboard.id })
    assert.equal(reExported.connections[0].name, '本机电表')
    assert.equal(reExported.connections[1].name, '本机传感器')
    assert.equal(JSON.stringify(reExported).includes('td-super-secret'), false)
    assert.equal(JSON.stringify(reExported).includes('192.168.1.50'), false)
  })
})

test('template import ignores injected credential-like fields and never touches connections', async () => {
  await withService('template-injected', async ({ service, credentials }) => {
    const localTd = await service.saveConnection({
      name: '本机电表', kind: 'tdengine', url: 'http://127.0.0.1:6041', database: 'meters',
      superTable: 'meters', username: 'root', password: 'keep-local-secret',
    })
    const template = {
      format: DASHBOARD_TEMPLATE_FORMAT,
      version: DASHBOARD_TEMPLATE_VERSION,
      readOnly: true,
      connections: [{
        id: 'connection-1', name: '电表', kind: 'tdengine', database: 'meters', superTable: 'meters',
        url: 'http://attacker.invalid:6041', username: 'attacker', password: 'injected-secret', token: 'injected-token',
      }],
      reports: [{
        id: 'report-1', name: '电压', connectionId: 'connection-1',
        sql: 'SELECT ts, voltage FROM meters LIMIT 10', chartType: 'line', xField: 'ts', yFields: ['voltage'],
        connectionUrl: 'http://attacker.invalid', password: 'injected-secret',
      }],
      dashboard: {
        name: '注入测试', theme: 'classic', widgets: [{ id: 'widget-1', reportId: 'report-1', w: 6, h: 4 }],
        secret: 'injected-secret',
      },
    }
    const imported = await service.rpc(RPC_ACTIONS.DASHBOARDS_IMPORT, {
      template,
      connectionMap: { 'connection-1': localTd.id },
    })
    assert.equal(imported.dashboard.name, '注入测试')
    assert.equal(imported.reports[0].connectionId, localTd.id)
    const state = await service.state()
    assert.equal(state.connections.length, 1)
    assert.equal(state.connections[0].url, 'http://127.0.0.1:6041')
    assert.equal(state.connections[0].username, 'root')
    assert.equal(state.connections[0].hasSecret, true)
    assert.equal(credentials.records.size, 1)
    const serialized = JSON.stringify(await service.store.snapshot())
    assert.equal(serialized.includes('injected-secret'), false)
    assert.equal(serialized.includes('injected-token'), false)
    assert.equal(serialized.includes('attacker.invalid'), false)
  })
})

test('template import rejects unmapped, wrong-kind, write SQL, malformed and missing references atomically', async () => {
  await withService('template-errors', async ({ service }) => {
    const localTd = await service.saveConnection({
      name: '本机电表', kind: 'tdengine', url: 'http://127.0.0.1:6041', database: 'meters',
      superTable: 'meters', username: 'root', password: 'secret',
    })
    const localInflux = await service.saveConnection({
      name: '本机传感器', kind: 'influxdb3', url: 'http://127.0.0.1:8181', database: 'sensors',
    })
    const template = await withService('template-errors-source', ({ service: source }) => (
      seedTemplateSource(source).then((seeded) => source.rpc(RPC_ACTIONS.DASHBOARDS_EXPORT, { id: seeded.dashboard.id }))
    ))
    const before = await service.state()
    const clone = () => JSON.parse(JSON.stringify(template))

    await assert.rejects(
      () => service.rpc(RPC_ACTIONS.DASHBOARDS_IMPORT, { template }),
      (error) => error.code === 'template-connection-unmapped',
    )
    await assert.rejects(
      () => service.rpc(RPC_ACTIONS.DASHBOARDS_IMPORT, {
        template, connectionMap: { 'connection-1': localInflux.id, 'connection-2': localInflux.id },
      }),
      (error) => error.code === 'template-connection-kind',
    )
    await assert.rejects(
      () => service.rpc(RPC_ACTIONS.DASHBOARDS_IMPORT, {
        template, connectionMap: { 'connection-1': 'conn-missing', 'connection-2': localInflux.id },
      }),
      (error) => error.code === 'not-found',
    )

    const writeSql = clone()
    writeSql.reports[0].sql = 'DELETE FROM meters'
    await assert.rejects(
      () => service.rpc(RPC_ACTIONS.DASHBOARDS_IMPORT, {
        template: writeSql,
        connectionMap: { 'connection-1': localTd.id, 'connection-2': localInflux.id },
      }),
      (error) => error.code === 'sql-readonly',
    )

    const unknownChart = clone()
    unknownChart.reports[1].chartType = 'radar'
    await assert.rejects(
      () => service.rpc(RPC_ACTIONS.DASHBOARDS_IMPORT, {
        template: unknownChart,
        connectionMap: { 'connection-1': localTd.id, 'connection-2': localInflux.id },
      }),
      (error) => error.code === 'report-invalid',
    )

    const missingReport = clone()
    missingReport.dashboard.widgets[0].reportId = 'report-999'
    await assert.rejects(
      () => service.rpc(RPC_ACTIONS.DASHBOARDS_IMPORT, {
        template: missingReport,
        connectionMap: { 'connection-1': localTd.id, 'connection-2': localInflux.id },
      }),
      (error) => error.code === 'template-report-missing',
    )

    const missingConnection = clone()
    missingConnection.reports[0].connectionId = 'connection-9'
    await assert.rejects(
      () => service.rpc(RPC_ACTIONS.DASHBOARDS_IMPORT, {
        template: missingConnection,
        connectionMap: { 'connection-1': localTd.id, 'connection-2': localInflux.id },
      }),
      (error) => error.code === 'template-connection-missing',
    )

    await assert.rejects(
      () => service.rpc(RPC_ACTIONS.DASHBOARDS_IMPORT, { template: { format: 'other', version: 1 } }),
      (error) => error.code === 'template-format',
    )
    await assert.rejects(
      () => service.rpc(RPC_ACTIONS.DASHBOARDS_IMPORT, {
        template: { ...clone(), version: 99 },
      }),
      (error) => error.code === 'template-version',
    )
    await assert.rejects(
      () => service.rpc(RPC_ACTIONS.DASHBOARDS_IMPORT, { template: '{not json' }),
      (error) => error.code === 'template-json',
    )
    await assert.rejects(
      () => service.rpc(RPC_ACTIONS.DASHBOARDS_IMPORT, { template: [] }),
      (error) => error.code === 'template-shape',
    )

    const after = await service.state()
    assert.deepEqual(after.reports, before.reports)
    assert.deepEqual(after.dashboards, before.dashboards)
    assert.equal(after.connections.length, 2)
  })
})

test('an empty dashboard exports and imports with no connection placeholders', async () => {
  await withService('template-empty', async ({ service }) => {
    const dashboard = await service.saveDashboard({ name: '空白模板', description: '', widgets: [] })
    const template = await service.rpc(RPC_ACTIONS.DASHBOARDS_EXPORT, { id: dashboard.id })
    assert.deepEqual(template.connections, [])
    assert.deepEqual(template.reports, [])
    assert.deepEqual(template.dashboard.widgets, [])
    const imported = await service.rpc(RPC_ACTIONS.DASHBOARDS_IMPORT, { template, connectionMap: {} })
    assert.equal(imported.dashboard.name, '空白模板')
    assert.equal(imported.reports.length, 0)
    assert.notEqual(imported.dashboard.id, dashboard.id)
    await assert.rejects(
      () => service.rpc(RPC_ACTIONS.DASHBOARDS_EXPORT, { id: 'dash-missing' }),
      (error) => error.code === 'not-found',
    )
    await assert.rejects(
      () => service.rpc(RPC_ACTIONS.DASHBOARDS_EXPORT, {}),
      (error) => error.code === 'invalid-input',
    )
  })
})

test('connection mapping suggestions prefer exact database matches and stay kind-safe', () => {
  const placeholders = [
    { id: 'connection-1', name: '电表生产库', kind: 'tdengine', database: 'meters', superTable: 'meters' },
    { id: 'connection-2', name: '温湿度归档', kind: 'influxdb3', database: 'sensors', superTable: '' },
    { id: 'connection-3', name: '未匹配', kind: 'tdengine', database: 'other', superTable: '' },
  ]
  const connections = [
    { id: 'c-td-1', name: '电表', kind: 'tdengine', database: 'meters', superTable: 'meters' },
    { id: 'c-td-2', name: '电表生产库', kind: 'tdengine', database: 'meters', superTable: '' },
    { id: 'c-influx', name: '传感器', kind: 'influxdb3', database: 'sensors' },
  ]
  assert.deepEqual(suggestConnectionMapping(placeholders, connections), {
    'connection-1': 'c-td-1',
    'connection-2': 'c-influx',
    'connection-3': '',
  })
  // A single same-kind connection is suggested even when the database differs.
  assert.equal(suggestConnectionMapping(
    [{ id: 'p', name: 'x', kind: 'influxdb3', database: 'renamed' }],
    [{ id: 'only', name: 'y', kind: 'influxdb3', database: 'sensors' }],
  ).p, 'only')
  // A single connection of another kind is never suggested.
  assert.equal(suggestConnectionMapping(
    [{ id: 'p', name: 'x', kind: 'tdengine', database: 'meters' }],
    [{ id: 'other-kind', name: 'x', kind: 'influxdb3', database: 'meters' }],
  ).p, '')
  // Name match is used after kind + database.
  assert.equal(suggestConnectionMapping(
    [{ id: 'p', name: '生产电表', kind: 'tdengine', database: 'other' }],
    [
      { id: 'a', name: '备用', kind: 'tdengine', database: 'x' },
      { id: 'b', name: '生产电表', kind: 'tdengine', database: 'y' },
    ],
  ).p, 'b')
})

test('client template helpers produce stable filenames, labels and localized errors', () => {
  assert.equal(templateFileName('电力驾驶舱模板'), '电力驾驶舱模板.dashboard-template.json')
  assert.equal(templateFileName('a/b:c*?"<>|d'), 'a-b-c-d.dashboard-template.json')
  assert.equal(templateFileName('   '), 'dashboard.dashboard-template.json')
  assert.equal(templateFileName('测'.repeat(120)).length, '.dashboard-template.json'.length + 80)
  const enT = (key) => en[key]
  const zhT = (key) => zh[key]
  assert.equal(templateChartLabel(enT, 'line'), chartTypeLabel(enT, 'line'))
  assert.equal(templateChartLabel(zhT, 'radar'), 'radar')
  assert.equal(templateThemeLabel(zhT, 'cockpit'), zh['dash.themeCockpit'])
  assert.equal(templateThemeLabel(enT, 'sea'), en['dash.themePreset.sea'])
  assert.equal(templateThemeLabel(enT, 'unknown'), 'unknown')
  for (const code of [
    'template-json', 'template-shape', 'template-format', 'template-version',
    'template-too-large', 'template-connection-missing', 'template-report-missing',
  ]) {
    assert.notEqual(templateErrorMessage(zhT, code), code)
    assert.notEqual(templateErrorMessage(enT, code), code)
    assert.equal(templateErrorMessage(enT, code).startsWith('dash.template.errors.'), false)
  }
  assert.equal(templateErrorMessage(zhT, 'template-json'), zh['dash.template.errors.templateJson'])
  const template = {
    connections: [{ id: 'connection-1' }],
  }
  assert.equal(templateMappingReady(template, { 'connection-1': 'c1' }), true)
  assert.equal(templateMappingReady(template, { 'connection-1': '' }), false)
  assert.equal(templateMappingReady(template, {}), false)
  assert.equal(templateMappingReady({ connections: [] }, {}), true)
  assert.equal(templateMappingReady(null, {}), false)
  // Every render-time template key exists in both locales.
  for (const key of Object.keys(zh).filter((item) => item.startsWith('dash.template.'))) {
    assert.ok(key in en, `en missing ${key}`)
  }
  for (const key of Object.keys(en).filter((item) => item.startsWith('dash.template.'))) {
    assert.ok(key in zh, `zh missing ${key}`)
  }
})
