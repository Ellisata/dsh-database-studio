import { clampWidgetDimensions, resolveLayout } from './dashboard-layout.js'
import {
  normalizeDashboardAccent,
  normalizeDashboardPalette,
  normalizeDashboardRefreshInterval,
  normalizeDashboardTheme,
} from '../shared/dashboard-policy.js'
import {
  DASHBOARD_TEMPLATE_FORMAT,
  DASHBOARD_TEMPLATE_VERSION,
  readDashboardTemplate,
} from '../shared/dashboard-template.js'
import { normalizeDashboardTimeRange } from '../shared/time-range.js'
import { fail, isObject } from './validation.js'

export {
  DASHBOARD_TEMPLATE_FORMAT,
  DASHBOARD_TEMPLATE_VERSION,
  readDashboardTemplate,
} from '../shared/dashboard-template.js'

function text(value, fallback = '') {
  return typeof value === 'string' ? value : fallback
}

function finiteCoordinate(value) {
  return value !== undefined && value !== null && Number.isFinite(Number(value))
}

/**
 * Build the sanitized, static template for one dashboard. Output is assembled
 * from an explicit allowlist: connection placeholders keep only non-secret
 * matching hints, reports keep only read-only SQL and chart configuration, and
 * local ids/timestamps never leave the host.
 */
export function buildDashboardTemplate({ dashboard, reports, connections, exportedAt = new Date().toISOString() }) {
  if (!isObject(dashboard)) fail('dashboard-invalid', '看板参数无效。', 400)
  const reportById = new Map((Array.isArray(reports) ? reports : []).map((report) => [report.id, report]))
  const connectionById = new Map((Array.isArray(connections) ? connections : []).map((item) => [item.id, item]))

  const orderedReports = []
  const seenReports = new Set()
  const widgetSeeds = []
  for (const raw of Array.isArray(dashboard.widgets) ? dashboard.widgets : []) {
    if (!isObject(raw)) continue
    const report = reportById.get(raw.reportId)
    if (!report) continue
    if (!seenReports.has(report.id)) {
      seenReports.add(report.id)
      orderedReports.push(report)
    }
    const size = clampWidgetDimensions(raw.w, raw.h, report.chartType)
    const seed = { id: `widget-${widgetSeeds.length + 1}`, reportId: report.id, w: size.w, h: size.h }
    if (finiteCoordinate(raw.x)) seed.x = Number(raw.x)
    if (finiteCoordinate(raw.y)) seed.y = Number(raw.y)
    widgetSeeds.push(seed)
  }
  const laidOut = resolveLayout(widgetSeeds)

  const reportTemplateIds = new Map()
  const connectionTemplateIds = new Map()
  const templateConnections = []
  const templateReports = []
  for (const report of orderedReports) {
    const connection = connectionById.get(report.connectionId)
    if (!connection) {
      fail('not-found', `报表「${report.name || report.id}」引用的数据连接不存在，无法导出模板。`, 404)
    }
    let placeholderId = connectionTemplateIds.get(connection.id)
    if (!placeholderId) {
      placeholderId = `connection-${templateConnections.length + 1}`
      connectionTemplateIds.set(connection.id, placeholderId)
      templateConnections.push({
        id: placeholderId,
        name: text(connection.name),
        kind: text(connection.kind),
        database: text(connection.database),
        superTable: text(connection.superTable),
      })
    }
    const templateId = `report-${templateReports.length + 1}`
    reportTemplateIds.set(report.id, templateId)
    templateReports.push({
      id: templateId,
      name: text(report.name),
      description: text(report.description),
      connectionId: placeholderId,
      sql: text(report.sql),
      chartType: text(report.chartType, 'line') || 'line',
      xField: text(report.xField),
      yFields: Array.isArray(report.yFields) ? report.yFields.filter((field) => typeof field === 'string') : [],
      gaugeMin: report.gaugeMin ?? 0,
      gaugeMax: report.gaugeMax ?? 100,
      gaugeWarn: report.gaugeWarn ?? null,
      gaugeDanger: report.gaugeDanger ?? null,
      unit: text(report.unit),
      seriesField: text(report.seriesField),
      severityField: text(report.severityField),
      messageField: text(report.messageField),
      stateField: text(report.stateField),
      histogramBins: report.histogramBins ?? 12,
    })
  }

  const widgets = laidOut.map((widget, index) => ({
    id: `widget-${index + 1}`,
    reportId: reportTemplateIds.get(widget.reportId),
    x: widget.x,
    y: widget.y,
    w: widget.w,
    h: widget.h,
  }))

  return {
    format: DASHBOARD_TEMPLATE_FORMAT,
    version: DASHBOARD_TEMPLATE_VERSION,
    readOnly: true,
    exportedAt,
    connections: templateConnections,
    reports: templateReports,
    dashboard: {
      name: text(dashboard.name),
      description: text(dashboard.description),
      theme: normalizeDashboardTheme(dashboard.theme),
      themeAccent: normalizeDashboardAccent(dashboard.themeAccent),
      themePalette: normalizeDashboardPalette(dashboard.themePalette),
      refreshIntervalSec: normalizeDashboardRefreshInterval(dashboard.refreshIntervalSec),
      timeRange: normalizeDashboardTimeRange(dashboard.timeRange),
      widgets,
    },
  }
}

