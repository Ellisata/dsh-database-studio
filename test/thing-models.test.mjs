import test from 'node:test'
import assert from 'node:assert/strict'
import http from 'node:http'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { StudioStore } from '../lib/store.js'
import { StudioService } from '../lib/studio.js'
import { fetchThingModels, normalizeThingSourceDraft } from '../lib/thing-models.js'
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
  async listRecords() { return [...this.records.keys()].map((key) => ({ key })) }
}

function listen(handler) {
  return new Promise((resolve) => {
    const server = http.createServer(handler)
    server.listen(0, '127.0.0.1', () => resolve({ server, url: `http://127.0.0.1:${server.address().port}` }))
  })
}

const requests = []
const api = await listen(async (req, res) => {
  const url = new URL(req.url, 'http://localhost')
  requests.push({ path: url.pathname, query: Object.fromEntries(url.searchParams), headers: req.headers })
  const json = (body, status = 200) => {
    res.writeHead(status, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify(body))
  }
  const model = (code, name, properties) => ({ code, name, props: properties })
  const prop = (id, label, unit = '', type = '', note = '') => ({ id, label, unit, type, note })
  if (url.pathname === '/v1/thing-models') {
    if (req.headers['x-api-key'] !== 'secret-123') return json({ error: 'unauthorized' }, 401)
    if (url.searchParams.get('tenant') !== 'shop') return json({ error: 'tenant required' }, 400)
    const page = Number(url.searchParams.get('page'))
    const pageSize = Number(url.searchParams.get('pageSize'))
    const all = [
      model('M1', '一号设备', [prop('TEMP', '温度', '°C', 'double', '测点温度'), prop('DEV', '设备编号', '', 'string')]),
      model('M2', '二号设备', [prop('TEMP', '温度', '°C', 'double')]),
      model('M3', '三号设备', [prop('PRESSURE', '压力', 'kPa', 'double')]),
    ]
    const start = (page - 1) * pageSize
    json({ data: { items: all.slice(start, start + pageSize), total: all.length } })
    return
  }
  if (url.pathname === '/v1/cursor') {
    if (req.headers.authorization !== 'Bearer cursor-secret') return json({ error: 'unauthorized' }, 401)
    if (!url.searchParams.get('cursor')) {
      json({
        result: {
          nextCursor: 'page-2',
          records: [{ model: 'C1', caption: '游标设备一', fields: [{ key: 'STATE', caption: '运行状态', u: '' }] }],
        },
      })
      return
    }
    json({
      result: {
        nextCursor: null,
        records: [{ model: 'C2', caption: '游标设备二', fields: [{ key: 'SPEED', caption: '转速', u: 'rpm' }] }],
      },
    })
    return
  }
  if (url.pathname === '/openApi/thingModel/sync') {
    if (req.headers['x-api-key'] !== 'sample-key') {
      return json({ code: '38004', msg: '开放接口密钥无效', isSuccess: false, data: null }, 401)
    }
    if (url.searchParams.get('size') !== '2') {
      return json({ code: '10001', msg: 'size 超出范围：示例 mock 只接受 2', isSuccess: false, data: null })
    }
    const after = url.searchParams.get('after')
    if (!after) {
      json({
        code: '0', msg: 'success', isSuccess: true,
        data: {
          size: 2, hasMore: true, nextAfter: 'next-token',
          records: [
            {
              thingModelCode: 'TEST', thingModelName: '测试物模型',
              properties: [{ propertyCode: 'TEMP', propertyName: '温度', unit: '°C', accessMode: '读写', description: '可选' }],
            },
            { thingModelCode: 'EMPTY', thingModelName: '零属性模型', properties: [] },
          ],
        },
        serverTime: '2026-12-15 10:30:00',
      })
      return
    }
    if (after === 'next-token') {
      json({
        code: '0', msg: 'success', isSuccess: true,
        data: {
          size: 2, hasMore: false, nextAfter: 'ignored-after-hasMore-false',
          records: [{ thingModelCode: 'LAST', thingModelName: '最后一页模型', properties: [] }],
        },
        serverTime: '2026-12-15 10:30:01',
      })
      return
    }
    return json({ code: '10001', msg: '游标不合法', isSuccess: false, data: null })
  }
  if (url.pathname === '/openApi/thingModel/business-error') {
    json({ code: '10001', msg: '游标不合法', isSuccess: false, data: null })
    return
  }
  if (url.pathname === '/v1/nested') {
    if (req.headers['x-api-key'] !== 'nested-secret') return json({ error: 'unauthorized' }, 401)
    json({
      data: {
        records: [
          { model: 'J1', title: '嵌套设备一', fields: [{ key: 'VOLT', caption: '电压', u: 'V' }] },
          { model: 'J2', title: '嵌套设备二', fields: [{ key: 'CURR', caption: '电流', u: 'A' }] },
        ],
      },
    })
    return
  }
  if (url.pathname === '/v1/failure') {
    res.writeHead(503, { 'Content-Type': 'text/plain' })
    res.end('upstream unavailable')
    return
  }
  res.writeHead(404)
  res.end()
})

