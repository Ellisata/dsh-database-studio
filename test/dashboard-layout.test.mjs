import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import {
  clampWidgetDimensions,
  defaultWidgetDimensions,
  hydrateDashboardLayouts,
  resolveLayout,
} from '../lib/dashboard-layout.js'
import { StudioStore } from '../lib/store.js'
import { StudioService } from '../lib/studio.js'

test('backend dimension clamping matches chart-specific minimums', () => {
  assert.deepEqual(clampWidgetDimensions(99, 99, 'line'), { w: 12, h: 8 })
  assert.deepEqual(clampWidgetDimensions(1, 1, 'line'), { w: 3, h: 4 })
  assert.deepEqual(clampWidgetDimensions(1, 1, 'stat'), { w: 3, h: 2 })
  assert.deepEqual(clampWidgetDimensions(undefined, undefined, 'table'), { w: 12, h: 4 })
  assert.deepEqual(defaultWidgetDimensions('heatmap'), { w: 6, h: 5 })
  assert.deepEqual(defaultWidgetDimensions('alarmList'), { w: 6, h: 5 })
  assert.deepEqual(defaultWidgetDimensions('stateTimeline'), { w: 8, h: 4 })
  assert.deepEqual(defaultWidgetDimensions('tank'), { w: 4, h: 5 })
  assert.deepEqual(defaultWidgetDimensions('pie'), { w: 5, h: 4 })
  assert.deepEqual(defaultWidgetDimensions('donut'), { w: 5, h: 4 })
  assert.deepEqual(defaultWidgetDimensions('sparkline'), { w: 4, h: 4 })
})

test('legacy widgets without coordinates receive deterministic non-overlapping positions', () => {
  const resolved = resolveLayout([
    { id: 'a', reportId: 'r1', w: 6, h: 4 },
    { id: 'b', reportId: 'r2', w: 6, h: 4 },
    { id: 'c', reportId: 'r3', w: 12, h: 4 },
  ])
  assert.deepEqual(resolved.map(({ id, x, y }) => [id, x, y]), [
    ['a', 0, 0],
    ['b', 6, 0],
    ['c', 0, 4],
  ])
})

test('valid explicit coordinates are preserved even when the layout has gaps', () => {
  const resolved = resolveLayout([
    { id: 'right', reportId: 'r1', x: 6, y: 2, w: 6, h: 4 },
    { id: 'left', reportId: 'r2', x: 0, y: 0, w: 6, h: 4 },
  ])
  assert.deepEqual(resolved.map(({ id, x, y }) => [id, x, y]), [
    ['right', 6, 2],
    ['left', 0, 0],
  ])
})

test('colliding explicit coordinates are moved to a free cell instead of being rejected', () => {
  const resolved = resolveLayout([
    { id: 'a', reportId: 'r1', x: 0, y: 0, w: 6, h: 4 },
    { id: 'b', reportId: 'r2', x: 0, y: 0, w: 6, h: 4 },
    { id: 'c', reportId: 'r3', x: 99, y: -3, w: 12, h: 4 },
  ])
  assert.deepEqual(resolved.map(({ id, x, y }) => [id, x, y]), [
    ['a', 0, 0],
    ['b', 6, 0],
    ['c', 0, 4],
  ])
})

test('hydrating legacy dashboards is non-mutating and leaves valid grid coordinates intact', () => {
  const legacy = {
    id: 'd1',
    widgets: [
      { id: 'w1', reportId: 'r1', w: 6, h: 4 },
      { id: 'w2', reportId: 'r2', w: 6, h: 4 },
    ],
  }
  const hydrated = hydrateDashboardLayouts([legacy])
  assert.deepEqual(hydrated[0].widgets.map(({ x, y }) => [x, y]), [[0, 0], [6, 0]])
  assert.equal('x' in legacy.widgets[0], false)
  assert.deepEqual(hydrateDashboardLayouts([{ id: 'empty', widgets: [] }]), [{ id: 'empty', widgets: [] }])
})

test('service state backfills coordinates for legacy persisted dashboards', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'database-studio-legacy-layout-'))
  try {
    const file = path.join(dir, 'store.sqlite')
    const legacyFile = path.join(dir, 'store.json')
    const now = new Date().toISOString()
    await writeFile(legacyFile, JSON.stringify({
      version: 1,
      connections: [],
      reports: [],
      dashboards: [{
        id: 'legacy', name: '旧看板', description: '', theme: 'classic',
        widgets: [
          { id: 'w1', reportId: 'r1', w: 6, h: 4 },
          { id: 'w2', reportId: 'r2', w: 6, h: 4 },
        ],
        createdAt: now, updatedAt: now,
      }],
    }), 'utf8')
    const credentials = {
      async readRecord() { return undefined },
      async modifyRecord() {},
      async deleteRecord() {},
      async listRecords() { return [] },
    }
    const service = new StudioService({ store: new StudioStore({ file, legacyFile }), credentials })
    const state = await service.state()
    assert.deepEqual(state.dashboards[0].widgets.map(({ x, y }) => [x, y]), [[0, 0], [6, 0]])
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})
