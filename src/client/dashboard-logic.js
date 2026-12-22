import { T } from './utils.js'
import { randomId } from './host-adapter.js'
import { clampWidgetDimensions } from '../../shared/dashboard-grid.js'

export function cloneDashboard(dashboard) {
  return JSON.parse(JSON.stringify(dashboard))
}

export function dashboardRefreshLabel(t, seconds) {
  if (seconds >= 3600) return T(t, 'dash.refreshEveryHours', { hours: seconds / 3600 })
  if (seconds >= 60) return T(t, 'dash.refreshEveryMinutes', { minutes: seconds / 60 })
  return T(t, 'dash.refreshEverySeconds', { seconds })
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