const tmp = await mkdtemp(path.join(tmpdir(), 'database-studio-thing-models-test-'))
const credentials = new MemoryCredentials()
const store = new StudioStore({ file: path.join(tmp, 'store.sqlite') })
const service = new StudioService({ store, credentials })

const mappingSource = {
  name: '工厂物模型',
  baseUrl: api.url,
  authType: 'apiKeyHeader',
  authConfig: { headerName: 'X-API-Key', queryName: 'api_key' },
  apiKey: 'secret-123',
  method: 'GET',
  path: '/v1/thing-models',
  query: [{ name: 'tenant', value: 'shop' }],
  headers: [],
  body: '',
  timeoutMs: 5000,
  pagination: {
    mode: 'page', itemsPath: 'data.items', pageParam: 'page', pageSizeParam: 'pageSize',
    pageStart: 1, pageSize: 2, totalPath: 'data.total', cursorParam: 'cursor', cursorPath: '', maxPages: 10,
  },
  transform: {
    mode: 'mapping',
    mapping: {
      modelCode: 'code', modelName: 'name', properties: 'props',
      propertyCode: 'id', propertyName: 'label', unit: 'unit', dataType: 'type', description: 'note',
    },
    script: '',
  },
}

async function addConnection(id = 'conn-test') {
  const now = new Date().toISOString()
  await store.mutate((draft) => {
    draft.connections.push({
      id, name: '测试连接', kind: 'tdengine', url: 'http://127.0.0.1:6041', database: 'iot_hand',
      superTable: 's_hand', username: 'root', createdAt: now, updatedAt: now,
    })
  })
}

await addConnection()
const savedSource = await service.saveThingSource(mappingSource)
const state0 = await service.state()
assert.equal(state0.thingSources[0].hasApiKey, true)
assert.equal(JSON.stringify(state0).includes('secret-123'), false)
const persistedState = [
  ...readEntityRows(path.join(tmp, 'store.sqlite'), 'thing_sources'),
  ...readEntityRows(path.join(tmp, 'store.sqlite'), 'connections'),
]
assert.equal(JSON.stringify(persistedState).includes('secret-123'), false)

test('saves a thing-model source without persisting the API key', async () => {
  assert.equal(savedSource.hasApiKey, true)
  assert.equal(savedSource.apiKey, undefined)
  assert.equal(savedSource.authConfig.headerName, 'X-API-Key')
  assert.equal(credentials.records.size, 1)
})

test('fetches page-based sources with configured header auth and maps fixed fields', async () => {
  requests.length = 0
  const result = await service.testThingSource({ id: savedSource.id })
  assert.equal(result.pageCount, 2)
  assert.equal(result.modelCount, 3)
  assert.equal(result.propertyCount, 4)
  assert.deepEqual(result.thingModels[0], {
    thingModelCode: 'M1',
    thingModelName: '一号设备',
    properties: [
      { propertyCode: 'TEMP', propertyName: '温度', unit: '°C', dataType: 'double', accessMode: '', description: '测点温度' },
      { propertyCode: 'DEV', propertyName: '设备编号', unit: '', dataType: 'string', accessMode: '', description: '' },
    ],
  })
  assert.equal(requests.length, 2)
  assert.equal(requests[0].query.tenant, 'shop')
  assert.equal(requests[0].query.page, '1')
  assert.equal(requests[0].query.pageSize, '2')
  assert.equal(requests[1].query.page, '2')
  assert.equal('maxPages' in requests[0].query, false)
  assert.equal(requests[0].headers['x-api-key'], 'secret-123')
})

