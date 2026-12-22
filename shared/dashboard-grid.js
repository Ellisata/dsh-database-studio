import { chartDefinition } from './chart-types.js'

/** Grid geometry shared by host validation and browser drag/resize helpers. */
export const GRID_COLUMNS = 12
export const GRID_MIN_WIDTH = 3
export const GRID_MAX_HEIGHT = 8
export const GRID_MAX_ROWS = 1000

/** Default footprint for a report chart type. */
export function defaultWidgetDimensions(chartType) {
  return { ...(chartDefinition(chartType)?.defaultSize || { w: 6, h: 4 }) }
}

/** Clamp a requested cell size to the grid's width and chart-specific limits. */
export function clampWidgetDimensions(width, height, chartType) {
  const definition = chartDefinition(chartType)
  const fallback = definition?.defaultSize || { w: 6, h: 4 }
  const requestedWidth = Number(width)
  const requestedHeight = Number(height)
  const minHeight = definition?.minHeight ?? 4
  return {
    w: Number.isFinite(requestedWidth)
      ? Math.max(GRID_MIN_WIDTH, Math.min(GRID_COLUMNS, Math.floor(requestedWidth)))
      : fallback.w,
    h: Number.isFinite(requestedHeight)
      ? Math.max(minHeight, Math.min(GRID_MAX_HEIGHT, Math.floor(requestedHeight)))
      : fallback.h,
  }
}

export function rectanglesOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y
}

export function layoutHasCollision(widgets) {
  for (let left = 0; left < widgets.length; left += 1) {
    for (let right = left + 1; right < widgets.length; right += 1) {
      if (rectanglesOverlap(widgets[left], widgets[right])) return true
    }
  }
  return false
}

export function sortWidgetsByPosition(widgets) {
  return [...widgets].sort((left, right) => (
    (Number(left.y) || 0) - (Number(right.y) || 0)
    || (Number(left.x) || 0) - (Number(right.x) || 0)
  ))
}

/**
 * Find a free rectangle in row-major order, starting at the preferred cell.
 * Both the host validator and the editor use this bounded implementation.
 */
export function findFreeSlot(widgets, width, height, preferred) {
  const w = Math.max(1, Math.min(GRID_COLUMNS, Math.floor(Number(width))))
  const h = Math.max(1, Math.floor(Number(height)))
  if (!Number.isFinite(w) || !Number.isFinite(h) || w < 1 || h < 1) return null
  let startX = Number.isFinite(Number(preferred?.x)) ? Math.floor(Number(preferred.x)) : 0
  let startY = Number.isFinite(Number(preferred?.y)) ? Math.max(0, Math.floor(Number(preferred.y))) : 0
  startX = Math.max(0, Math.min(GRID_COLUMNS - w, startX))

  const fits = (x, y) => (
    x >= 0
    && x + w <= GRID_COLUMNS
    && y >= 0
    && y + h <= GRID_MAX_ROWS
    && !widgets.some((widget) => rectanglesOverlap(widget, { x, y, w, h }))
  )

  if (fits(startX, startY)) return { x: startX, y: startY }
  for (let y = startY; y + h <= GRID_MAX_ROWS; y += 1) {
    for (let x = 0; x + w <= GRID_COLUMNS; x += 1) {
      if (fits(x, y)) return { x, y }
    }
  }
  for (let y = 0; y < startY && y + h <= GRID_MAX_ROWS; y += 1) {
    for (let x = 0; x + w <= GRID_COLUMNS; x += 1) {
      if (fits(x, y)) return { x, y }
    }
  }
  return null
}

export function insertWidgetInLayout(widgets, widget, preferred) {
  const spot = findFreeSlot(widgets, widget.w, widget.h, preferred)
  if (!spot) return widgets
  return sortWidgetsByPosition([...widgets, { ...widget, ...spot }])
}

export function widgetPlacementForCell(widgets, id, preferred) {
  const widget = widgets.find((item) => item.id === id)
  if (!widget || !preferred) return null
  const others = widgets.filter((item) => item.id !== id)
  const spot = findFreeSlot(others, widget.w, widget.h, preferred)
  if (!spot || (spot.x === widget.x && spot.y === widget.y)) return null
  return { x: spot.x, y: spot.y, w: widget.w, h: widget.h }
}

export function resizeWidgetInLayout(widgets, id, width, height) {
  const target = widgets.find((widget) => widget.id === id)
  if (!target) return widgets
  const resized = {
    ...target,
    x: Math.max(0, Math.min(GRID_COLUMNS - width, Number(target.x) || 0)),
    w: width,
    h: height,
  }
  const placed = [resized]
  const byId = new Map([[id, resized]])
  const others = sortWidgetsByPosition(widgets.filter((widget) => widget.id !== id))
  for (const other of others) {
    if (placed.some((item) => rectanglesOverlap(item, other))) {
      const spot = findFreeSlot(placed, other.w, other.h, { x: other.x, y: other.y })
      const moved = spot ? { ...other, ...spot } : other
      placed.push(moved)
      byId.set(other.id, moved)
    } else {
      placed.push(other)
      byId.set(other.id, other)
    }
  }
  return sortWidgetsByPosition(widgets.map((widget) => byId.get(widget.id) || widget))
}

export function swapWidgetsInLayout(widgets, sourceId, targetId) {
  if (!sourceId || !targetId || sourceId === targetId) return widgets
  const source = widgets.find((widget) => widget.id === sourceId)
  const target = widgets.find((widget) => widget.id === targetId)
  if (!source || !target) return widgets
  const sameShape = source.w === target.w && source.h === target.h
  let next = null
  if (sameShape) {
    next = widgets.map((widget) => {
      if (widget.id === sourceId) return { ...widget, x: target.x, y: target.y }
      if (widget.id === targetId) return { ...widget, x: source.x, y: source.y }
      return widget
    })
  } else if (source.h === target.h && source.y === target.y) {
    const candidate = widgets.map((widget) => {
      if (widget.id === sourceId) return { ...widget, x: target.x }
      if (widget.id === targetId) return { ...widget, x: source.x }
      return widget
    })
    const inside = candidate.every((widget) => widget.x >= 0 && widget.x + widget.w <= GRID_COLUMNS)
    if (inside && !layoutHasCollision(candidate)) next = candidate
  }
  if (!next) {
    next = widgets.map((widget) => {
      if (widget.id === sourceId) return { ...widget, reportId: target.reportId }
      if (widget.id === targetId) return { ...widget, reportId: source.reportId }
      return widget
    })
  }
  return sortWidgetsByPosition(next)
}

export function moveWidgetInLayout(widgets, id, delta) {
  const ordered = sortWidgetsByPosition(widgets)
  const index = ordered.findIndex((widget) => widget.id === id)
  const target = ordered[index + delta]
  if (index < 0 || !target) return widgets
  return swapWidgetsInLayout(widgets, id, target.id)
}

export function moveWidgetToCellInLayout(widgets, id, preferred) {
  const placement = widgetPlacementForCell(widgets, id, preferred)
  if (!placement) return widgets
  return sortWidgetsByPosition(widgets.map((widget) => (
    widget.id === id ? { ...widget, x: placement.x, y: placement.y } : widget
  )))
}
