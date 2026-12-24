import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { createDiagnostics, describeError, diagnosticsFor, isDebugEnabled } from '../diagnostics.js'
import { RPC_ENDPOINT } from '../contracts.js'
import { apply, createRpcHandler, StudioService, StudioStore } from '../index.js'
import { RPC_ACTIONS } from '../shared/rpc-actions.js'
import { readCredentials, readService, registerAgentTool } from '../host-adapter.js'

class MemoryCredentials {
  async readRecord() { return undefined }
  async modifyRecord() {}
  async deleteRecord() {}
  async listRecords() { return [] }
}

test('describeError and isDebugEnabled sanitize and parse inputs', () => {
  assert.equal(describeError(new Error('boom\nsecond')), 'Error: boom second')
  assert.equal(describeError('plain text'), 'plain text')
  assert.equal(describeError(null), 'unknown error')
  assert.equal(describeError(Object.assign(new Error(), { name: '' })), 'Error')
  const long = describeError(new Error('x'.repeat(400)))
  assert.equal(long.length, 300)
  assert.ok(long.endsWith('...'))

  assert.equal(isDebugEnabled({}), false)
  assert.equal(isDebugEnabled({ DSH_DATABASE_STUDIO_DEBUG: '' }), false)
  assert.equal(isDebugEnabled({ DSH_DATABASE_STUDIO_DEBUG: '0' }), false)
  assert.equal(isDebugEnabled({ DSH_DATABASE_STUDIO_DEBUG: 'false' }), false)
  assert.equal(isDebugEnabled({ DSH_DATABASE_STUDIO_DEBUG: 'OFF' }), false)
  assert.equal(isDebugEnabled({ DSH_DATABASE_STUDIO_DEBUG: '1' }), true)
  assert.equal(isDebugEnabled({ DSH_DATABASE_STUDIO_DEBUG: 'debug' }), true)
})

test('createDiagnostics tracks per-stage counts and logs only in debug mode', () => {
  const logged = []
  const store = createDiagnostics({
    env: () => ({ DSH_DATABASE_STUDIO_DEBUG: '1' }),
    log: line => logged.push(line),
  })
  store.record('stage', new Error('bad\nthing'), 'tool=x')
  store.record('stage', new Error('again'))
  assert.deepEqual(store.snapshot(), {
    debugLogging: true,
    totalErrors: 2,
    errors: [{ stage: 'stage', message: 'Error: again', details: '', count: 2 }],
  })
  assert.deepEqual(logged, [
    '[dsh-database-studio] stage (tool=x): Error: bad thing',
    '[dsh-database-studio] stage: Error: again',
  ])

  const quiet = createDiagnostics({
    env: () => ({}),
    log() { throw new Error('must not log when debug is off') },
  })
  quiet.record('stage', new Error('ignored'))
  assert.equal(quiet.snapshot().debugLogging, false)
  assert.equal(quiet.snapshot().totalErrors, 1)
  quiet.clear()
  assert.deepEqual(quiet.snapshot().errors, [])
  assert.equal(quiet.snapshot().totalErrors, 0)
})

test('missing host services degrade gracefully and are recorded per plugin context', () => {
  const missing = {}
  apply(missing, {})
  const snapshot = diagnosticsFor(missing).snapshot()
  const stages = snapshot.errors.map(entry => entry.stage)
  assert.ok(stages.includes('tools.register'))
  assert.ok(stages.includes('connection.rpc'))
  assert.ok(stages.includes('credentials.service'))
  const toolError = snapshot.errors.find(entry => entry.stage === 'tools.register')
  assert.match(toolError.details, /^tool=db_/)
  assert.equal(toolError.count, 11)

  const failing = { get() { throw new Error('reload in progress') } }
  assert.equal(readService(failing, 'tools'), undefined)
  assert.ok(diagnosticsFor(failing).snapshot().errors.some(
    entry => entry.stage === 'read-service' && /reload in progress/.test(entry.message),
  ))
  assert.equal(readCredentials(failing), undefined)
  assert.equal(registerAgentTool(failing, { name: 'demo' }), false)
  // Each plugin context keeps its own records.
  assert.equal(diagnosticsFor(missing).snapshot().errors.some(entry => entry.stage === 'read-service'), false)
})

test('a connection service without rpc.handle is skipped without throwing', () => {
  const ctx = { connection: {} }
  apply(ctx, {})
  assert.ok(diagnosticsFor(ctx).snapshot().errors.some(
    entry => entry.stage === 'connection.rpc' && entry.details === 'channel=/dsh-database-studio',
  ))
})

test('RPC envelopes map StudioError, unexpected failures and invalid requests', async () => {
  const diagnostics = createDiagnostics()
  const unhandled = createRpcHandler({ rpc: async () => { throw new Error('boom') } }, { diagnostics })
  const failed = await unhandled('rpc', { action: 'state', payload: {} }, undefined)
  assert.equal(failed.ok, false)
  assert.equal(failed.error.code, 'internal-error')
  assert.match(failed.error.message, /boom/)
  assert.ok(diagnostics.snapshot().errors.some(
    entry => entry.stage === 'rpc-handler' && entry.details === 'action=state',
  ))

  const invalid = await unhandled('rpc', ['not', 'an', 'object'], undefined)
  assert.equal(invalid.error.code, 'invalid-input')
  const missing = await unhandled('other', {}, undefined)
  assert.equal(missing.error.code, 'not-found')
})

