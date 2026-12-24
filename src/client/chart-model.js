export function isNumericType(type) {
  return /(int|uint|float|double|decimal|numeric|real|number)/i.test(String(type || ''))
}

export function looksLikeTimeName(name) {
  return /^(time|ts|timestamp|datetime|date|time_bucket|bucket|_time)$/i.test(String(name || ''))
    || /(_time|_ts|_timestamp|_at)$/i.test(String(name || ''))
}

export function isNumericColumn(column, rows, index) {
  if (!column) return false
  if (isNumericType(column.type)) return true
  if (column.type && /(bool|boolean|time|date|string|varchar|char|text|json|binary|geometry)/i.test(column.type)) return false
  let seen = 0
  for (let i = 0; i < Math.min(rows.length, 40); i += 1) {
    const value = rows[i][index]
    if (value === null || value === undefined) continue
    if (typeof value !== 'number' || !Number.isFinite(value)) return false
    seen += 1
  }
  return seen > 0
}

export function isTimeColumn(column, rows, index) {
  if (!column) return false
  if (/time|date|timestamp/i.test(column.type || '')) return true
  if (looksLikeTimeName(column.name)) return true
  for (let i = 0; i < Math.min(rows.length, 8); i += 1) {
    const value = rows[i][index]
    if (typeof value === 'string' && /[-:T]/.test(value) && Number.isFinite(Date.parse(value))) return true
  }
  return false
}

export function inferFields(columns, rows) {
  const cols = Array.isArray(columns) ? columns : []
  const data = Array.isArray(rows) ? rows : []
  let xIndex = cols.findIndex((column, index) => isTimeColumn(column, data, index))
  if (xIndex < 0) xIndex = 0
  const yFields = []
  for (let index = 0; index < cols.length; index += 1) {
    if (index === xIndex) continue
    if (isNumericColumn(cols[index], data, index)) yFields.push(cols[index].name)
  }
  return { xField: cols[xIndex] ? cols[xIndex].name : '', yFields }
}

export function resolveFields(columns, rows, xField, yFields) {
  const cols = Array.isArray(columns) ? columns : []
  const data = Array.isArray(rows) ? rows : []
  const auto = inferFields(cols, data)
  const indexByName = new Map(cols.map((column, index) => [column.name, index]))
  let xIndex = typeof xField === 'string' && indexByName.has(xField) ? indexByName.get(xField) : indexByName.get(auto.xField)
  if (xIndex === undefined || xIndex < 0) xIndex = cols.length > 0 ? 0 : -1
  let yNames = Array.isArray(yFields) ? yFields.filter((name) => indexByName.has(name)) : []
  if (yNames.length === 0) yNames = auto.yFields.filter((name) => indexByName.get(name) !== xIndex)
  let yIndices = yNames.map((name) => indexByName.get(name)).filter((index) => index !== undefined && index !== xIndex)
  if (yIndices.length === 0) {
    yIndices = auto.yFields.map((name) => indexByName.get(name)).filter((index) => index !== undefined && index !== xIndex)
  }
  return {
    xIndex: xIndex >= 0 ? xIndex : -1,
    yIndices,
    yNames: yIndices.map((index) => cols[index].name),
    auto,
  }
}

export function numericValue(value) {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null
  if (typeof value === 'string' && value.trim() !== '') {
    const number = Number(value)
    return Number.isFinite(number) ? number : null
  }
  return null
}

export function resolveScatterFields(columns, rows, xField, yFields) {
  const cols = Array.isArray(columns) ? columns : []
  const data = Array.isArray(rows) ? rows : []
  const indexByName = new Map(cols.map((column, index) => [column.name, index]))
  const numeric = (index) => index !== undefined && index >= 0 && index < cols.length
    && isNumericColumn(cols[index], data, index)
  let xIndex = typeof xField === 'string' && indexByName.has(xField) ? indexByName.get(xField) : -1
  if (!numeric(xIndex)) xIndex = cols.findIndex((column, index) => numeric(index))
  const yIndices = []
  if (Array.isArray(yFields)) {
    for (const name of yFields) {
      const index = indexByName.get(name)
      if (index !== undefined && index !== xIndex && numeric(index) && !yIndices.includes(index)) yIndices.push(index)
    }
  }
  if (yIndices.length === 0) {
    for (let index = 0; index < cols.length; index += 1) {
      if (index !== xIndex && numeric(index)) yIndices.push(index)
    }
  }
  return { xIndex: numeric(xIndex) ? xIndex : -1, yIndices, yNames: yIndices.map((index) => cols[index].name) }
}

