import test from 'node:test'
import assert from 'node:assert/strict'
import * as grid from '../shared/dashboard-grid.js'
import { newWidgetForReport } from '../src/client/dashboard-logic.js'

const layout = { ...grid, newWidgetForReport }
const widget = (id, x, y, w, h, reportId = `report-${id}`) => ({ id, reportId, x, y, w, h })

test('widget dimensions clamp to the grid limits', () => {
  assert.deepEqual(layout.clampWidgetDimensions(99, 99, 'line'), { w: 12, h: 8 })
  assert.deepEqual(layout.clampWidgetDimensions(1, 1, 'line'), { w: 3, h: 4 })
  assert.deepEqual(layout.clampWidgetDimensions(1, 1, 'stat'), { w: 3, h: 2 })
  assert.deepEqual(layout.clampWidgetDimensions('bad', 'bad', 'table'), { w: 12, h: 4 })
  assert.deepEqual(layout.defaultWidgetDimensions('line'), { w: 6, h: 4 })
  assert.deepEqual(layout.defaultWidgetDimensions('gauge'), { w: 4, h: 5 })
  assert.deepEqual(layout.defaultWidgetDimensions('tank'), { w: 4, h: 5 })
  assert.deepEqual(layout.defaultWidgetDimensions('pie'), { w: 5, h: 4 })
  assert.deepEqual(layout.defaultWidgetDimensions('donut'), { w: 5, h: 4 })
  assert.deepEqual(layout.defaultWidgetDimensions('sparkline'), { w: 4, h: 4 })
  assert.deepEqual(layout.defaultWidgetDimensions('heatmap'), { w: 6, h: 5 })
  assert.deepEqual(layout.defaultWidgetDimensions('alarmList'), { w: 6, h: 5 })
  assert.deepEqual(layout.defaultWidgetDimensions('stateTimeline'), { w: 8, h: 4 })
})

test('free-slot search honors the preferred cell and wraps below occupied rows', () => {
  const first = widget('a', 0, 0, 6, 4)
  assert.deepEqual(layout.findFreeSlot([first], 6, 4, { x: 0, y: 0 }), { x: 6, y: 0 })
  assert.deepEqual(layout.findFreeSlot([first], 6, 4, { x: 11, y: 0 }), { x: 6, y: 0 })
  assert.deepEqual(layout.findFreeSlot([first], 12, 4, { x: 0, y: 0 }), { x: 0, y: 4 })
  const top = widget('top', 0, 4, 12, 4)
  assert.deepEqual(layout.findFreeSlot([top], 6, 4, { x: 0, y: 4 }), { x: 0, y: 8 })
})

test('insert places a new widget at the free cell nearest its preferred position', () => {
  const widgets = [widget('a', 0, 0, 6, 4), widget('b', 6, 0, 6, 4)]
  const next = layout.insertWidgetInLayout(widgets, widget('c', 0, 0, 6, 4), { x: 6, y: 0 })
  assert.deepEqual(next.map((item) => item.id), ['a', 'b', 'c'])
  assert.deepEqual([next[2].x, next[2].y], [0, 4])
  assert.equal(widgets.length, 2)
  assert.equal(layout.findFreeSlot(widgets, 12, 4, null).x, 0)
})

test('resizing keeps the target in place and moves overlapped neighbors below it', () => {
  const widgets = [widget('a', 0, 0, 6, 4), widget('b', 6, 0, 6, 4)]
  const resized = layout.resizeWidgetInLayout(widgets, 'a', 12, 4)
  const a = resized.find((item) => item.id === 'a')
  const b = resized.find((item) => item.id === 'b')
  assert.deepEqual([a.x, a.y, a.w, a.h], [0, 0, 12, 4])
  assert.deepEqual([b.x, b.y, b.w, b.h], [0, 4, 6, 4])
  assert.equal(layout.layoutHasCollision(resized), false)
  assert.deepEqual(widgets[1], { id: 'b', reportId: 'report-b', x: 6, y: 0, w: 6, h: 4 })

  const clamped = layout.resizeWidgetInLayout([widget('edge', 8, 0, 4, 4)], 'edge', 8, 4)
  assert.equal(clamped[0].x, 4)
})

