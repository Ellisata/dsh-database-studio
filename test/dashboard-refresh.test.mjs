import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { StudioStore } from '../lib/store.js'
import {
  DASHBOARD_REFRESH_INTERVAL_OPTIONS,
  StudioService,
  normalizeDashboardRefreshInterval,
} from '../lib/studio.js'
import {
  dashboardRefreshMode,
  startDashboardPolling,
} from '../src/client/dashboard-logic.js'
import { readEntityRows } from './sqlite-inspect.mjs'

const here = path.dirname(fileURLToPath(import.meta.url))
const source = (await Promise.all(['dashboard.js', 'dashboard-widget.js'].map((file) => (
  fs.readFile(path.join(here, '..', 'src', 'client', file), 'utf8')
)))).join('\n')
const polling = { normalizeDashboardRefreshInterval, startDashboardPolling, dashboardRefreshMode }

class MemoryCredentials {
  async readRecord() { return undefined }
  async modifyRecord() {}
  async deleteRecord() {}
  async listRecords() { return [] }
}

function makeService(file, options = {}) {
  return new StudioService({
    store: new StudioStore({ file, ...options }),
    credentials: new MemoryCredentials(),
  })
}

function fakeTimers() {
  let nextId = 0
  const timers = new Map()
  return {
    timers,
    setTimer(fn, ms) {
      const id = ++nextId
      timers.set(id, { fn, ms })
      return id
    },
    clearTimer(id) { timers.delete(id) },
    takeNext() {
      const entry = timers.entries().next().value
      if (!entry) return null
      timers.delete(entry[0])
      return entry[1]
    },
  }
}