test('syncs a validated batch into the per-connection dictionary and replaces on resync', async () => {
  const synced = await service.syncThingModels({ sourceId: savedSource.id, connectionId: 'conn-test' })
  assert.equal(synced.modelCount, 3)
  assert.equal(synced.propertyCount, 4)
  const state = await service.state()
  assert.equal(state.dictionaries.length, 1)
  assert.equal(state.dictionaries[0].connectionId, 'conn-test')
  assert.equal(state.dictionaries[0].sourceName, '工厂物模型')
  assert.deepEqual(state.dictionaries[0].models.map((model) => model.code), ['M1', 'M2', 'M3'])
  assert.equal(state.dictionaries[0].properties.find((property) => property.modelCode === 'M1' && property.propertyCode === 'TEMP').name, '温度')

  await service.syncThingModels({ sourceId: savedSource.id, connectionId: 'conn-test' })
  assert.equal((await service.state()).dictionaries.length, 1)
})

test('query results carry only relevant labels and disambiguate property names by model', async () => {
  const state = await store.snapshot()
  const result = service.dictionaryLabelsForResult(state, 'conn-test', {
    columns: [{ name: 'ts' }, { name: 'thing_model_code' }, { name: 'property_code' }, { name: 'value' }],
    rows: [
      ['2026-01-01', 'M1', 'TEMP', 20.5],
      ['2026-01-01', 'M2', 'TEMP', 21.5],
      ['2026-01-01', 'M3', 'PRESSURE', 100],
      ['2026-01-01', 'M1', 'UNKNOWN', 1],
    ],
  })
  assert.deepEqual(result.labels.models, [['M1', '一号设备'], ['M2', '二号设备'], ['M3', '三号设备']])
  assert.deepEqual(result.labels.properties, [
    ['M1', 'TEMP', '温度'], ['M2', 'TEMP', '温度'], ['M3', 'PRESSURE', '压力'],
  ])
  assert.deepEqual(result.labels.globalProperties, [['TEMP', '温度'], ['PRESSURE', '压力']])
  assert.equal(JSON.stringify(result).includes('secret-123'), false)
})

test('dictionary translation columns can be customized and survive resync', async () => {
  await addConnection('conn-custom')
  const synced = await service.syncThingModels({
    sourceId: savedSource.id,
    connectionId: 'conn-custom',
    columns: { model: 'model_key, MODEL_KEY', property: ['param_key'] },
  })
  assert.deepEqual(synced.columns, { model: ['model_key'], property: ['param_key'] })
  const state = await store.snapshot()
  const dictionary = state.dictionaries.find((item) => item.connectionId === 'conn-custom')
  assert.deepEqual(dictionary.columns, { model: ['model_key'], property: ['param_key'] })

  const result = service.dictionaryLabelsForResult(state, 'conn-custom', {
    columns: [{ name: 'ts' }, { name: 'MODEL_KEY' }, { name: 'param_key' }, { name: 'value' }],
    rows: [
      ['2026-01-01', 'M1', 'TEMP', 20.5],
      ['2026-01-01', 'M2', 'TEMP', 21.5],
      ['2026-01-01', 'M1', 'UNKNOWN', 1],
    ],
  })
  assert.deepEqual(result.labels.columns, { model: [1], property: [2] })
  assert.deepEqual(result.labels.models, [['M1', '一号设备'], ['M2', '二号设备']])
  assert.deepEqual(result.labels.properties, [['M1', 'TEMP', '温度'], ['M2', 'TEMP', '温度']])
  // The historical column names are no longer translated once custom names replace them.
  const defaultNamed = service.dictionaryLabelsForResult(state, 'conn-custom', {
    columns: [{ name: 'thing_model_code' }, { name: 'property_code' }],
    rows: [['M1', 'TEMP']],
  })
  assert.equal(defaultNamed.labels, undefined)

  const resynced = await service.syncThingModels({ sourceId: savedSource.id, connectionId: 'conn-custom' })
  assert.deepEqual(resynced.columns, { model: ['model_key'], property: ['param_key'] })
  assert.deepEqual((await service.state()).dictionaries
    .find((item) => item.connectionId === 'conn-custom').columns,
  { model: ['model_key'], property: ['param_key'] })

  const savedColumns = await service.saveDictionaryColumns({
    connectionId: 'conn-custom',
    columns: { model: ['device_model'], property: [] },
  })
  assert.deepEqual(savedColumns.columns, { model: ['device_model'], property: [] })
  const onlyModel = service.dictionaryLabelsForResult(await store.snapshot(), 'conn-custom', {
    columns: [{ name: 'device_model' }, { name: 'property_code' }],
    rows: [['M1', 'TEMP']],
  })
  assert.deepEqual(onlyModel.labels.columns, { model: [0], property: [] })
  assert.deepEqual(onlyModel.labels.models, [['M1', '一号设备']])
  assert.deepEqual(onlyModel.labels.properties, [])

  await assert.rejects(
    () => service.saveDictionaryColumns({ connectionId: 'conn-custom', columns: { model: 42 } }),
    (error) => error.code === 'thing-source-invalid',
  )
  await assert.rejects(
    () => service.saveDictionaryColumns({ connectionId: 'missing', columns: { model: ['m'] } }),
    (error) => error.code === 'not-found',
  )
  await service.deleteDictionary({ connectionId: 'conn-custom' })
})

