/**
 * Pure report-draft rules: editor draft creation, save-payload validation and
 * coercion, field toggling, and dashboard usage counting. Kept free of React
 * and RPC so the report editor view stays a thin renderer.
 */

import { T } from './utils.js'

const SINGLE_VALUE_CHART_TYPES = Object.freeze([
  'stat', 'gauge', 'tank', 'sparkline', 'histogram', 'heatmap', 'pie', 'donut',
])

export function chartTypeLabel(t, type) {
  return T(t, `chart.${type}`)
}

/** Draft for a brand-new report; strings are used for numeric inputs. */
export function newReportDraft(connections) {
  return {
    name: '', description: '', connectionId: connections[0].id, sql: '',
    chartType: 'line', xField: '', yFields: [],
    gaugeMin: '0', gaugeMax: '100', gaugeWarn: '', gaugeDanger: '', unit: '',
    seriesField: '', severityField: '', messageField: '', stateField: '', histogramBins: '12',
  }
}

/** Draft prefilled from a saved report record. */
export function reportDraftFrom(report) {
  return {
    id: report.id,
    name: report.name,
    description: report.description || '',
    connectionId: report.connectionId,
    sql: report.sql,
    chartType: report.chartType || 'line',
    xField: report.xField || '',
    yFields: Array.isArray(report.yFields) ? [...report.yFields] : [],
    gaugeMin: String(report.gaugeMin ?? 0),
    gaugeMax: String(report.gaugeMax ?? 100),
    gaugeWarn: report.gaugeWarn === null || report.gaugeWarn === undefined ? '' : String(report.gaugeWarn),
    gaugeDanger: report.gaugeDanger === null || report.gaugeDanger === undefined ? '' : String(report.gaugeDanger),
    unit: report.unit || '',
    seriesField: report.seriesField || '',
    severityField: report.severityField || '',
    messageField: report.messageField || '',
    stateField: report.stateField || '',
    histogramBins: String(report.histogramBins ?? 12),
  }
}

/**
 * Validate the editor draft and coerce numeric fields into the RPC save
 * payload. Returns `{ payload }` or `{ error }` with a localized message.
 */
export function reportSavePayload(editor, t) {
  if (!editor.name.trim()) return { error: T(t, 'reports.validation.name') }
  if (!editor.connectionId) return { error: T(t, 'reports.validation.connection') }
  if (!editor.sql.trim()) return { error: T(t, 'reports.validation.sql') }
  const payload = { ...editor }
  if (SINGLE_VALUE_CHART_TYPES.includes(payload.chartType)) {
    payload.yFields = payload.yFields.slice(0, 1)
  }
  if (payload.chartType === 'gauge' || payload.chartType === 'tank') {
    const min = Number(payload.gaugeMin)
    const max = Number(payload.gaugeMax)
    if (!Number.isFinite(min) || !Number.isFinite(max) || max <= min) {
      return { error: T(t, 'reports.validation.gaugeRange') }
    }
    const warn = payload.gaugeWarn === '' || payload.gaugeWarn === null || payload.gaugeWarn === undefined
      ? null : Number(payload.gaugeWarn)
    const danger = payload.gaugeDanger === '' || payload.gaugeDanger === null || payload.gaugeDanger === undefined
      ? null : Number(payload.gaugeDanger)
    if ((warn !== null && !Number.isFinite(warn)) || (danger !== null && !Number.isFinite(danger))) {
      return { error: T(t, 'reports.validation.gaugeNumber') }
    }
    payload.gaugeMin = min
    payload.gaugeMax = max
    payload.gaugeWarn = warn
    payload.gaugeDanger = danger
    payload.unit = typeof payload.unit === 'string' ? payload.unit.trim() : ''
  }
  if (payload.chartType === 'histogram') {
    const bins = Number(payload.histogramBins)
    if (!Number.isInteger(bins) || bins < 3 || bins > 40) {
      return { error: T(t, 'reports.validation.histogramBins') }
    }
    payload.histogramBins = bins
  }
  return { payload }
}

/**
 * Toggle one Y column in the editor's effective selection. Returns the next
 * selection, or null when toggling would leave no Y field selected.
 */
export function toggleYFieldSelection(currentFields, columnNames, resolvedNames, name) {
  const validSelected = currentFields.filter((field) => columnNames.includes(field))
  let next = validSelected.length > 0 ? [...validSelected] : [...resolvedNames]
  if (next.includes(name)) next = next.filter((field) => field !== name)
  else next = [...next, name]
  return next.length === 0 ? null : next
}

/** How many dashboards/widgets reference one report. */
export function reportUsageFor(dashboards, id) {
  let dashboardCount = 0
  let widgetCount = 0
  for (const dashboard of dashboards) {
    const matches = dashboard.widgets.filter((widget) => widget.reportId === id).length
    if (matches > 0) {
      dashboardCount += 1
      widgetCount += matches
    }
  }
  return { dashboards: dashboardCount, widgets: widgetCount }
}