/** Whitelist one parsed template report into a report-save draft bound to a local connection. */
export function templateReportDraft(report, connectionId) {
  return {
    name: report.name,
    description: report.description,
    connectionId,
    sql: report.sql,
    chartType: report.chartType,
    xField: report.xField,
    yFields: report.yFields,
    gaugeMin: report.gaugeMin,
    gaugeMax: report.gaugeMax,
    gaugeWarn: report.gaugeWarn,
    gaugeDanger: report.gaugeDanger,
    unit: report.unit,
    seriesField: report.seriesField,
    severityField: report.severityField,
    messageField: report.messageField,
    stateField: report.stateField,
    histogramBins: report.histogramBins,
  }
}

/** Whitelist one parsed template dashboard into a dashboard-save draft with mapped report ids. */
export function templateDashboardDraft(dashboard, reportIdsByTemplateId, nameOverride = '') {
  const name = typeof nameOverride === 'string' && nameOverride.trim() !== ''
    ? nameOverride.trim()
    : dashboard.name
  return {
    name,
    description: dashboard.description,
    theme: dashboard.theme,
    themeAccent: dashboard.themeAccent,
    themePalette: dashboard.themePalette,
    refreshIntervalSec: dashboard.refreshIntervalSec,
    timeRange: dashboard.timeRange,
    widgets: dashboard.widgets.map((widget) => ({
      id: widget.id || undefined,
      reportId: reportIdsByTemplateId.get(widget.reportId),
      x: widget.x,
      y: widget.y,
      w: widget.w,
      h: widget.h,
    })),
  }
}

/** User-facing message for a failed template structure parse. */
export function dashboardTemplateErrorMessage(result) {
  const ref = result && typeof result.ref === 'string' && result.ref !== '' ? `（${result.ref}）` : ''
  switch (result && result.code) {
    case 'template-json': return '模板不是有效的 JSON。'
    case 'template-format': return '这不是数据库工作台导出的看板模板（format 标识不匹配）。'
    case 'template-version': return '看板模板版本不受支持，请使用当前版本的数据库工作台导出的模板。'
    case 'template-too-large': return '看板模板内容超过允许的大小或数量上限。'
    case 'template-connection-missing': return `模板中的报表引用了不存在的连接占位符${ref}。`
    case 'template-report-missing': return `模板中的看板组件引用了不存在的报表${ref}。`
    default: return `看板模板结构无效${ref}。`
  }
}

/** Human-readable label for one connection placeholder in import errors. */
export function templatePlaceholderLabel(placeholder) {
  const name = typeof placeholder.name === 'string' && placeholder.name.trim() !== ''
    ? placeholder.name.trim()
    : placeholder.id
  const parts = [placeholder.kind, placeholder.database].filter(Boolean)
  if (placeholder.superTable) parts.push(placeholder.superTable)
  return parts.length > 0 ? `${name}（${parts.join(' · ')}）` : name
}
