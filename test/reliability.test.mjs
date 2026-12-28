import test from 'node:test'
import assert from 'node:assert/strict'
import http from 'node:http'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { StudioStore } from '../lib/store.js'
import { StudioService } from '../lib/studio.js'
import { CREDENTIAL_SCOPE, PENDING_SCOPE } from '../lib/connections.js'
import { QueryCoordinator } from '../lib/query-coordinator.js'
import { applyRowLimit } from '../lib/sql.js'
import { validateReadOnlySql } from '../lib/adapters.js'
import {
  THING_SOURCE_CREDENTIAL_SCOPE,
  THING_SOURCE_PENDING_SCOPE,
} from '../lib/thing-models.js'

class MemoryCredentials {
  constructor() {
    this.records = new Map()
    this.failModify = null
    this.failDelete = null
  }

  async readRecord(key) { return this.records.get(key) }

  async modifyRecord(key, mutate) {
    if (this.failModify && this.failModify(key)) throw new Error('credential store unavailable')
    const next = await mutate(this.records.get(key))
    if (next === undefined) return this.records.get(key)
    this.records.set(key, next)
    return next
  }

  async deleteRecord(key) {
    if (this.failDelete && this.failDelete(key)) throw new Error('credential store unavailable')
    this.records.delete(key)
  }

  async listRecords() {
    return [...this.records].map(([key, record]) => ({ key, kind: record.kind }))
  }
}

const activeKey = (id) => `${CREDENTIAL_SCOPE}/${id}`
const pendingKey = (id) => `${PENDING_SCOPE}/${id}`
const tick = () => new Promise((resolve) => setImmediate(resolve))

async function makeService(credentials, file) {
  return new StudioService({ store: new StudioStore({ file }), credentials })
}