export function resolveHeatmapFields(columns, rows, xField, yFields, seriesField) {
  const cols = Array.isArray(columns) ? columns : []
  const data = Array.isArray(rows) ? rows : []
  const auto = inferFields(cols, data)
  const indexByName = new Map(cols.map((column, index) => [column.name, index]))
  let xIndex = typeof xField === 'string' && indexByName.has(xField) ? indexByName.get(xField) : indexByName.get(auto.xField)
  if (xIndex === undefined) xIndex = cols.length > 0 ? 0 : -1
  const numeric = (index) => index >= 0 && index < cols.length && isNumericColumn(cols[index], data, index)
  let valueIndex = -1
  if (Array.isArray(yFields)) {
    for (const name of yFields) {
      const index = indexByName.get(name)
      if (index !== undefined && index !== xIndex && numeric(index)) { valueIndex = index; break }
    }
  }
  if (valueIndex < 0) {
    for (let index = 0; index < cols.length; index += 1) {
      if (index !== xIndex && numeric(index)) { valueIndex = index; break }
    }
  }
  const reserved = new Set([xIndex, valueIndex])
  let seriesIndex = typeof seriesField === 'string' && indexByName.has(seriesField) ? indexByName.get(seriesField) : -1
  if (seriesIndex < 0 || reserved.has(seriesIndex)) {
    seriesIndex = cols.findIndex((column, index) => (
      !reserved.has(index) && !isTimeColumn(column, data, index) && !numeric(index)
    ))
  }
  if (seriesIndex < 0) {
    seriesIndex = cols.findIndex((column, index) => !reserved.has(index) && !isTimeColumn(column, data, index))
  }
  return { xIndex, seriesIndex, valueIndex }
}

export function resolveHistogramField(columns, rows, yFields) {
  const cols = Array.isArray(columns) ? columns : []
  const data = Array.isArray(rows) ? rows : []
  const indexByName = new Map(cols.map((column, index) => [column.name, index]))
  if (Array.isArray(yFields)) {
    for (const name of yFields) {
      const index = indexByName.get(name)
      if (index !== undefined && isNumericColumn(cols[index], data, index)) return index
    }
  }
  return cols.findIndex((column, index) => isNumericColumn(column, data, index))
}

export function resolveAlarmFields(columns, rows, xField, severityField, messageField) {
  const cols = Array.isArray(columns) ? columns : []
  const data = Array.isArray(rows) ? rows : []
  const auto = inferFields(cols, data)
  const indexByName = new Map(cols.map((column, index) => [column.name, index]))
  let xIndex = typeof xField === 'string' && indexByName.has(xField) ? indexByName.get(xField) : indexByName.get(auto.xField)
  if (xIndex === undefined) xIndex = cols.length > 0 ? 0 : -1
  let severityIndex = typeof severityField === 'string' && indexByName.has(severityField) ? indexByName.get(severityField) : -1
  if (severityIndex === xIndex) severityIndex = -1
  if (severityIndex < 0) {
    severityIndex = cols.findIndex((column, index) => index !== xIndex && /(severity|level|priority|级别|等级|告警级别)/i.test(column.name || ''))
  }
  let messageIndex = typeof messageField === 'string' && indexByName.has(messageField) ? indexByName.get(messageField) : -1
  if (messageIndex === xIndex || messageIndex === severityIndex) messageIndex = -1
  if (messageIndex < 0) {
    messageIndex = cols.findIndex((column, index) => (
      index !== xIndex && index !== severityIndex
      && /(message|msg|description|desc|event|content|alarm.?name|告警内容|告警名称|消息|内容|描述)/i.test(column.name || '')
    ))
  }
  if (messageIndex < 0) {
    messageIndex = cols.findIndex((column, index) => (
      index !== xIndex && index !== severityIndex
      && !isNumericColumn(column, data, index) && !isTimeColumn(column, data, index)
    ))
  }
  return { xIndex, severityIndex, messageIndex }
}