test('legacy dictionaries without column settings keep translating default columns', async () => {
  await store.mutate((draft) => {
    draft.dictionaries.push({
      connectionId: 'conn-legacy',
      sourceId: savedSource.id,
      sourceName: '工厂物模型',
      models: [{ code: 'M1', name: '一号设备' }],
      properties: [{ modelCode: 'M1', propertyCode: 'TEMP', name: '温度' }],
      syncedAt: '2026-01-01T00:00:00.000Z',
    })
  })
  try {
    const result = service.dictionaryLabelsForResult(await store.snapshot(), 'conn-legacy', {
      columns: [{ name: 'thing_model_code' }, { name: 'property_code' }],
      rows: [['M1', 'TEMP']],
    })
    assert.deepEqual(result.labels.columns, { model: [0], property: [1] })
    assert.deepEqual(result.labels.models, [['M1', '一号设备']])
    assert.deepEqual(result.labels.properties, [['M1', 'TEMP', '温度']])
  } finally {
    await store.mutate((draft) => {
      draft.dictionaries = draft.dictionaries.filter((item) => item.connectionId !== 'conn-legacy')
    })
  }
})

test('manual dictionary entries merge with synced entries, override and survive resync', async () => {
  await addConnection('conn-manual')
  await service.saveDictionaryManualEntry({
    connectionId: 'conn-manual',
    kind: 'model',
    entry: { code: 'M4', name: '四号设备' },
  })
  let state = await service.state()
  let dictionary = state.dictionaries.find((item) => item.connectionId === 'conn-manual')
  assert.equal(dictionary.sourceId, '')
  assert.deepEqual(dictionary.manual, { models: [{ code: 'M4', name: '四号设备' }], properties: [] })
  assert.deepEqual(dictionary.columns, { model: ['thing_model_code'], property: ['property_code'] })

  await service.syncThingModels({ sourceId: savedSource.id, connectionId: 'conn-manual' })
  await service.saveDictionaryManualEntry({
    connectionId: 'conn-manual', kind: 'model', entry: { code: 'M1', name: '一号设备（手动）' },
  })
  await service.saveDictionaryManualEntry({
    connectionId: 'conn-manual', kind: 'property',
    entry: { modelCode: 'M4', propertyCode: 'FLOW', name: '流量', unit: 'm3/h' },
  })
  await service.saveDictionaryManualEntry({
    connectionId: 'conn-manual', kind: 'property',
    entry: { modelCode: 'M1', propertyCode: 'TEMP', name: '温度（手动）' },
  })
  state = await service.state()
  dictionary = state.dictionaries.find((item) => item.connectionId === 'conn-manual')
  assert.deepEqual(dictionary.models.map((model) => model.code), ['M1', 'M2', 'M3'])
  assert.equal(dictionary.manual.models.length, 2)
  assert.equal(dictionary.manual.properties.length, 2)

  const result = service.dictionaryLabelsForResult(state, 'conn-manual', {
    columns: [{ name: 'thing_model_code' }, { name: 'property_code' }],
    rows: [
      ['M1', 'TEMP'],
      ['M2', 'TEMP'],
      ['M4', 'FLOW'],
    ],
  })
  assert.deepEqual(result.labels.models, [
    ['M1', '一号设备（手动）'], ['M2', '二号设备'], ['M4', '四号设备'],
  ])
  assert.deepEqual(result.labels.properties, [
    ['M1', 'TEMP', '温度（手动）'], ['M2', 'TEMP', '温度'], ['M4', 'FLOW', '流量'],
  ])
  const propertyOnly = service.dictionaryLabelsForResult(state, 'conn-manual', {
    columns: [{ name: 'property_code' }],
    rows: [['TEMP'], ['FLOW']],
  })
  assert.deepEqual(propertyOnly.labels.globalProperties, [['FLOW', '流量']])

  await service.syncThingModels({ sourceId: savedSource.id, connectionId: 'conn-manual' })
  const afterSync = service.dictionaryLabelsForResult(await store.snapshot(), 'conn-manual', {
    columns: [{ name: 'thing_model_code' }, { name: 'property_code' }],
    rows: [['M1', 'TEMP'], ['M4', 'FLOW']],
  })
  assert.deepEqual(afterSync.labels.models, [['M1', '一号设备（手动）'], ['M4', '四号设备']])
  assert.deepEqual(afterSync.labels.properties, [['M1', 'TEMP', '温度（手动）'], ['M4', 'FLOW', '流量']])

  await assert.rejects(
    () => service.saveDictionaryManualEntry({
      connectionId: 'conn-manual', kind: 'property',
      entry: { modelCode: 'NOPE', propertyCode: 'X', name: '不存在' },
    }),
    (error) => error.code === 'thing-source-invalid',
  )
  await assert.rejects(
    () => service.saveDictionaryManualEntry({
      connectionId: 'conn-manual', kind: 'model', entry: { code: 'M9', name: '' },
    }),
    (error) => error.code === 'thing-source-invalid',
  )

  await service.saveDictionaryManualEntry({
    connectionId: 'conn-manual', kind: 'model', original: { code: 'M4' },
    entry: { code: 'M40', name: '四号设备' },
  })
  dictionary = (await service.state()).dictionaries.find((item) => item.connectionId === 'conn-manual')
  assert.deepEqual(dictionary.manual.properties.find((property) => property.propertyCode === 'FLOW').modelCode, 'M40')
  assert.equal(dictionary.manual.models.some((model) => model.code === 'M4'), false)

  await service.deleteDictionaryManualEntry({
    connectionId: 'conn-manual', kind: 'property', modelCode: 'M1', propertyCode: 'TEMP',
  })
  await service.deleteDictionaryManualEntry({ connectionId: 'conn-manual', kind: 'model', code: 'M1' })
  const restored = service.dictionaryLabelsForResult(await store.snapshot(), 'conn-manual', {
    columns: [{ name: 'thing_model_code' }, { name: 'property_code' }],
    rows: [['M1', 'TEMP']],
  })
  assert.deepEqual(restored.labels.models, [['M1', '一号设备']])
  assert.deepEqual(restored.labels.properties, [['M1', 'TEMP', '温度']])

  await service.deleteDictionary({ connectionId: 'conn-manual' })
})