test('a real StudioError keeps its stable code through the RPC handler', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'database-studio-diagnostics-'))
  try {
    const service = new StudioService({
      store: new StudioStore({ file: path.join(dir, 'store.sqlite') }),
      credentials: new MemoryCredentials(),
    })
    const handler = createRpcHandler(service, { diagnostics: service.diagnostics })
    const listed = await handler('rpc', { action: RPC_ACTIONS.STATE, payload: {} }, undefined)
    assert.equal(listed.ok, true)
    const refused = await handler('rpc', {
      action: RPC_ACTIONS.CONNECTIONS_SAVE,
      payload: { name: '', kind: 'nope' },
    }, undefined)
    assert.equal(refused.ok, false)
    assert.equal(refused.error.code, 'connection-invalid')
    assert.equal(refused.error.details.status, 400)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('debug mode adds a diagnostics snapshot to RPC payloads', async () => {
  const previous = process.env.DSH_DATABASE_STUDIO_DEBUG
  const originalWarn = console.warn
  console.warn = () => {}
  try {
    process.env.DSH_DATABASE_STUDIO_DEBUG = '1'
    const diagnostics = createDiagnostics()
    diagnostics.record('stage', new Error('seen'))
    const handler = createRpcHandler({ rpc: async () => ({ ok: true }) }, { diagnostics })
    const debugEnvelope = await handler(RPC_ENDPOINT, { action: 'state', payload: {} }, undefined)
    assert.equal(debugEnvelope.ok, true)
    assert.equal(debugEnvelope.diagnostics.debugLogging, true)
    assert.ok(debugEnvelope.diagnostics.errors.some(entry => entry.stage === 'stage'))

    delete process.env.DSH_DATABASE_STUDIO_DEBUG
    const quietEnvelope = await handler(RPC_ENDPOINT, { action: 'state', payload: {} }, undefined)
    assert.equal('diagnostics' in quietEnvelope, false)
    assert.deepEqual(Object.keys(quietEnvelope).sort(), ['ok', 'value'])
  } finally {
    console.warn = originalWarn
    if (previous === undefined) delete process.env.DSH_DATABASE_STUDIO_DEBUG
    else process.env.DSH_DATABASE_STUDIO_DEBUG = previous
  }
})

test('best-effort credential reconciliation records swallowed failures', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'database-studio-diagnostics-reconcile-'))
  try {
    const diagnostics = createDiagnostics()
    const credentials = {
      async readRecord() { return undefined },
      async modifyRecord() {},
      async deleteRecord() {},
      async listRecords() { throw new Error('credential list failed') },
    }
    const service = new StudioService({
      store: new StudioStore({ file: path.join(dir, 'store.sqlite') }),
      credentials,
      diagnostics,
    })
    const result = await service.connections.ensureReconciled()
    assert.equal(result.failed, 1)
    assert.ok(diagnostics.snapshot().errors.some(
      entry => entry.stage === 'credential-reconcile' && /credential list failed/.test(entry.message),
    ))
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('a failed credential promotion after commit is recorded and retried', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'database-studio-diagnostics-promote-'))
  try {
    const diagnostics = createDiagnostics()
    const records = new Map()
    const credentials = {
      async readRecord(key) { return records.get(key) },
      async modifyRecord(key, mutate) {
        if (key.startsWith('dsh-database-studio/')) throw new Error('active write failed')
        const next = await mutate(records.get(key))
        if (next !== undefined) records.set(key, next)
        return next
      },
      async deleteRecord(key) { records.delete(key) },
      async listRecords() { return [] },
    }
    const service = new StudioService({
      store: new StudioStore({ file: path.join(dir, 'store.sqlite') }),
      credentials,
      diagnostics,
    })
    const saved = await service.saveConnection({
      name: 'retry', kind: 'influxdb3', url: 'http://127.0.0.1:8181',
      database: 'metrics', token: 'secret',
    })
    assert.equal(saved.hasSecret, true)
    assert.ok(diagnostics.snapshot().errors.some(
      entry => entry.stage === 'credential-apply' && entry.details === `connection=${saved.id}`
        && /active write failed/.test(entry.message),
    ))
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('a missing credential service fails secret writes clearly while state still loads', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'database-studio-diagnostics-nocreds-'))
  try {
    const service = new StudioService({
      store: new StudioStore({ file: path.join(dir, 'store.sqlite') }),
      credentials: undefined,
    })
    const state = await service.state()
    assert.deepEqual(state.connections, [])
    await assert.rejects(
      () => service.saveConnection({
        name: 'no credentials', kind: 'tdengine', url: 'http://127.0.0.1:6041',
        database: 'demo', superTable: 'meters', username: 'root', password: 'secret',
      }),
      (error) => error.code === 'credentials-failed' && /凭据服务不可用/.test(error.message),
    )
    assert.equal((await service.store.snapshot()).connections.length, 0)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})
