import { T } from './utils.js'
import { randomId } from './host-adapter.js'
import { clampWidgetDimensions } from '../../shared/dashboard-grid.js'
import {
  DASHBOARD_ADVISOR_MAX_REPORTS,
  DASHBOARD_ADVISOR_SKILL_NAME,
} from '../../shared/dashboard-advisor.js'
import { normalizeDashboardTimeRange } from '../../shared/time-range.js'

export function cloneDashboard(dashboard) {
  return JSON.parse(JSON.stringify(dashboard))
}

export function dashboardRefreshLabel(t, seconds) {
  if (seconds >= 3600) return T(t, 'dash.refreshEveryHours', { hours: seconds / 3600 })
  if (seconds >= 60) return T(t, 'dash.refreshEveryMinutes', { minutes: seconds / 60 })
  return T(t, 'dash.refreshEverySeconds', { seconds })
}

export function dashboardTimeRangeLabel(t, range) {
  return T(t, `dash.timeRange.${normalizeDashboardTimeRange(range)}`)
}

/**
 * Run one refresh after each interval. The next timer starts only after the
 * previous refresh settles, so a slow query can never overlap another poll.
 */
export function startDashboardPolling({
  intervalMs, refresh, onError,
  setTimer = setTimeout, clearTimer = clearTimeout,
}) {
  if (!Number.isFinite(intervalMs) || intervalMs <= 0 || typeof refresh !== 'function') {
    return () => {}
  }
  let stopped = false
  let timer = null
  const schedule = () => {
    if (stopped) return
    timer = setTimer(run, intervalMs)
  }
  const run = async () => {
    if (stopped) return
    timer = null
    try {
      await refresh()
    } catch (error) {
      if (!stopped && typeof onError === 'function') {
        try { onError(error) } catch { /* an error reporter must not stop polling */ }
      }
    } finally {
      schedule()
    }
  }
  schedule()
  return () => {
    stopped = true
    if (timer !== null) {
      clearTimer(timer)
      timer = null
    }
  }
}

export function dashboardRefreshMode(sourceChanged, hasResult) {
  return !sourceChanged && hasResult ? 'refresh' : 'loading'
}

export function newWidgetId() {
  return randomId('w')
}

export function newWidgetForReport(report) {
  const { w, h } = clampWidgetDimensions(undefined, undefined, report.chartType)
  return { id: newWidgetId(), reportId: report.id, x: 0, y: 0, w, h }
}

/**
 * Normalize the optional report scope picked in the dashboard advisor form:
 * trimmed, de-duplicated, non-empty ids capped at DASHBOARD_ADVISOR_MAX_REPORTS.
 */
export function advisorReportScope(reportIds) {
  if (!Array.isArray(reportIds)) return []
  const seen = new Set()
  const scope = []
  for (const value of reportIds) {
    if (typeof value !== 'string') continue
    const id = value.trim()
    if (id === '' || seen.has(id)) continue
    seen.add(id)
    scope.push(id)
    if (scope.length >= DASHBOARD_ADVISOR_MAX_REPORTS) break
  }
  return scope
}

/**
 * Build the prompt sent to the current AI conversation when the user asks
 * for dashboard suggestions from saved reports. The leading `/name` token
 * makes the host inject the dashboard-advisor skill deterministically; picked
 * reports scope the request so the AI skips its own report-picking round trip.
 */
export function dashboardAdvisorPrompt(reports, reportIds, note, t) {
  const base = T(t, 'dash.advisor.prompt', { skill: DASHBOARD_ADVISOR_SKILL_NAME })
  const byId = new Map((Array.isArray(reports) ? reports : []).map((report) => [report.id, report]))
  const scope = advisorReportScope(reportIds).map((id) => {
    const report = byId.get(id)
    return report ? `「${report.name}」(id ${id})` : id
  })
  const scoped = scope.length > 0
    ? ` ${T(t, 'dash.advisor.promptReports', { reports: scope.join(T(t, 'dash.advisor.reportsSeparator')) })}`
    : ''
  const trimmed = typeof note === 'string' ? note.trim() : ''
  const noted = trimmed ? ` ${T(t, 'dash.advisor.promptNote', { note: trimmed })}` : ''
  return `${base}${scoped}${noted}`
}
