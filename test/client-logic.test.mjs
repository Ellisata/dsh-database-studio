import assert from 'node:assert/strict'
import test from 'node:test'
import { en } from '../src/client/locales.js'
import {
  connectionDraftFrom,
  connectionKindDraft,
  connectionPayload,
  connectionValidationError,
  isInsecureSqlAddress,
  newConnectionDraft,
} from '../src/client/connection-logic.js'
import {
  newReportDraft,
  reportDraftFrom,
  reportSavePayload,
  reportUsageFor,
  toggleYFieldSelection,
} from '../src/client/report-logic.js'
import {
  dictionaryPreviewRows,
  thingModelPreviewRows,
  thingSourceDraft,
  thingSourceDraftFrom,
  thingSourcePayload,
} from '../src/client/thing-model-logic.js'
import { filterReports, matchesReport, sortReports } from '../shared/report-search.js'

// The extracted logic modules are pure: no React, DOM, or RPC is needed.
const t = (key) => en[key]

test('connection drafts, validation and payloads follow the form rules', () => {
  assert.equal(isInsecureSqlAddress('http://127.0.0.1:6041'), false)
  assert.equal(isInsecureSqlAddress('https://db.example.com'), false)
  assert.equal(isInsecureSqlAddress('http://db.example.com:6041'), true)
  assert.equal(isInsecureSqlAddress('db.example.com:6041'), true)

  const base = newConnectionDraft()
  assert.deepEqual(base, {
    name: '', kind: 'tdengine', url: '', database: '', superTable: '',
    username: '', password: '', token: '', clearSecret: false,
  })
  assert.equal(connectionValidationError(base, t), en['conn.validation.name'])
  assert.equal(connectionValidationError({ ...base, name: 'n' }, t), en['conn.validation.url'])
  assert.equal(connectionValidationError({ ...base, name: 'n', url: 'u' }, t), en['conn.validation.database'])
  assert.equal(
    connectionValidationError({ ...base, name: 'n', url: 'u', database: 'd' }, t),
    en['conn.validation.superTable'],
  )
  const td = { ...base, name: 'n', url: 'u', database: 'd', superTable: 'meters' }
  assert.equal(connectionValidationError(td, t), en['conn.validation.username'])
  assert.equal(connectionValidationError({ ...td, username: 'root' }, t), '')
  assert.equal(
    connectionValidationError({ ...base, name: 'n', url: 'u', database: 'd', kind: 'influxdb3' }, t),
    '',
  )

  const switched = connectionKindDraft({ ...td, username: 'root', password: 'p' }, 'influxdb3')
  assert.equal(switched.kind, 'influxdb3')
  assert.equal(switched.username, '')
  assert.equal(switched.superTable, '')
  assert.equal(switched.password, '')
  const back = connectionKindDraft(switched, 'tdengine')
  assert.equal(back.superTable, '')

  const editPayload = connectionPayload({ ...td, id: 'stale' }, 'conn-1', { id: 'conn-0' })
  assert.equal(editPayload.id, 'conn-1')
  assert.equal('copySecretFrom' in editPayload, false)
  const copyPayload = connectionPayload({ ...td, id: 'stale' }, null, { id: 'conn-0' })
  assert.equal('id' in copyPayload, false)
  assert.equal(copyPayload.copySecretFrom, 'conn-0')

  const draft = connectionDraftFrom({
    name: 'm', kind: 'influxdb3', url: 'u', database: 'd', superTable: 's', username: 'x', hasSecret: true,
  })
  assert.equal(draft.superTable, 's')
  assert.equal(draft.password, '')
  assert.equal(draft.token, '')
})