test('a manual-only dictionary disappears with its last manual entry', async () => {
  await addConnection('conn-manual-only')
  await service.saveDictionaryManualEntry({
    connectionId: 'conn-manual-only', kind: 'model', entry: { code: 'ONLY', name: '仅手动模型' },
  })
  await service.saveDictionaryManualEntry({
    connectionId: 'conn-manual-only', kind: 'property',
    entry: { modelCode: 'ONLY', propertyCode: 'P', name: '手动属性' },
  })
  const deleted = await service.deleteDictionaryManualEntry({
    connectionId: 'conn-manual-only', kind: 'model', code: 'ONLY',
  })
  assert.equal(deleted.dictionaryRemoved, true)
  assert.equal((await service.state()).dictionaries.some((item) => item.connectionId === 'conn-manual-only'), false)
})

test('report and preview RPC results include labels only for the querying connection', async () => {
  const original = service.executeSharedQuery.bind(service)
  service.executeSharedQuery = async () => ({
    columns: [{ name: 'thing_model_code' }, { name: 'property_code' }, { name: 'value' }],
    rows: [['M1', 'TEMP', 12.5]],
    rowCount: 1,
    totalRows: 1,
    truncated: false,
    elapsedMs: 1,
  })
  try {
    const preview = await service.previewQuery({ connectionId: 'conn-test', sql: 'SELECT property_code FROM s_hand LIMIT 10' })
    assert.deepEqual(preview.labels.properties, [['M1', 'TEMP', '温度']])
    const saved = await service.saveReport({
      name: '标签测试', connectionId: 'conn-test', sql: 'SELECT property_code FROM s_hand LIMIT 10',
      chartType: 'table', yFields: [],
    })
    const run = await service.runReport({ id: saved.id })
    assert.deepEqual(run.labels.models, [['M1', '一号设备']])
  } finally {
    service.executeSharedQuery = original
  }
})