test('dashboard polling accepts only the editor interval choices and defaults to off', async () => {
  assert.deepEqual([...DASHBOARD_REFRESH_INTERVAL_OPTIONS], [0, 5, 10, 30, 60, 300, 900, 1800, 3600])
  for (const seconds of DASHBOARD_REFRESH_INTERVAL_OPTIONS) {
    assert.equal(normalizeDashboardRefreshInterval(seconds), seconds)
  }
  assert.equal(normalizeDashboardRefreshInterval('300'), 300)
  assert.equal(normalizeDashboardRefreshInterval(undefined), 0)
  assert.equal(normalizeDashboardRefreshInterval(null), 0)
  assert.equal(normalizeDashboardRefreshInterval(''), 0)
  assert.equal(normalizeDashboardRefreshInterval(7), 0)
  assert.equal(normalizeDashboardRefreshInterval('not-a-number'), 0)

  const sharedPolicy = await fs.readFile(path.join(here, '..', 'shared', 'dashboard-policy.js'), 'utf8')
  assert.match(sharedPolicy, /DASHBOARD_REFRESH_INTERVAL_OPTIONS = Object\.freeze\(\[0, 5, 10, 30, 60, 300, 900, 1800, 3600\]\)/)
  assert.match(source, /id: 'ts-dash-refresh'/)
  assert.match(source, /refreshIntervalSec: normalizeDashboardRefreshInterval\(draft\.refreshIntervalSec\)/)
  assert.match(source, /refreshIntervalMs: editing \? 0 : currentRefreshInterval \* 1000/)
  assert.match(source, /if \(!refreshIntervalMs \|\| refreshIntervalMs <= 0 \|\| loading \|\| refreshing\) return undefined/)
  assert.match(source, /return startDashboardPolling\(\{/)
})

test('dashboard polling keeps the previous result and only shows placeholders when data is unavailable', () => {
  assert.equal(polling.dashboardRefreshMode(false, true), 'refresh')
  assert.equal(polling.dashboardRefreshMode(true, true), 'loading')
  assert.equal(polling.dashboardRefreshMode(false, false), 'loading')
  assert.equal((source.match(/setResult\(null\)/g) || []).length, 1, 'only a changed query source may clear the previous chart')
  assert.match(source, /setRefreshing\(true\)/)
  assert.match(source, /'aria-busy': refreshing \? 'true' : undefined/)
  assert.match(source, /className: 'tsWidgetRefreshError'/)
  assert.match(source, /T\(t, 'chart\.refreshFailed', \{ message: error \}\)/)
})

test('dashboard refresh interval is persisted, preserved, and disabled with zero', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'database-studio-dashboard-refresh-'))
  const file = path.join(dir, 'store.sqlite')
  try {
    const service = makeService(file)
    const defaulted = await service.saveDashboard({ name: '默认关闭', widgets: [] })
    assert.equal(defaulted.refreshIntervalSec, 0)

    const enabled = await service.saveDashboard({ name: '每 30 秒', refreshIntervalSec: 30, widgets: [] })
    assert.equal(enabled.refreshIntervalSec, 30)
    let state = await service.state()
    assert.equal(state.dashboards.find((item) => item.id === enabled.id).refreshIntervalSec, 30)

    const kept = await service.saveDashboard({ id: enabled.id, name: '保留间隔', widgets: [] })
    assert.equal(kept.refreshIntervalSec, 30)
    const stillEnabled = await service.state()
    assert.equal(stillEnabled.dashboards.find((item) => item.id === enabled.id).refreshIntervalSec, 30)

    const disabled = await service.saveDashboard({ id: enabled.id, name: '关闭轮询', refreshIntervalSec: 0, widgets: [] })
    assert.equal(disabled.refreshIntervalSec, 0)
    state = await service.state()
    assert.equal(state.dashboards.find((item) => item.id === enabled.id).refreshIntervalSec, 0)

    const invalid = await service.saveDashboard({ name: '非法间隔', refreshIntervalSec: 7, widgets: [] })
    assert.equal(invalid.refreshIntervalSec, 0)

    const stored = { dashboards: readEntityRows(file, 'dashboards') }
    assert.equal(stored.dashboards.find((item) => item.id === defaulted.id).refreshIntervalSec, 0)
    assert.equal(stored.dashboards.find((item) => item.id === enabled.id).refreshIntervalSec, 0)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('legacy dashboards without a refresh interval load with polling off', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'database-studio-dashboard-refresh-legacy-'))
  const file = path.join(dir, 'store.sqlite')
  const legacyFile = path.join(dir, 'store.json')
  try {
    await writeFile(legacyFile, JSON.stringify({
      version: 1,
      connections: [],
      reports: [],
      dashboards: [{ id: 'dash-legacy', name: '旧看板', widgets: [] }],
    }))
    const service = makeService(file, { legacyFile })
    const state = await service.state()
    assert.equal(state.dashboards[0].refreshIntervalSec, 0)
    assert.equal(state.dashboards[0].theme, undefined)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('dashboard polling waits for the full interval and never overlaps a slow refresh', async () => {
  const fake = fakeTimers()
  const releases = []
  let calls = 0
  let active = 0
  let maxActive = 0
  const refresh = async () => {
    calls += 1
    active += 1
    maxActive = Math.max(maxActive, active)
    await new Promise((resolve) => { releases.push(resolve) })
    active -= 1
  }
  const stop = polling.startDashboardPolling({
    intervalMs: 30000,
    refresh,
    setTimer: fake.setTimer,
    clearTimer: fake.clearTimer,
  })
  assert.equal(calls, 0)
  assert.equal(fake.timers.size, 1)
  const timer = fake.takeNext()
  assert.equal(timer.ms, 30000)
  const pending = timer.fn()
  await Promise.resolve()
  assert.equal(calls, 1)
  assert.equal(maxActive, 1)
  assert.equal(fake.timers.size, 0, 'a slow refresh must not schedule an overlapping tick')

  releases[0]()
  await pending
  assert.equal(fake.timers.size, 1)
  assert.equal(fake.timers.values().next().value.ms, 30000)
  stop()
  assert.equal(fake.timers.size, 0, 'stopping must clear the next scheduled refresh')
})

test('dashboard polling retries after failures and can be stopped while in flight', async () => {
  const fake = fakeTimers()
  let calls = 0
  const errors = []
  const release = []
  const stop = polling.startDashboardPolling({
    intervalMs: 5000,
    refresh: async () => {
      calls += 1
      if (calls === 1) throw new Error('temporary')
      await new Promise((resolve) => { release.push(resolve) })
    },
    onError: (error) => { errors.push(error.message) },
    setTimer: fake.setTimer,
    clearTimer: fake.clearTimer,
  })
  await fake.takeNext().fn()
  assert.equal(calls, 1)
  assert.deepEqual(errors, ['temporary'])
  assert.equal(fake.timers.size, 1, 'a failed refresh must still arm the next interval')

  const next = fake.takeNext()
  const pending = next.fn()
  await Promise.resolve()
  assert.equal(calls, 2)
  stop()
  release[0]()
  await pending
  assert.equal(fake.timers.size, 0, 'stopping during a refresh must not arm another interval')
  assert.equal(errors.length, 1)
})
