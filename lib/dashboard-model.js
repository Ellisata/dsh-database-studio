import { makeId } from './store.js'
import { clampWidgetDimensions, hydrateDashboardLayouts, resolveLayout } from './dashboard-layout.js'
import {
  DASHBOARD_RETIRED_COCKPIT_THEMES,
  normalizeDashboardAccent,
  normalizeDashboardPalette,
  normalizeDashboardRefreshInterval,
  normalizeDashboardTheme,
} from '../shared/dashboard-policy.js'
import { normalizeDashboardTimeRange } from '../shared/time-range.js'
import { fail, isObject, optionalText, requiredText } from './validation.js'

/** Fields accepted by dashboard save/propose tools; agent tools forward this same list. */
export const DASHBOARD_MUTABLE_FIELDS = Object.freeze([
  'name', 'description', 'theme', 'themeAccent', 'themePalette', 'refreshIntervalSec', 'timeRange', 'widgets',
])

export function normalizeWidget(raw, report) {
  const source = isObject(raw) ? raw : {}
  const id = typeof source.id === 'string' && source.id.trim() !== ''
    ? source.id.trim().slice(0, 100)
    : makeId('widget')
  const { w, h } = clampWidgetDimensions(source.w, source.h, report.chartType)
  const widget = { id, reportId: report.id, w, h }
  if (source.x !== undefined && source.x !== null && Number.isFinite(Number(source.x))) widget.x = Number(source.x)
  if (source.y !== undefined && source.y !== null && Number.isFinite(Number(source.y))) widget.y = Number(source.y)
  return widget
}

export function normalizeDashboardDraft(input, existing, state) {
  if (!isObject(input)) fail('dashboard-invalid', '看板参数无效。', 400)
  const name = requiredText(input.name ?? existing?.name, '看板名称', 100)
  const description = optionalText(input.description ?? existing?.description ?? '', '看板说明', 500)
  const theme = normalizeDashboardTheme(input.theme ?? existing?.theme ?? 'classic')
  const themeAccent = normalizeDashboardAccent(input.themeAccent ?? existing?.themeAccent)
  const themePalette = normalizeDashboardPalette(input.themePalette ?? existing?.themePalette)
  const refreshIntervalSec = normalizeDashboardRefreshInterval(
    input.refreshIntervalSec ?? existing?.refreshIntervalSec,
  )
  const timeRange = normalizeDashboardTimeRange(input.timeRange ?? existing?.timeRange)
  const rawWidgets = input.widgets ?? existing?.widgets ?? []
  if (!Array.isArray(rawWidgets)) fail('dashboard-invalid', '看板组件必须是列表。', 400)
  if (rawWidgets.length > 50) fail('dashboard-invalid', '一个看板最多放 50 个报表组件。', 400)
  const widgets = []
  const usedIds = new Set()
  for (let index = 0; index < rawWidgets.length; index += 1) {
    const raw = isObject(rawWidgets[index]) ? rawWidgets[index] : {}
    const report = state.reports.find((item) => item.id === raw.reportId)
    if (!report) fail('report-missing', '看板中引用了不存在的报表，请先移除该组件。', 400)
    const widget = normalizeWidget(raw, report)
    if (usedIds.has(widget.id)) widget.id = makeId('widget')
    usedIds.add(widget.id)
    widgets.push(widget)
  }
  const laidOutWidgets = resolveLayout(widgets)
  const now = new Date().toISOString()
  return {
    id: existing?.id || makeId('dash'),
    name,
    description,
    theme,
    themeAccent,
    themePalette,
    refreshIntervalSec,
    timeRange,
    widgets: laidOutWidgets,
    createdAt: existing?.createdAt || now,
    updatedAt: now,
  }
}

/** Normalize persisted presentation settings for the browser without writing them back. */
export function hydrateDashboardsForClient(dashboards, diagnostics) {
  return hydrateDashboardLayouts(dashboards, diagnostics).map((dashboard) => ({
    ...dashboard,
    theme: DASHBOARD_RETIRED_COCKPIT_THEMES.includes(dashboard.theme) ? 'cockpit' : dashboard.theme,
    themeAccent: normalizeDashboardAccent(dashboard.themeAccent),
    themePalette: normalizeDashboardPalette(dashboard.themePalette),
    refreshIntervalSec: normalizeDashboardRefreshInterval(dashboard.refreshIntervalSec),
    timeRange: normalizeDashboardTimeRange(dashboard.timeRange),
  }))
}
