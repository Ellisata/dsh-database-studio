import { makeId } from './store.js'
import { validateReadOnlySql, validateTimeRange } from './adapters.js'
import { isChartType } from '../shared/chart-types.js'
import { DASHBOARD_DEFAULT_TIME_RANGE, expandTimeRangeSql } from '../shared/time-range.js'
import {
  fail,
  isObject,
  optionalFiniteNumber,
  optionalInteger,
  optionalText,
  requiredText,
} from './validation.js'

/**
 * Chart-specific fields are declared here rather than repeated as conditionals
 * in each service. The persisted shape remains stable for existing reports.
 */
export const REPORT_OPTION_SCHEMA = Object.freeze({
  gaugeRange: Object.freeze(['gaugeMin', 'gaugeMax', 'gaugeWarn', 'gaugeDanger', 'unit']),
  seriesField: Object.freeze(['seriesField']),
  histogramBins: Object.freeze(['histogramBins']),
  alarmFields: Object.freeze(['severityField', 'messageField']),
  stateField: Object.freeze(['stateField']),
})

/** Fields accepted by saveReport; agent tools forward this same list. */
export const REPORT_MUTABLE_FIELDS = Object.freeze([
  'connectionId', 'name', 'description', 'sql', 'chartType', 'xField', 'yFields',
  'gaugeMin', 'gaugeMax', 'gaugeWarn', 'gaugeDanger', 'unit',
  'seriesField', 'severityField', 'messageField', 'stateField', 'histogramBins',
])

export function normalizeReportDraft(input, existing, state) {
  if (!isObject(input)) fail('report-invalid', '报表参数无效。', 400)
  const name = requiredText(input.name ?? existing?.name, '报表名称', 100)
  const description = optionalText(input.description ?? existing?.description ?? '', '报表说明', 500)
  const connectionId = requiredText(input.connectionId ?? existing?.connectionId, '数据连接', 200)
  const connection = state.connections.find((item) => item.id === connectionId)
  if (!connection) fail('not-found', '所选的数据连接不存在，请重新选择。', 404)
  const rawSql = input.sql ?? existing?.sql
  if (typeof rawSql !== 'string' || rawSql.trim() === '') fail('report-invalid', '请填写查询 SQL。', 400)
  // Keep the authored SQL (with optional {{range}} / {{bucket}} macros) and
  // validate it after expanding the macros for a representative range, so the
  // read-only and time-range guardrails see the final query shape.
  const expandedSql = expandTimeRangeSql(rawSql, {
    kind: connection.kind,
    timeRange: DASHBOARD_DEFAULT_TIME_RANGE,
  })
  validateReadOnlySql(expandedSql, connection)
  // Saved reports run repeatedly on dashboards, so reject unbounded full scans
  // up front with the same guard used by query execution.
  validateTimeRange(expandedSql, connection)
  const sql = rawSql.trim()
  const requestedType = input.chartType ?? existing?.chartType ?? 'line'
  if (!isChartType(requestedType)) fail('report-invalid', '不支持的图表类型。', 400)
  const xField = optionalText(input.xField ?? existing?.xField ?? '', '横轴字段', 256)
  const yInput = input.yFields ?? existing?.yFields ?? []
  if (!Array.isArray(yInput)) fail('report-invalid', '数值字段必须是字符串列表。', 400)
  const yFields = []
  for (const entry of yInput) {
    if (typeof entry !== 'string') continue
    const value = entry.trim()
    if (value && !yFields.includes(value)) yFields.push(value.slice(0, 256))
    if (yFields.length >= 12) break
  }
  const gaugeMin = optionalFiniteNumber(
    input.gaugeMin !== undefined ? input.gaugeMin : existing?.gaugeMin,
    '仪表盘下限',
    0,
  )
  const gaugeMax = optionalFiniteNumber(
    input.gaugeMax !== undefined ? input.gaugeMax : existing?.gaugeMax,
    '仪表盘上限',
    100,
  )
  const gaugeWarn = optionalFiniteNumber(
    input.gaugeWarn !== undefined ? input.gaugeWarn : existing?.gaugeWarn,
    '预警阈值',
    null,
  )
  const gaugeDanger = optionalFiniteNumber(
    input.gaugeDanger !== undefined ? input.gaugeDanger : existing?.gaugeDanger,
    '告警阈值',
    null,
  )
  const unit = optionalText(input.unit ?? existing?.unit ?? '', '单位', 20)
  const seriesField = optionalText(input.seriesField ?? existing?.seriesField ?? '', '热力图行分类字段', 256)
  const severityField = optionalText(input.severityField ?? existing?.severityField ?? '', '告警级别字段', 256)
  const messageField = optionalText(input.messageField ?? existing?.messageField ?? '', '告警内容字段', 256)
  const stateField = optionalText(input.stateField ?? existing?.stateField ?? '', '状态字段', 256)
  const histogramBins = optionalInteger(
    input.histogramBins !== undefined ? input.histogramBins : existing?.histogramBins,
    '直方图分箱数量',
    12,
    3,
    40,
  )
  if ((requestedType === 'gauge' || requestedType === 'tank') && gaugeMax <= gaugeMin) {
    fail('report-invalid', '量程上限必须大于下限。', 400)
  }
  const now = new Date().toISOString()
  return {
    id: existing?.id || makeId('report'),
    name,
    description,
    connectionId,
    sql,
    chartType: requestedType,
    xField,
    yFields,
    gaugeMin,
    gaugeMax,
    gaugeWarn,
    gaugeDanger,
    unit,
    seriesField,
    severityField,
    messageField,
    stateField,
    histogramBins,
    createdAt: existing?.createdAt || now,
    updatedAt: now,
  }
}