export function resolveStateFields(columns, rows, xField, stateField) {
  const cols = Array.isArray(columns) ? columns : []
  const data = Array.isArray(rows) ? rows : []
  const auto = inferFields(cols, data)
  const indexByName = new Map(cols.map((column, index) => [column.name, index]))
  let xIndex = typeof xField === 'string' && indexByName.has(xField) ? indexByName.get(xField) : indexByName.get(auto.xField)
  if (xIndex === undefined) xIndex = cols.length > 0 ? 0 : -1
  let stateIndex = typeof stateField === 'string' && indexByName.has(stateField) ? indexByName.get(stateField) : -1
  if (stateIndex === xIndex) stateIndex = -1
  if (stateIndex < 0) {
    stateIndex = cols.findIndex((column, index) => index !== xIndex && /(state|status|状态|工况)/i.test(column.name || ''))
  }
  if (stateIndex < 0) {
    stateIndex = cols.findIndex((column, index) => (
      index !== xIndex && !isNumericColumn(column, data, index) && !isTimeColumn(column, data, index)
    ))
  }
  return { xIndex, stateIndex }
}

export function resolvePieFields(columns, rows, xField, yFields) {
  const cols = Array.isArray(columns) ? columns : []
  const data = Array.isArray(rows) ? rows : []
  const auto = inferFields(cols, data)
  const indexByName = new Map(cols.map((column, index) => [column.name, index]))
  let xIndex = typeof xField === 'string' && indexByName.has(xField) ? indexByName.get(xField) : -1
  if (xIndex < 0) {
    xIndex = cols.findIndex((column, index) => (
      !isNumericColumn(column, data, index) && !isTimeColumn(column, data, index)
    ))
  }
  if (xIndex < 0) xIndex = indexByName.has(auto.xField) ? indexByName.get(auto.xField) : (cols.length > 0 ? 0 : -1)
  let valueIndex = -1
  if (Array.isArray(yFields)) {
    for (const name of yFields) {
      const index = indexByName.get(name)
      if (index !== undefined && index !== xIndex && isNumericColumn(cols[index], data, index)) {
        valueIndex = index
        break
      }
    }
  }
  if (valueIndex < 0) {
    valueIndex = cols.findIndex((column, index) => index !== xIndex && isNumericColumn(column, data, index))
  }
  return { xIndex, valueIndex }
}

export const VALUE_FORMAT = new Intl.NumberFormat(undefined, { maximumFractionDigits: 4 })
export const COMPACT_FORMAT = new Intl.NumberFormat(undefined, { notation: 'compact', maximumFractionDigits: 1 })

export function formatValue(value) {
  if (value === null || value === undefined) return '—'
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return String(value)
    return VALUE_FORMAT.format(value)
  }
  if (typeof value === 'boolean') return value ? 'true' : 'false'
  return String(value)
}

export function formatAxisNumber(value) {
  if (!Number.isFinite(value)) return ''
  if (Math.abs(value) < 1e-12) return '0'
  if (Math.abs(value) >= 10000 || (Math.abs(value) > 0 && Math.abs(value) < 0.01)) return COMPACT_FORMAT.format(value)
  return VALUE_FORMAT.format(value)
}

export function shortText(value, max = 14) {
  const text = String(value === null || value === undefined ? '—' : value)
  return text.length > max ? `${text.slice(0, max - 1)}…` : text
}

export function makeXContext(column, rows, index) {
  const raw = rows.map((row) => row[index])
  const timeLike = isTimeColumn(column, rows, index)
  if (timeLike) {
    const parsed = raw.map((value) => {
      if (typeof value === 'string') return Date.parse(value)
      if (typeof value === 'number') return Number.isFinite(value) ? value : NaN
      return NaN
    })
    if (parsed.length > 0 && parsed.every((value) => Number.isFinite(value))) {
      const span = Math.max(...parsed) - Math.min(...parsed)
      return { kind: 'time', values: parsed, raw, span }
    }
  }
  const numeric = raw.every((value) => value === null || value === undefined || (typeof value === 'number' && Number.isFinite(value)))
  if (numeric && raw.some((value) => typeof value === 'number')) {
    return { kind: 'number', values: raw.map((value) => (typeof value === 'number' ? value : null)), raw }
  }
  return { kind: 'category', values: raw.map((_, rowIndex) => rowIndex), raw }
}