test('JSONata source transforms a nested response in an isolated worker', async () => {
  const draft = {
    name: '嵌套物模型', baseUrl: api.url, authType: 'apiKeyHeader',
    authConfig: { headerName: 'X-API-Key', queryName: 'api_key' }, apiKey: 'nested-secret',
    method: 'GET', path: '/v1/nested', query: [], headers: [], body: '', timeoutMs: 5000,
    pagination: {
      mode: 'none', itemsPath: 'data.records', pageParam: 'page', pageSizeParam: 'pageSize',
      pageStart: 1, pageSize: 100, totalPath: '', cursorParam: 'cursor', cursorPath: '', maxPages: 20,
    },
    transform: {
      mode: 'jsonata',
      mapping: {},
      script: '{"thingModels": [ $map(data.records, function($m) { {"thingModelCode": $m.model, "thingModelName": $m.title, "properties": [ $map($m.fields, function($p) { {"propertyCode": $p.key, "propertyName": $p.caption, "unit": $p.u} }) ]} }) ]}',
    },
  }
  const result = await service.testThingSource(draft)
  assert.equal(result.modelCount, 2)
  assert.deepEqual(result.thingModels[1], {
    thingModelCode: 'J2',
    thingModelName: '嵌套设备二',
    properties: [{ propertyCode: 'CURR', propertyName: '电流', unit: 'A', dataType: '', accessMode: '', description: '' }],
  })

  await assert.rejects(
    () => service.testThingSource({ ...draft, transform: { mode: 'jsonata', mapping: {}, script: 'data.records[' } }),
    (error) => error.code === 'thing-source-script' && /JSONata/.test(error.message),
  )
  await assert.rejects(
    () => service.testThingSource({ ...draft, transform: { mode: 'jsonata', mapping: {}, script: '{"thingModels": [{"thingModelCode": "only"}]}' } }),
    (error) => error.code === 'thing-source-invalid' && /thingModelName/.test(error.message),
  )
})

test('cursor pagination works with bearer auth and stops at a null cursor', async () => {
  const draft = {
    name: '游标物模型', baseUrl: api.url, authType: 'bearer',
    authConfig: { headerName: 'X-API-Key', queryName: 'api_key' }, apiKey: 'cursor-secret',
    method: 'GET', path: '/v1/cursor', query: [], headers: [], body: '', timeoutMs: 5000,
    pagination: {
      mode: 'cursor', itemsPath: 'result.records', pageParam: 'page', pageSizeParam: 'pageSize',
      pageStart: 1, pageSize: 100, totalPath: '', cursorParam: 'cursor', cursorPath: 'result.nextCursor', maxPages: 5,
    },
    transform: {
      mode: 'mapping',
      mapping: {
        modelCode: 'model', modelName: 'caption', properties: 'fields',
        propertyCode: 'key', propertyName: 'caption', unit: 'u', dataType: '', description: '',
      },
      script: '',
    },
  }
  const result = await service.testThingSource(draft)
  assert.equal(result.pageCount, 2)
  assert.deepEqual(result.thingModels.map((model) => model.thingModelCode), ['C1', 'C2'])
  assert.equal(result.thingModels[0].properties[0].propertyName, '运行状态')
})

