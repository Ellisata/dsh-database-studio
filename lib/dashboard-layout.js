import { StudioError } from './store.js'
import { isChartType } from '../shared/chart-types.js'
import {
  GRID_COLUMNS,
  GRID_MAX_HEIGHT,
  GRID_MAX_ROWS,
  GRID_MIN_WIDTH,
  clampWidgetDimensions,
  defaultWidgetDimensions,
  findFreeSlot,
  rectanglesOverlap,
} from '../shared/dashboard-grid.js'

export {
  GRID_COLUMNS,
  GRID_MIN_WIDTH,
  GRID_MAX_HEIGHT,
  GRID_MAX_ROWS,
  clampWidgetDimensions,
  defaultWidgetDimensions,
  findFreeSlot,
  rectanglesOverlap,
}

/**
 * Resolve legacy or malformed widget coordinates into a valid, non-overlapping
 * explicit layout. This is the authoritative host policy; the browser uses the
 * same geometry helpers from `shared/dashboard-grid.js` while editing.
 */
export function resolveLayout(widgets) {
  if (!Array.isArray(widgets)) {
    throw new StudioError('dashboard-invalid', '看板组件必须是列表。', 400)
  }
  const placed = []
  for (const widget of widgets) {
    const w = Number(widget.w)
    const h = Number(widget.h)
    if (!Number.isFinite(w) || !Number.isFinite(h) || w < 1 || h < 1 || w > GRID_COLUMNS || h > GRID_MAX_HEIGHT) {
      throw new StudioError('dashboard-invalid', '看板组件尺寸超出网格范围。', 400)
    }
    const hasX = widget.x !== undefined && widget.x !== null && Number.isFinite(Number(widget.x))
    const hasY = widget.y !== undefined && widget.y !== null && Number.isFinite(Number(widget.y))
    const preferred = hasX || hasY
      ? { x: hasX ? Number(widget.x) : 0, y: hasY ? Number(widget.y) : 0 }
      : undefined
    const spot = findFreeSlot(placed, w, h, preferred)
    if (!spot) {
      throw new StudioError('dashboard-invalid', '看板布局已超过可保存的行数上限。', 400)
    }
    placed.push({ ...widget, x: spot.x, y: spot.y })
  }
  return placed
}

/** Add explicit coordinates to legacy dashboards without mutating stored data. */
export function hydrateDashboardLayouts(dashboards, diagnostics) {
  return dashboards.map((dashboard) => {
    if (!Array.isArray(dashboard.widgets) || dashboard.widgets.length === 0) return dashboard
    try {
      return { ...dashboard, widgets: resolveLayout(dashboard.widgets) }
    } catch (error) {
      diagnostics?.record?.('dashboard-hydrate', error, `dashboard=${dashboard.id ?? ''}`)
      return dashboard
    }
  })
}

export { isChartType }