export function formatXValue(value, context) {
  if (value === null || value === undefined) return '—'
  if (context && context.kind === 'time') {
    const date = new Date(value)
    if (!Number.isFinite(date.getTime())) return '—'
    const span = context.span || 0
    if (span >= 2 * 24 * 3600 * 1000) return date.toLocaleDateString(undefined, { month: '2-digit', day: '2-digit' })
    if (span >= 12 * 3600 * 1000) return date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
    return date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', second: '2-digit' })
  }
  if (typeof value === 'number') return formatAxisNumber(value)
  return shortText(value, 16)
}

export function formatFullX(value, context) {
  if (context && context.kind === 'time' && Number.isFinite(Number(value))) {
    return new Date(Number(value)).toLocaleString()
  }
  return formatValue(value)
}

export const GAUGE_ARC_PATH = 'M 27.48 92.53 A 46 46 0 1 1 92.53 92.53'

/** Classify an alarm severity label into a presentation tone. */
export function alarmTone(value) {
  const text = String(value === null || value === undefined ? '' : value).trim().toLowerCase()
  if (/(critical|fatal|emergency|severe|alarm|error|danger|high|严重|紧急|告警|报警|故障|异常)/i.test(text)) return 'danger'
  if (/(warn|warning|medium|minor|caution|预警|警告|提醒|一般)/i.test(text)) return 'warn'
  if (/(info|notice|normal|ok|good|resolved|clear|low|提示|信息|正常|恢复|已处理|低)/i.test(text)) return 'info'
  return 'neutral'
}

/** Classify a device/process state label into a presentation tone. */
export function stateTone(value) {
  const text = String(value === null || value === undefined ? '' : value).trim().toLowerCase()
  if (/(fault|fail|error|alarm|critical|danger|紧急|故障|异常|告警|报警)/i.test(text)) return 'danger'
  if (/(warn|alert|maintenance|检修|维护|预警|警告|离线|offline|暂停)/i.test(text)) return 'warn'
  if (/(run|normal|active|online|ok|good|运行|正常|在线|生产|开启|启动)/i.test(text)) return 'success'
  if (/(idle|standby|ready|wait|待机|空闲|就绪|stop|停机|停止|off)/i.test(text)) return 'info'
  return 'neutral'
}

/** Human-readable duration for state-timeline segments. */
export function formatDurationText(ms) {
  if (!Number.isFinite(ms) || ms < 0) return '—'
  const seconds = ms / 1000
  if (seconds < 60) return `${formatAxisNumber(seconds)} s`
  const minutes = seconds / 60
  if (minutes < 60) return `${Math.floor(minutes)}m ${Math.round((minutes - Math.floor(minutes)) * 60)}s`
  const hours = minutes / 60
  if (hours < 24) return `${Math.floor(hours)}h ${Math.round((hours - Math.floor(hours)) * 60)}m`
  const days = hours / 24
  return `${Math.floor(days)}d ${Math.round((days - Math.floor(days)) * 24)}h`
}

/** Nice histogram Y-axis step (1/2/5 × 10^n) for a maximum bin count. */
export function histogramStep(maxCount) {
  const raw = Math.max(1, maxCount / 4)
  const magnitude = 10 ** Math.floor(Math.log10(raw))
  for (const factor of [1, 2, 5, 10]) {
    const candidate = factor * magnitude
    if (candidate >= raw) return candidate
  }
  return raw
}