test('report drafts and save payloads validate and coerce numbers', () => {
  const connections = [{ id: 'conn-1' }]
  const draft = newReportDraft(connections)
  assert.equal(draft.connectionId, 'conn-1')
  assert.equal(draft.chartType, 'line')
  assert.equal(draft.gaugeMin, '0')
  assert.equal(draft.histogramBins, '12')
  assert.equal(reportSavePayload(draft, t).error, en['reports.validation.name'])

  const named = { ...draft, name: '电压趋势', sql: 'SELECT 1' }
  assert.equal(reportSavePayload(named, t).payload.name, '电压趋势')
  assert.equal(reportSavePayload({ ...named, connectionId: '' }, t).error, en['reports.validation.connection'])
  assert.equal(reportSavePayload({ ...named, sql: '   ' }, t).error, en['reports.validation.sql'])

  for (const chartType of ['stat', 'gauge', 'tank', 'sparkline', 'histogram', 'heatmap', 'pie', 'donut']) {
    const single = reportSavePayload({ ...named, chartType, yFields: ['a', 'b', 'c'] }, t).payload
    assert.deepEqual(single.yFields, ['a'], `${chartType} keeps one value field`)
  }
  assert.deepEqual(reportSavePayload({ ...named, chartType: 'line', yFields: ['a', 'b'] }, t).payload.yFields, ['a', 'b'])

  assert.equal(
    reportSavePayload({ ...named, chartType: 'gauge', gaugeMin: '10', gaugeMax: '0' }, t).error,
    en['reports.validation.gaugeRange'],
  )
  assert.equal(
    reportSavePayload({ ...named, chartType: 'tank', gaugeMin: '0', gaugeMax: '10', gaugeWarn: 'x' }, t).error,
    en['reports.validation.gaugeNumber'],
  )
  const gauge = reportSavePayload({
    ...named, chartType: 'gauge', gaugeMin: '0', gaugeMax: '10',
    gaugeWarn: '7', gaugeDanger: '', unit: ' m ',
  }, t).payload
  assert.deepEqual(
    [gauge.gaugeMin, gauge.gaugeMax, gauge.gaugeWarn, gauge.gaugeDanger, gauge.unit],
    [0, 10, 7, null, 'm'],
  )

  assert.equal(
    reportSavePayload({ ...named, chartType: 'histogram', histogramBins: '2' }, t).error,
    en['reports.validation.histogramBins'],
  )
  assert.equal(
    reportSavePayload({ ...named, chartType: 'histogram', histogramBins: '20' }, t).payload.histogramBins,
    20,
  )

  const prefilled = reportDraftFrom({
    id: 'r1', name: '仪表', connectionId: 'conn-1', sql: 'SELECT 1', chartType: 'gauge',
    xField: 't', yFields: ['v'], gaugeMin: 0, gaugeMax: 10, gaugeWarn: null, gaugeDanger: 9,
    unit: 'm', histogramBins: 20,
  })
  assert.equal(prefilled.gaugeMin, '0')
  assert.equal(prefilled.gaugeWarn, '')
  assert.equal(prefilled.gaugeDanger, '9')
  assert.equal(prefilled.histogramBins, '20')
  assert.deepEqual(prefilled.yFields, ['v'])
})

test('report field toggling and dashboard usage counting stay pure', () => {
  assert.deepEqual(toggleYFieldSelection([], ['a', 'b'], ['a', 'b'], 'a'), ['b'])
  assert.deepEqual(toggleYFieldSelection(['a'], ['a', 'b'], ['a'], 'b'), ['a', 'b'])
  assert.equal(toggleYFieldSelection(['a'], ['a', 'b'], ['a'], 'a'), null)

  const dashboards = [
    { id: 'd1', widgets: [{ reportId: 'r1' }, { reportId: 'r1' }, { reportId: 'r2' }] },
    { id: 'd2', widgets: [] },
    { id: 'd3', widgets: [{ reportId: 'r1' }] },
  ]
  assert.deepEqual(reportUsageFor(dashboards, 'r1'), { dashboards: 2, widgets: 3 })
  assert.deepEqual(reportUsageFor(dashboards, 'missing'), { dashboards: 0, widgets: 0 })
})

