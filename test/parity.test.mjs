import assert from 'node:assert/strict'
import test from 'node:test'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  CHART_TYPES,
  RPC_CHANNEL,
  RPC_ENDPOINT,
  StudioService,
  StudioStore,
  createRpcHandler,
  createTools,
} from '../index.js'
import {
  RPC_ACTIONS,
  RPC_CHANNEL as SHARED_CHANNEL,
  RPC_ENDPOINT as SHARED_ENDPOINT,
} from '../shared/rpc-actions.js'
import { DASHBOARD_SERIES_PALETTES } from '../shared/dashboard-policy.js'
import { bindConnectionRpc, hasConnectionRpc } from '../src/client/host-adapter.js'
import { callApi, callRpc } from '../src/client/api.js'
import {
  DASHBOARD_PALETTE_IDS,
  ENTRY_ID,
  NS,
  PANEL_ID,
  RPC_CHANNEL as CLIENT_CHANNEL,
  RPC_ENDPOINT as CLIENT_ENDPOINT,
} from '../src/client/constants.js'

// Host modules and the browser bundle import the same shared/ rules. These
// tests exercise the built-from sources on both sides; client-registration.test
// verifies the committed bundle.

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.join(here, '..')

class MemoryCredentials {
  async readRecord() { return undefined }
  async modifyRecord() {}
  async deleteRecord() {}
  async listRecords() { return [] }
}

test('an unbound client transport rejects with a clear message', async () => {
  assert.equal(hasConnectionRpc(), false)
  await assert.rejects(
    () => callRpc({ action: RPC_ACTIONS.STATE, payload: {} }),
    /尚未连接到宿主服务/,
  )
})

test('the client transport uses the shared channel and endpoint contract', async () => {
  const calls = []
  assert.equal(bindConnectionRpc({
    connection: {
      rpc: {
        async call(channel, endpoint, payload, signal) {
          calls.push({ channel, endpoint, payload, signal })
          return { ok: true, value: { greeting: 'ok' } }
        },
      },
    },
  }), true)
  const controller = new AbortController()
  const value = await callApi(RPC_ACTIONS.STATE, { extra: 1 }, { signal: controller.signal })
  assert.deepEqual(value, { greeting: 'ok' })
  assert.equal(calls.length, 1)
  assert.deepEqual(calls[0], {
    channel: SHARED_CHANNEL,
    endpoint: SHARED_ENDPOINT,
    payload: { action: RPC_ACTIONS.STATE, payload: { extra: 1 } },
    signal: controller.signal,
  })
})

test('the client transport maps error envelopes and authentication failures', async () => {
  bindConnectionRpc({
    connection: {
      rpc: {
        async call() {
          return { ok: false, error: { code: 'not-found', message: '连接不存在', details: { status: 404 } } }
        },
      },
    },
  })
  await assert.rejects(
    () => callApi(RPC_ACTIONS.CONNECTIONS_DELETE, { id: 'missing' }),
    (error) => error.code === 'not-found' && error.message === '连接不存在',
  )

  bindConnectionRpc({
    connection: { rpc: { async call() { throw new Error('request failed: HTTP 401') } } },
  })
  await assert.rejects(
    () => callApi(RPC_ACTIONS.STATE, {}),
    /访问凭据已失效/,
  )

  bindConnectionRpc({ connection: {} })
    ? assert.fail('a missing rpc.call must not bind')
    : assert.equal(hasConnectionRpc(), true, 'a previous binding stays usable after a failed rebind')
})

test('host contracts, routes and client constants agree on wire names', () => {
  assert.equal(RPC_CHANNEL, SHARED_CHANNEL)
  assert.equal(RPC_ENDPOINT, SHARED_ENDPOINT)
  assert.equal(CLIENT_CHANNEL, SHARED_CHANNEL)
  assert.equal(CLIENT_ENDPOINT, SHARED_ENDPOINT)
  assert.equal(ENTRY_ID, 'dsh-database-studio')
  assert.equal(NS, 'dsh-database-studio')
  assert.equal(PANEL_ID, 'dsh-database-studio')
  assert.deepEqual([...DASHBOARD_PALETTE_IDS], Object.keys(DASHBOARD_SERIES_PALETTES))
})

test('the agent report tool enum comes from the shared chart definitions', () => {
  const saveReport = createTools({}).find((tool) => tool.name === 'db_save_report')
  assert.deepEqual(saveReport.parameters.properties.chartType.enum, [...CHART_TYPES])
})

test('host and client modules import the root shared/ rules without stale paths', async () => {
  const hostModules = [
    'lib/adapters.js', 'lib/dashboard-layout.js', 'lib/dashboard-model.js',
    'lib/dashboard-template.js', 'lib/report-model.js', 'lib/studio.js',
  ]
  const clientModules = [
    'src/client/constants.js', 'src/client/dashboard.js', 'src/client/dashboard-widget.js',
    'src/client/dashboard-logic.js', 'src/client/dashboard-template-logic.js',
    'src/client/reports.js', 'src/client/thing-models.js',
    'src/client/connections.js', 'src/client/api.js', 'src/client/host-adapter.js',
  ]
  for (const file of [...hostModules, ...clientModules]) {
    const source = await readFile(path.join(root, file), 'utf8')
    assert.equal(source.includes('lib/shared'), false, `${file} must not reference lib/shared`)
  }
  for (const file of hostModules) {
    const source = await readFile(path.join(root, file), 'utf8')
    assert.match(source, /from '\.\.\/shared\//, `${file} should import shared rules`)
  }
  for (const file of clientModules) {
    const source = await readFile(path.join(root, file), 'utf8')
    assert.match(source, /from '\.\.\/\.\.\/shared\//, `${file} should import shared rules`)
  }
})

test('every shared RPC action is routed by StudioService', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'database-studio-parity-rpc-'))
  try {
    const service = new StudioService({
      store: new StudioStore({ file: path.join(dir, 'store.sqlite') }),
      credentials: new MemoryCredentials(),
    })
    const handler = createRpcHandler(service, { diagnostics: service.diagnostics })
    for (const action of Object.values(RPC_ACTIONS)) {
      const response = await handler(RPC_ENDPOINT, { action, payload: {} }, undefined)
      if (action === RPC_ACTIONS.STATE) {
        assert.equal(response.ok, true)
      } else if (!response.ok) {
        assert.notEqual(response.error.code, 'invalid-action', `${action} must be routed`)
      }
    }
    const unknown = await handler(RPC_ENDPOINT, { action: 'not.an.action', payload: {} }, undefined)
    assert.equal(unknown.ok, false)
    assert.equal(unknown.error.code, 'invalid-action')
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})