test('a failed credential stage never commits the connection', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'database-studio-conn-stage-'))
  try {
    const credentials = new MemoryCredentials()
    credentials.failModify = (key) => key.startsWith(`${PENDING_SCOPE}/`)
    const service = await makeService(credentials, path.join(dir, 'store.sqlite'))
    await assert.rejects(
      () => service.saveConnection({
        name: 'stage fails', kind: 'influxdb3', url: 'http://127.0.0.1:8181',
        database: 'metrics', token: 'secret',
      }),
      (error) => error.code === 'credentials-failed',
    )
    assert.equal((await service.store.snapshot()).connections.length, 0)
    assert.equal(credentials.records.size, 0)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('a staged credential is effective while promotion is retried by reconciliation', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'database-studio-conn-retry-'))
  try {
    const credentials = new MemoryCredentials()
    const service = await makeService(credentials, path.join(dir, 'store.sqlite'))
    const saved = await service.saveConnection({
      name: 'metrics', kind: 'influxdb3', url: 'http://127.0.0.1:8181',
      database: 'metrics', token: 'old-token',
    })
    assert.equal(saved.hasSecret, true)
    assert.equal(credentials.records.has(pendingKey(saved.id)), false)

    credentials.failModify = (key) => key === activeKey(saved.id)
    const updated = await service.saveConnection({
      id: saved.id, name: 'metrics renamed', kind: 'influxdb3',
      url: 'http://127.0.0.1:8181', database: 'metrics', token: 'new-token',
    })
    assert.equal(updated.hasSecret, true)
    assert.equal((await service.readSecret(saved.id)).token, 'new-token')
    assert.equal(credentials.records.has(pendingKey(saved.id)), true)

    // State still loads, reports hasSecret through the staged intent, and keeps
    // the failed promotion eligible for a retry.
    const duringOutage = await service.state()
    assert.equal(duringOutage.connections[0].hasSecret, true)
    credentials.failModify = null
    await service.state()
    assert.equal(credentials.records.has(pendingKey(saved.id)), false)
    assert.equal(credentials.records.get(activeKey(saved.id)).payload.token, 'new-token')
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('deleting a connection records pending secret cleanup and reconciliation finishes it', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'database-studio-conn-delete-'))
  try {
    const credentials = new MemoryCredentials()
    const service = await makeService(credentials, path.join(dir, 'store.sqlite'))
    const saved = await service.saveConnection({
      name: 'metrics', kind: 'influxdb3', url: 'http://127.0.0.1:8181',
      database: 'metrics', token: 'token',
    })
    credentials.failDelete = (key) => key === activeKey(saved.id) || key === pendingKey(saved.id)
    const removed = await service.deleteConnection({ id: saved.id })
    assert.equal(removed.deleted, true)
    assert.equal(removed.secretCleanupPending, true)
    assert.equal((await service.store.snapshot()).connections.length, 0)

    await service.state()
    assert.equal(credentials.records.has(pendingKey(saved.id)), true)
    credentials.failDelete = null
    await service.state()
    assert.equal(credentials.records.has(pendingKey(saved.id)), false)
    assert.equal(credentials.records.has(activeKey(saved.id)), false)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('editing a connection after a failed promotion preserves the staged secret', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'database-studio-conn-edit-pending-'))
  try {
    const credentials = new MemoryCredentials()
    const service = await makeService(credentials, path.join(dir, 'store.sqlite'))
    const saved = await service.saveConnection({
      name: 'metrics', kind: 'influxdb3', url: 'http://127.0.0.1:8181',
      database: 'metrics', token: 'old-token',
    })
    credentials.failModify = (key) => key === activeKey(saved.id)
    await service.saveConnection({
      id: saved.id, name: 'metrics', kind: 'influxdb3',
      url: 'http://127.0.0.1:8181', database: 'metrics', token: 'new-token',
    })
    assert.equal(credentials.records.has(pendingKey(saved.id)), true)

    credentials.failModify = null
    const renamed = await service.saveConnection({
      id: saved.id, name: 'metrics renamed', kind: 'influxdb3',
      url: 'http://127.0.0.1:8181', database: 'metrics',
    })
    assert.equal(renamed.hasSecret, true)
    assert.equal((await service.readSecret(saved.id)).token, 'new-token')
    assert.equal(credentials.records.has(pendingKey(saved.id)), false)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('reconciliation removes orphan credentials but never credentials of live connections', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'database-studio-conn-orphan-'))
  try {
    const credentials = new MemoryCredentials()
    const file = path.join(dir, 'store.sqlite')
    const first = await makeService(credentials, file)
    const saved = await first.saveConnection({
      name: 'metrics', kind: 'influxdb3', url: 'http://127.0.0.1:8181',
      database: 'metrics', token: 'token',
    })
    credentials.records.set(`${CREDENTIAL_SCOPE}/ghost`, { kind: 'grant', payload: { token: 'orphan' } })
    const second = await makeService(credentials, file)
    const state = await second.state()
    assert.equal(state.connections.length, 1)
    assert.equal(credentials.records.has(`${CREDENTIAL_SCOPE}/ghost`), false)
    assert.equal(credentials.records.has(activeKey(saved.id)), true)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('a failed legacy JSON migration can be retried after the source is repaired', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'database-studio-store-retry-'))
  try {
    const file = path.join(dir, 'store.sqlite')
    const legacyFile = path.join(dir, 'store.json')
    const store = new StudioStore({ file, legacyFile })
    await writeFile(legacyFile, '{', 'utf8')
    await assert.rejects(() => store.snapshot(), /不是有效的 JSON/)
    await writeFile(legacyFile, JSON.stringify({ version: 1, connections: [], reports: [], dashboards: [] }), 'utf8')
    assert.equal((await store.snapshot()).connections.length, 0)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('query coordinator deduplicates in-flight work and reference-counts cancellation', async () => {
  let calls = 0
  let release
  const coordinator = new QueryCoordinator({
    limit: 2,
    execute: async (_connection, _secret, _sql, options) => {
      calls += 1
      return new Promise((resolve, reject) => {
        release = resolve
        options.signal.addEventListener('abort', () => {
          const error = new Error('aborted')
          error.name = 'AbortError'
          reject(error)
        }, { once: true })
      })
    },
  })
  const base = { connection: {}, secret: {}, sql: 'SELECT 1', maxRows: 10, timeoutMs: 1000 }
  const a = new AbortController()
  const b = new AbortController()
  const first = coordinator.run({ ...base, key: 'same', signal: a.signal })
  const second = coordinator.run({ ...base, key: 'same', signal: b.signal })
  await tick()
  assert.equal(calls, 1)

  a.abort()
  await assert.rejects(first, (error) => error.code === 'query-cancelled')
  assert.equal(coordinator.entries.size, 1)
  release({ columns: [], rows: [] })
  assert.deepEqual(await second, { columns: [], rows: [] })
  await tick()
  assert.equal(coordinator.entries.size, 0)
  assert.equal(coordinator.active, 0)
})

test('query coordinator aborts the shared database request when every subscriber leaves', async () => {
  let observedSignal
  let calls = 0
  const coordinator = new QueryCoordinator({
    limit: 1,
    execute: async (_connection, _secret, _sql, options) => {
      calls += 1
      observedSignal = options.signal
      return new Promise((resolve, reject) => {
        options.signal.addEventListener('abort', () => {
          const error = new Error('aborted')
          error.name = 'AbortError'
          reject(error)
        }, { once: true })
      })
    },
  })
  const base = { key: 'shared', connection: {}, secret: {}, sql: 'SELECT 1', maxRows: 10, timeoutMs: 1000 }
  const a = new AbortController()
  const b = new AbortController()
  const settled = Promise.allSettled([
    coordinator.run({ ...base, signal: a.signal }),
    coordinator.run({ ...base, signal: b.signal }),
  ])
  await tick()
  assert.equal(calls, 1)
  assert.equal(observedSignal.aborted, false)
  a.abort()
  b.abort()
  const results = await settled
  assert.deepEqual(results.map((item) => item.status), ['rejected', 'rejected'])
  assert.equal(observedSignal.aborted, true)
  await tick()
  assert.equal(coordinator.entries.size, 0)
  assert.equal(coordinator.active, 0)
})

test('query coordinator lets a retried key start fresh after the prior subscribers all abort', async () => {
  let calls = 0
  const coordinator = new QueryCoordinator({
    limit: 1,
    execute: async (_connection, _secret, _sql, options) => {
      calls += 1
      if (calls === 1) {
        return new Promise((resolve, reject) => {
          options.signal.addEventListener('abort', () => {
            const error = new Error('aborted')
            error.name = 'AbortError'
            reject(error)
          }, { once: true })
        })
      }
      return { ok: true }
    },
  })
  const base = { key: 'retry', connection: {}, secret: {}, sql: 'SELECT 1', maxRows: 10, timeoutMs: 1000 }
  const first = new AbortController()
  const aborted = coordinator.run({ ...base, signal: first.signal })
  await tick()
  const firstSettled = Promise.allSettled([aborted])
  first.abort()
  await firstSettled
  assert.equal(coordinator.entries.size, 0)
  assert.deepEqual(await coordinator.run({ ...base, signal: new AbortController().signal }), { ok: true })
  assert.equal(calls, 2)
})

test('query coordinator enforces the concurrency limit across distinct keys', async () => {
  let calls = 0
  const pending = []
  const coordinator = new QueryCoordinator({
    limit: 2,
    execute: async () => {
      calls += 1
      return new Promise((resolve) => pending.push(resolve))
    },
  })
  const base = { connection: {}, secret: {}, sql: 'SELECT 1', maxRows: 10, timeoutMs: 1000 }
  const requests = ['one', 'two', 'three'].map((key) => (
    coordinator.run({ ...base, key, signal: new AbortController().signal })
  ))
  await tick()
  assert.equal(calls, 2)
  assert.equal(coordinator.active, 2)
  pending.shift()({ key: 'first' })
  await tick()
  assert.equal(calls, 3)
  assert.equal(coordinator.active, 2)
  pending.forEach((resolve) => resolve({}))
  await Promise.all(requests)
  await tick()
  assert.equal(coordinator.entries.size, 0)
  assert.equal(coordinator.active, 0)
})

test('a service preview abort reaches the outbound database request', async () => {
  let arrivedResolve
  let closedResolve
  const arrived = new Promise((resolve) => { arrivedResolve = resolve })
  const closed = new Promise((resolve) => { closedResolve = resolve })
  const server = http.createServer((req) => {
    arrivedResolve()
    req.on('close', () => closedResolve())
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  const dir = await mkdtemp(path.join(tmpdir(), 'database-studio-query-abort-'))
  try {
    const credentials = new MemoryCredentials()
    const service = await makeService(credentials, path.join(dir, 'store.sqlite'))
    const url = `http://127.0.0.1:${server.address().port}`
    const connection = await service.saveConnection({
      name: 'slow', kind: 'tdengine', url, database: 'demo',
      superTable: 'meters', username: 'root', password: 'secret',
    })
    const controller = new AbortController()
    const pending = service.previewQuery(
      { connectionId: connection.id, sql: 'SELECT * FROM meters WHERE ts >= NOW() - 24h' },
      { signal: controller.signal, maxRows: 10 },
    )
    await arrived
    controller.abort()
    await assert.rejects(pending, (error) => error.code === 'query-cancelled')
    await closed
  } finally {
    server.closeAllConnections?.()
    await new Promise((resolve) => server.close(resolve))
    await rm(dir, { recursive: true, force: true })
  }
})

test('SQL precheck accepts ordinary column names while still rejecting writes', () => {
  const connection = { kind: 'tdengine', database: 'demo', superTable: 'meters' }
  assert.match(
    validateReadOnlySql('SELECT ts, comment, set, refresh FROM meters LIMIT 10', connection),
    /SELECT/,
  )
  assert.throws(
    () => validateReadOnlySql('WITH x AS (SELECT ts FROM meters) DELETE FROM meters', connection),
    /只读|DELETE/,
  )
  assert.throws(
    () => validateReadOnlySql('WITH x AS (DELETE FROM meters RETURNING *) SELECT * FROM x', connection),
    /WITH/,
  )
  assert.throws(
    () => validateReadOnlySql('SELECT * INTO copied FROM meters', connection),
    /INTO/,
  )
  assert.match(
    validateReadOnlySql("SELECT 'a;b' AS text FROM meters; -- trailing comment", connection),
    /a;b/,
  )
})

test('row-limit pushdown rewrites only the top-level count and leaves other statements alone', () => {
  assert.equal(applyRowLimit('SELECT * FROM meters', 4), 'SELECT * FROM meters LIMIT 5')
  assert.equal(applyRowLimit('SELECT * FROM meters LIMIT 100', 4), 'SELECT * FROM meters LIMIT 5')
  assert.equal(applyRowLimit('SELECT * FROM meters LIMIT 2', 4), 'SELECT * FROM meters LIMIT 2')
  assert.equal(applyRowLimit('SELECT * FROM meters LIMIT 100 OFFSET 10', 4), 'SELECT * FROM meters LIMIT 5 OFFSET 10')
  assert.equal(applyRowLimit('SELECT * FROM meters LIMIT 10, 100', 4), 'SELECT * FROM meters LIMIT 10, 5')
  assert.equal(
    applyRowLimit('WITH x AS (SELECT * FROM meters LIMIT 100) SELECT * FROM x', 4),
    'WITH x AS (SELECT * FROM meters LIMIT 100) SELECT * FROM x LIMIT 5',
  )
  assert.equal(applyRowLimit('(SELECT * FROM meters)', 4), '(SELECT * FROM meters LIMIT 5)')
  assert.equal(applyRowLimit('SHOW TABLES', 4), 'SHOW TABLES')
  assert.equal(applyRowLimit('SELECT * FROM meters -- note', 4), 'SELECT * FROM meters LIMIT 5 -- note')
})

test('row-limit pushdown is not fooled by limit-named identifiers or parenthesized unions', () => {
  assert.equal(
    applyRowLimit('SELECT limit, v FROM meters WHERE ts >= NOW() - 1h', 4),
    'SELECT limit, v FROM meters WHERE ts >= NOW() - 1h LIMIT 5',
  )
  assert.equal(applyRowLimit('SELECT v AS limit FROM meters', 4), 'SELECT v AS limit FROM meters LIMIT 5')
  assert.equal(
    applyRowLimit('(SELECT * FROM a) UNION ALL (SELECT * FROM b)', 4),
    '(SELECT * FROM a) UNION ALL (SELECT * FROM b) LIMIT 5',
  )
  assert.equal(
    applyRowLimit('((SELECT * FROM meters))', 4),
    '((SELECT * FROM meters LIMIT 5))',
  )
})

test('WITH read-only checks block SELECT INTO and allow write-named columns', () => {
  const connection = { kind: 'tdengine', database: 'demo', superTable: 'meters' }
  assert.throws(
    () => validateReadOnlySql('WITH x AS (SELECT ts FROM meters) SELECT * INTO copied FROM x', connection),
    /INTO/,
  )
  assert.throws(
    () => validateReadOnlySql('WITH a AS (SELECT 1), b AS (INSERT INTO meters VALUES (1)) SELECT * FROM b', connection),
    /WITH/,
  )
  assert.match(
    validateReadOnlySql('WITH x AS (SELECT update FROM meters) SELECT * FROM x', connection),
    /^WITH/,
  )
})

const thingSourceDraft = {
  name: '设备模型',
  baseUrl: 'https://iot.example.test',
  authType: 'apiKeyHeader',
  authConfig: { headerName: 'X-API-Key', queryName: 'api_key' },
  apiKey: 'first-key',
  method: 'GET',
  path: '/v1/models',
  headers: [],
  query: [],
  body: '',
  timeoutMs: 5000,
  pagination: { mode: 'none', itemsPath: 'data.models', pageParam: 'page', pageSizeParam: 'pageSize', pageStart: 1, pageSize: 100, totalPath: '', cursorParam: 'cursor', cursorPath: '', hasMorePath: '', maxPages: 20 },
  transform: {
    mode: 'mapping',
    mapping: { modelCode: 'code', modelName: 'name', properties: 'properties', propertyCode: 'id', propertyName: 'label' },
    script: '',
  },
}

test('thing-source API keys use staged intents and retry promotion during reconciliation', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'database-studio-thing-secret-retry-'))
  try {
    const credentials = new MemoryCredentials()
    const service = await makeService(credentials, path.join(dir, 'store.sqlite'))
    const saved = await service.saveThingSource(thingSourceDraft)
    assert.equal(saved.hasApiKey, true)
    const activeKey = `${THING_SOURCE_CREDENTIAL_SCOPE}/${saved.id}`
    const pendingKey = `${THING_SOURCE_PENDING_SCOPE}/${saved.id}`
    assert.equal(credentials.records.get(activeKey).payload.apiKey, 'first-key')
    assert.equal(credentials.records.has(pendingKey), false)

    credentials.failModify = (key) => key === activeKey
    const updated = await service.saveThingSource({ ...thingSourceDraft, id: saved.id, apiKey: 'second-key' })
    assert.equal(updated.hasApiKey, true)
    assert.equal(credentials.records.has(pendingKey), true)
    assert.equal(await service.readThingSourceApiKey(saved.id), 'second-key')
    assert.equal((await service.state()).thingSources[0].hasApiKey, true)

    credentials.failModify = null
    await service.state()
    assert.equal(credentials.records.has(pendingKey), false)
    assert.equal(credentials.records.get(activeKey).payload.apiKey, 'second-key')
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('a failed thing-source state commit discards its staged key', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'database-studio-thing-secret-cancel-'))
  try {
    const credentials = new MemoryCredentials()
    const store = new StudioStore({ file: path.join(dir, 'store.sqlite') })
    const service = new StudioService({ store, credentials })
    const originalMutate = store.mutate.bind(store)
    store.mutate = async (change) => {
      await change(structuredClone(await store.snapshot()))
      throw new Error('simulated state write failure')
    }
    await assert.rejects(
      () => service.saveThingSource({ ...thingSourceDraft, name: '不会提交' }),
      /simulated state write failure/,
    )
    store.mutate = originalMutate
    assert.equal((await store.snapshot()).thingSources.length, 0)
    assert.equal([...credentials.records.keys()].some((key) => key.startsWith(`${THING_SOURCE_PENDING_SCOPE}/`)), false)
    assert.equal([...credentials.records.keys()].some((key) => key.startsWith(`${THING_SOURCE_CREDENTIAL_SCOPE}/`)), false)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('deleting a thing source records pending secret cleanup for reconciliation', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'database-studio-thing-secret-delete-'))
  try {
    const credentials = new MemoryCredentials()
    const service = await makeService(credentials, path.join(dir, 'store.sqlite'))
    const saved = await service.saveThingSource(thingSourceDraft)
    const activeKey = `${THING_SOURCE_CREDENTIAL_SCOPE}/${saved.id}`
    const pendingKey = `${THING_SOURCE_PENDING_SCOPE}/${saved.id}`
    credentials.failDelete = (key) => key === activeKey || key === pendingKey
    const removed = await service.deleteThingSource({ id: saved.id })
    assert.equal(removed.deleted, true)
    assert.equal(removed.secretCleanupPending, true)
    assert.equal((await service.store.snapshot()).thingSources.length, 0)
    await service.state()
    assert.equal(credentials.records.has(pendingKey), true)
    credentials.failDelete = null
    await service.state()
    assert.equal(credentials.records.has(activeKey), false)
    assert.equal(credentials.records.has(pendingKey), false)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})