test('swap exchanges whole rects for equal shapes, x-coordinates when valid, or reports in place', () => {
  const equal = [widget('a', 0, 0, 6, 4), widget('b', 6, 0, 6, 4)]
  const swapped = layout.swapWidgetsInLayout(equal, 'a', 'b')
  assert.deepEqual(swapped.map((item) => item.id), ['b', 'a'])
  assert.equal(swapped.find((item) => item.id === 'b').x, 0)
  assert.equal(swapped.find((item) => item.id === 'a').x, 6)

  const unequalWidths = [widget('wide', 0, 0, 8, 4), widget('narrow', 8, 0, 4, 4)]
  const contentSwap = layout.swapWidgetsInLayout(unequalWidths, 'wide', 'narrow')
  assert.equal(contentSwap.find((item) => item.id === 'wide').reportId, 'report-narrow')
  assert.deepEqual([contentSwap[0].x, contentSwap[0].w], [0, 8])
  assert.deepEqual([contentSwap[1].x, contentSwap[1].w], [8, 4])

  const mixed = [widget('wide', 0, 0, 6, 4), widget('tall', 6, 0, 6, 6)]
  const mixedSwap = layout.swapWidgetsInLayout(mixed, 'wide', 'tall')
  assert.equal(mixedSwap.find((item) => item.id === 'wide').reportId, 'report-tall')
  assert.equal(layout.swapWidgetsInLayout(equal, 'a', 'missing'), equal)
})

test('keyboard movement walks the visual order and is immutable', () => {
  const widgets = [widget('a', 0, 0, 6, 4), widget('b', 6, 0, 6, 4), widget('c', 0, 4, 6, 4)]
  assert.equal(layout.moveWidgetInLayout(widgets, 'a', -1), widgets)
  const moved = layout.moveWidgetInLayout(widgets, 'c', -1)
  assert.deepEqual(layout.sortWidgetsByPosition(moved).map((item) => item.id), ['a', 'c', 'b'])
  assert.deepEqual(widgets.map((item) => item.id), ['a', 'b', 'c'])
})

test('a widget can move back from a wrapped row into an empty area of the first row', () => {
  const initial = [widget('left', 0, 0, 6, 4), widget('right', 6, 0, 6, 4)]
  const widened = layout.resizeWidgetInLayout(initial, 'left', 12, 4)
  assert.deepEqual(widened.find((item) => item.id === 'right'), { ...initial[1], x: 0, y: 4 })

  const restoredWidth = layout.resizeWidgetInLayout(widened, 'left', 6, 4)
  assert.deepEqual(layout.widgetPlacementForCell(restoredWidth, 'right', { x: 6, y: 0 }), {
    x: 6, y: 0, w: 6, h: 4,
  })
  const movedBack = layout.moveWidgetToCellInLayout(restoredWidth, 'right', { x: 6, y: 0 })
  assert.deepEqual(movedBack.map(({ id, x, y }) => [id, x, y]), [['left', 0, 0], ['right', 6, 0]])
  assert.equal(layout.layoutHasCollision(movedBack), false)
})

test('moving a widget into an occupied preferred cell finds the next free slot', () => {
  const widgets = [widget('wide', 0, 0, 12, 4), widget('right', 6, 4, 6, 4)]
  const moved = layout.moveWidgetToCellInLayout(widgets, 'right', { x: 9, y: 0 })
  const right = moved.find((item) => item.id === 'right')
  assert.deepEqual([right.x, right.y], [0, 4])
  assert.equal(layout.layoutHasCollision(moved), false)
  assert.equal(layout.moveWidgetToCellInLayout(widgets, 'right', { x: 6, y: 4 }), widgets)
})

test('a new widget gets the kind-specific default footprint and starts at the origin', () => {
  const stat = layout.newWidgetForReport({ id: 'r1', chartType: 'stat' })
  assert.equal(stat.reportId, 'r1')
  assert.deepEqual([stat.x, stat.y, stat.w, stat.h], [0, 0, 4, 2])
  const table = layout.newWidgetForReport({ id: 'r2', chartType: 'table' })
  assert.deepEqual([table.w, table.h], [12, 4])
})