test('the sample thing-model API uses size=2, nextAfter and hasMore, and accepts zero-property models', async () => {
  requests.length = 0
  const draft = {
    name: '示例接口',
    baseUrl: api.url,
    authType: 'apiKeyHeader',
    authConfig: { headerName: 'X-Api-Key', queryName: 'api_key' },
    apiKey: 'sample-key',
    method: 'GET',
    path: '/openApi/thingModel/sync',
    query: [],
    headers: [],
    body: '',
    timeoutMs: 5000,
    pagination: {
      mode: 'cursor', itemsPath: 'data.records', pageParam: 'page', pageSizeParam: 'size',
      pageStart: 1, pageSize: 2, totalPath: '', cursorParam: 'after', cursorPath: 'data.nextAfter',
      hasMorePath: 'data.hasMore', maxPages: 5,
    },
    transform: {
      mode: 'mapping',
      mapping: {
        modelCode: 'thingModelCode', modelName: 'thingModelName', properties: 'properties',
        propertyCode: 'propertyCode', propertyName: 'propertyName', unit: 'unit',
        dataType: '', accessMode: 'accessMode', description: 'description',
      },
      script: '',
    },
  }
  const result = await service.testThingSource(draft)
  assert.equal(result.pageCount, 2)
  assert.deepEqual(result.thingModels.map((model) => model.thingModelCode), ['TEST', 'EMPTY', 'LAST'])
  assert.deepEqual(result.thingModels[0], {
    thingModelCode: 'TEST',
    thingModelName: '测试物模型',
    properties: [{ propertyCode: 'TEMP', propertyName: '温度', unit: '°C', dataType: '', accessMode: '读写', description: '可选' }],
  })
  assert.deepEqual(result.thingModels[1].properties, [])

  const calls = requests.filter((request) => request.path === '/openApi/thingModel/sync')
  assert.equal(calls.length, 2)
  assert.equal(calls[0].query.size, '2')
  assert.equal(calls[0].query.after, undefined)
  assert.equal(calls[0].headers['x-api-key'], 'sample-key')
  assert.equal(calls[1].query.size, '2')
  assert.equal(calls[1].query.after, 'next-token')
})

test('generic source fallbacks stay generic while accessMode remains an optional mapping', () => {
  const genericDraft = {
    name: '通用来源', baseUrl: 'http://127.0.0.1:9085', authType: 'apiKeyHeader',
    pagination: { mode: 'cursor', itemsPath: 'data.items', cursorPath: 'data.nextCursor' },
    transform: {
      mode: 'mapping',
      mapping: {
        modelCode: 'code', modelName: 'name', properties: 'properties',
        propertyCode: 'code', propertyName: 'name', unit: 'unit',
        dataType: '', accessMode: 'accessMode', description: 'description',
      },
    },
  }
  const defaults = normalizeThingSourceDraft(genericDraft, null, { requireName: true })
  assert.equal(defaults.authConfig.headerName, 'X-API-Key')
  assert.equal(defaults.pagination.cursorParam, 'cursor')
  assert.equal(defaults.pagination.pageSizeParam, 'pageSize')
  assert.equal(defaults.pagination.pageSize, 100)
  assert.equal(defaults.transform.mapping.accessMode, 'accessMode')
  assert.doesNotThrow(() => normalizeThingSourceDraft({
    ...genericDraft, pagination: { ...genericDraft.pagination, pageSize: 1000 },
  }, null, { requireName: true }))
  assert.throws(() => normalizeThingSourceDraft({
    ...genericDraft, pagination: { ...genericDraft.pagination, pageSize: 1001 },
  }, null, { requireName: true }), /1 到 1000/)
})

test('the response envelope rejects HTTP 200 business failures and surfaces code, msg and HTTP 401 details', async () => {
  requests.length = 0
  const draft = {
    name: '文档错误示例', baseUrl: api.url, authType: 'apiKeyHeader',
    authConfig: { headerName: 'X-Api-Key', queryName: 'api_key' }, apiKey: 'sample-key',
    method: 'GET', path: '/openApi/thingModel/sync', query: [], headers: [], body: '', timeoutMs: 5000,
    pagination: {
      mode: 'cursor', itemsPath: 'data.records', pageParam: 'page', pageSizeParam: 'size',
      pageStart: 1, pageSize: 2, totalPath: '', cursorParam: 'after', cursorPath: 'data.nextAfter',
      hasMorePath: 'data.hasMore', maxPages: 5,
    },
    transform: {
      mode: 'mapping',
      mapping: {
        modelCode: 'thingModelCode', modelName: 'thingModelName', properties: 'properties',
        propertyCode: 'propertyCode', propertyName: 'propertyName', unit: 'unit',
        dataType: '', accessMode: 'accessMode', description: 'description',
      },
      script: '',
    },
  }
  await assert.rejects(
    () => service.testThingSource({ ...draft, path: '/openApi/thingModel/business-error' }),
    (error) => error.code === 'thing-source-business'
      && /业务失败/.test(error.message) && /code=10001/.test(error.message) && /游标不合法/.test(error.message),
  )
  await assert.rejects(
    () => service.testThingSource({ ...draft, apiKey: 'wrong-key' }),
    (error) => error.code === 'thing-source-http'
      && /HTTP 401/.test(error.message) && /code=38004/.test(error.message) && /开放接口密钥无效/.test(error.message),
  )
  assert.equal(requests.filter((request) => request.path === '/openApi/thingModel/business-error').length, 1)
})