/** SVG arc path for one pie/donut slice. */
export function pieSlicePath(cx, cy, outerRadius, innerRadius, startAngle, endAngle) {
  const point = (radius, angle) => `${(cx + radius * Math.cos(angle)).toFixed(2)} ${(cy + radius * Math.sin(angle)).toFixed(2)}`
  const sweep = endAngle - startAngle
  const largeArc = sweep > Math.PI ? 1 : 0
  if (innerRadius <= 0) {
    return `M ${cx.toFixed(2)} ${cy.toFixed(2)} L ${point(outerRadius, startAngle)} A ${outerRadius.toFixed(2)} ${outerRadius.toFixed(2)} 0 ${largeArc} 1 ${point(outerRadius, endAngle)} Z`
  }
  return `M ${point(outerRadius, startAngle)} A ${outerRadius.toFixed(2)} ${outerRadius.toFixed(2)} 0 ${largeArc} 1 ${point(outerRadius, endAngle)} L ${point(innerRadius, endAngle)} A ${innerRadius.toFixed(2)} ${innerRadius.toFixed(2)} 0 ${largeArc} 0 ${point(innerRadius, startAngle)} Z`
}

/** Pair a property column with the closest translated model column. */
function nearestModelIndex(modelIndexes, propertyIndex) {
  let best = -1
  let bestDistance = Infinity
  for (const modelIndex of modelIndexes) {
    const distance = Math.abs(modelIndex - propertyIndex)
    if (distance < bestDistance) {
      best = modelIndex
      bestDistance = distance
    }
  }
  return best
}

function labelColumnIndexes(label, columns) {
  const configured = label && label.columns && typeof label.columns === 'object' ? label.columns : null
  const valid = (value) => (Array.isArray(value)
    ? value.filter((index) => Number.isInteger(index) && index >= 0 && index < columns.length)
    : null)
  let modelIndexes = configured ? valid(configured.model) : null
  let propertyIndexes = configured ? valid(configured.property) : null
  if (modelIndexes === null && propertyIndexes === null) {
    // Backward compatible with labels produced before columns were configurable.
    modelIndexes = []
    propertyIndexes = []
    columns.forEach((column, index) => {
      const name = String(column?.name || '').toLowerCase()
      if (name === 'thing_model_code') modelIndexes.push(index)
      else if (name === 'property_code') propertyIndexes.push(index)
    })
  }
  return { modelIndexes: modelIndexes || [], propertyIndexes: propertyIndexes || [] }
}

/** Replace known model/property codes in a result with their dictionary labels. */
export function applyDictionaryLabels(result) {
  if (!result || !Array.isArray(result.columns) || !Array.isArray(result.rows) || !result.labels) return result
  const label = result.labels
  const { modelIndexes, propertyIndexes } = labelColumnIndexes(label, result.columns)
  if (modelIndexes.length === 0 && propertyIndexes.length === 0) return result
  const modelNames = new Map(Array.isArray(label.models) ? label.models : [])
  const propertyNames = new Map((Array.isArray(label.properties) ? label.properties : [])
    .map((entry) => [`${entry[0]}\u0000${entry[1]}`, entry[2]]))
  const globalProperties = new Map(Array.isArray(label.globalProperties) ? label.globalProperties : [])
  let changed = false
  const rows = result.rows.map((row) => {
    if (!Array.isArray(row)) return row
    let next = row
    const copy = () => { if (next === row) next = row.slice() }
    for (const modelIndex of modelIndexes) {
      const rawModel = row[modelIndex]
      if (typeof rawModel === 'string' && modelNames.has(rawModel)) {
        copy()
        next[modelIndex] = modelNames.get(rawModel)
        changed = true
      }
    }
    for (const propertyIndex of propertyIndexes) {
      const rawProperty = row[propertyIndex]
      if (typeof rawProperty !== 'string') continue
      const modelIndex = nearestModelIndex(modelIndexes, propertyIndex)
      const rawModel = modelIndex >= 0 ? row[modelIndex] : undefined
      let name
      if (typeof rawModel === 'string') name = propertyNames.get(`${rawModel}\u0000${rawProperty}`)
      if (name === undefined) name = globalProperties.get(rawProperty)
      if (name !== undefined) {
        copy()
        next[propertyIndex] = name
        changed = true
      }
    }
    return next
  })
  return changed ? { ...result, rows, rawRows: result.rows } : result
}