test('thing-model source drafts, payloads and previews stay pure', () => {
  const draft = thingSourceDraft()
  assert.equal(draft.authHeaderName, 'X-API-Key')
  assert.equal(draft.itemsPath, 'data.items')
  assert.equal(draft.mapping.modelCode, 'code')

  const payload = thingSourcePayload({
    ...draft, name: '物模型', baseUrl: 'https://iot.example.test',
    headersText: 'X-Tenant-Id=123', queryText: 'q=2', body: '{}', method: 'GET',
  }, null, t, 'src-1')
  assert.deepEqual(payload.headers, [{ name: 'X-Tenant-Id', value: '123' }])
  assert.deepEqual(payload.query, [{ name: 'q', value: '2' }])
  assert.equal(payload.body, '')
  assert.equal(payload.copyApiKeyFrom, 'src-1')
  assert.equal('id' in payload, false)
  assert.throws(() => thingSourcePayload({ ...draft, headersText: 'broken' }, null, t), /Line 1/)

  const prefilled = thingSourceDraftFrom({
    name: 's', baseUrl: 'u', authType: 'bearer',
    headers: [{ name: 'a', value: 'b' }],
    pagination: { mode: 'cursor', itemsPath: 'data.records', pageSize: 50 },
    transform: { mode: 'jsonata', script: 'x', mapping: { modelCode: 'id' } },
  })
  assert.equal(prefilled.headersText, 'a=b')
  assert.equal(prefilled.paginationMode, 'cursor')
  assert.equal(prefilled.pageSize, '50')
  assert.equal(prefilled.transformMode, 'jsonata')
  assert.equal(prefilled.script, 'x')
  assert.equal(prefilled.mapping.modelCode, 'id')

  const preview = thingModelPreviewRows([
    { code: 'M1', properties: [{ code: 'P1' }, { code: 'P2' }] },
    { code: 'M2', properties: [] },
    { code: 'M3', properties: [{ code: 'P3' }] },
  ], 2)
  assert.equal(preview.total, 4)
  assert.equal(preview.rows.length, 2)

  const dictionary = dictionaryPreviewRows({
    models: [{ code: 'M1' }],
    properties: [{ modelCode: 'M1', propertyCode: 'P1' }, { modelCode: 'M1', propertyCode: 'P2' }],
  }, 1)
  assert.equal(dictionary.truncated, true)
  assert.equal(dictionary.rows.length, 1)
})

test('report search matches fields, ANDs tokens, applies facets and sorts', () => {
  const reports = [
    {
      id: 'r1', name: '车间温度趋势', description: '昨日平均温度', connectionId: 'c1', chartType: 'line',
      sql: 'SELECT ts, AVG(temp) FROM meters INTERVAL(1h)', updatedAt: '2026-01-02T00:00:00.000Z',
    },
    {
      id: 'r2', name: '电压仪表', description: '', connectionId: 'c2', chartType: 'gauge',
      sql: 'SELECT voltage FROM meters', updatedAt: '2026-01-03T00:00:00.000Z',
    },
    {
      id: 'r3', name: '压力分布', description: '压力直方图', connectionId: 'c1', chartType: 'histogram',
      sql: 'SELECT pressure FROM samples', updatedAt: '2026-01-01T00:00:00.000Z',
    },
  ]
  const connectionById = new Map([
    ['c1', { id: 'c1', name: '电表库', database: 'demo' }],
    ['c2', { id: 'c2', name: '压力库', database: 'metrics' }],
  ])

  assert.deepEqual(filterReports(reports, { query: '', connectionById }).map((r) => r.id), ['r1', 'r2', 'r3'])
  assert.deepEqual(filterReports(reports, { query: '温度 1h', connectionById }).map((r) => r.id), ['r1'])
  assert.deepEqual(filterReports(reports, { query: 'SELECT', connectionById }).map((r) => r.id), ['r1', 'r2', 'r3'])
  assert.deepEqual(filterReports(reports, { query: 'gauge', connectionById }).map((r) => r.id), ['r2'])
  assert.deepEqual(filterReports(reports, { query: '压力库', connectionById }).map((r) => r.id), ['r2'])
  assert.deepEqual(filterReports(reports, { connectionId: 'c1', connectionById }).map((r) => r.id), ['r1', 'r3'])
  assert.deepEqual(filterReports(reports, { chartType: 'gauge', connectionById }).map((r) => r.id), ['r2'])
  assert.equal(matchesReport(reports[0], { query: '不存在' }), false)

  assert.deepEqual(sortReports(reports).map((r) => r.id), ['r2', 'r1', 'r3'])
  const named = [{ id: 'b', name: 'Beta' }, { id: 'a', name: 'Alpha' }]
  assert.deepEqual(sortReports(named, 'name').map((r) => r.id), ['a', 'b'])
  assert.deepEqual(sortReports(reports, 'stored').map((r) => r.id), ['r1', 'r2', 'r3'])
})