test('pagination fails instead of silently truncating when maxPages is reached', async () => {
  const draft = {
    ...mappingSource,
    pagination: { ...mappingSource.pagination, maxPages: 1 },
  }
  await assert.rejects(
    () => service.testThingSource(draft),
    (error) => error.code === 'thing-source-invalid' && /最多请求页数/.test(error.message),
  )
})

test('the host rejects invalid paths, clear+key conflicts, and upstream HTTP failures', async () => {
  await assert.rejects(
    () => service.saveThingSource({ ...mappingSource, id: savedSource.id, apiKey: 'secret-123', clearApiKey: true }),
    (error) => error.code === 'thing-source-invalid',
  )
  await assert.rejects(
    () => service.testThingSource({ ...mappingSource, apiKey: 'secret-123', pagination: { ...mappingSource.pagination, itemsPath: 'data.missing' } }),
    (error) => error.code === 'thing-source-invalid' && /没有命中数组/.test(error.message),
  )
  await assert.rejects(
    () => service.testThingSource({ ...mappingSource, apiKey: 'secret-123', path: '/v1/failure' }),
    (error) => error.code === 'thing-source-http' && /503/.test(error.message),
  )
  await assert.rejects(
    () => service.testThingSource({ ...mappingSource, apiKey: 'wrong', path: '/v1/thing-models' }),
    (error) => error.code === 'thing-source-http' && /401/.test(error.message),
  )
})

test('duplicating a thing-model source carries its saved key without exposing it', async () => {
  const copyDraft = {
    ...mappingSource,
    name: '工厂物模型（副本）',
    apiKey: '',
    copyApiKeyFrom: savedSource.id,
  }
  const tested = await service.testThingSource(copyDraft)
  assert.equal(tested.modelCount, 3)
  const copied = await service.saveThingSource(copyDraft)
  assert.notEqual(copied.id, savedSource.id)
  assert.equal(copied.hasApiKey, true)
  assert.equal(copied.apiKey, undefined)
  assert.equal(credentials.records.size, 2)
  assert.equal(JSON.stringify(await service.state()).includes('secret-123'), false)
  assert.equal((await service.testThingSource({ id: copied.id })).propertyCount, 4)

  await service.deleteThingSource({ id: copied.id })
  assert.equal((await service.state()).thingSources.length, 1)
  assert.equal(credentials.records.size, 1)
})

test('a saved source keeps its credential when edited with a blank key, and deletion marks the dictionary source missing', async () => {
  const updated = await service.saveThingSource({ id: savedSource.id, name: '工厂物模型（更新）', apiKey: '' })
  assert.equal(updated.hasApiKey, true)
  assert.equal(updated.name, '工厂物模型（更新）')
  const tested = await service.testThingSource({ id: savedSource.id })
  assert.equal(tested.modelCount, 3)

  await service.deleteThingSource({ id: savedSource.id })
  const state = await service.state()
  assert.equal(state.thingSources.length, 0)
  assert.equal(state.dictionaries[0].sourceMissing, true)
  assert.equal(state.dictionaries[0].properties.length, 4)

  const cleared = await service.deleteDictionary({ connectionId: 'conn-test' })
  assert.equal(cleared.deleted, true)
  assert.equal((await service.state()).dictionaries.length, 0)
})

test('cleanup', async () => {
  await new Promise((resolve) => api.server.close(resolve))
  await rm(tmp, { recursive: true, force: true })
})
