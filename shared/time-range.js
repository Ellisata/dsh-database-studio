/**
 * Dashboard time-range policy shared by host validation, query expansion and
 * the browser dashboard UI. Keep this module free of Node.js, React and DSH
 * imports.
 *
 * Reports opt in by writing the controlled macros `{{range}}` and
 * `{{bucket}}` in their SQL. The host expands them for the bound connection's
 * engine and the dashboard's configured range before the read-only and
 * time-range guardrails run; any other placeholder is still rejected.
 */
export const DASHBOARD_TIME_RANGE_OPTIONS = Object.freeze(['1h', '6h', '24h', '7d', '30d'])
export const DASHBOARD_DEFAULT_TIME_RANGE = '24h'
export const DASHBOARD_TIME_RANGE_MACROS = Object.freeze(['range', 'bucket'])

const RANGE_SPECS = Object.freeze({
  '1h': Object.freeze({
    tdengine: '1h', tdengineBucket: '1m',
    influxdb3: "INTERVAL '1 hour'", influxdb3Bucket: "INTERVAL '1 minute'",
  }),
  '6h': Object.freeze({
    tdengine: '6h', tdengineBucket: '5m',
    influxdb3: "INTERVAL '6 hours'", influxdb3Bucket: "INTERVAL '5 minutes'",
  }),
  '24h': Object.freeze({
    tdengine: '24h', tdengineBucket: '1h',
    influxdb3: "INTERVAL '24 hours'", influxdb3Bucket: "INTERVAL '1 hour'",
  }),
  '7d': Object.freeze({
    tdengine: '7d', tdengineBucket: '6h',
    influxdb3: "INTERVAL '7 days'", influxdb3Bucket: "INTERVAL '6 hours'",
  }),
  '30d': Object.freeze({
    tdengine: '30d', tdengineBucket: '1d',
    influxdb3: "INTERVAL '30 days'", influxdb3Bucket: "INTERVAL '1 day'",
  }),
})

/** Accept only the presets offered by the dashboard editor; anything else falls back. */
export function normalizeDashboardTimeRange(value, fallback = DASHBOARD_DEFAULT_TIME_RANGE) {
  const key = typeof value === 'string' ? value.trim().toLowerCase() : ''
  return Object.prototype.hasOwnProperty.call(RANGE_SPECS, key) ? key : fallback
}

function rangeSpec(range) {
  return RANGE_SPECS[normalizeDashboardTimeRange(range)]
}

/**
 * Engine-native relative start expression for `{{range}}`, e.g. TDengine
 * `NOW() - 24h` or InfluxDB 3 `now() - INTERVAL '24 hours'`.
 */
export function timeRangeStartExpression(kind, range) {
  const spec = rangeSpec(range)
  if (kind === 'tdengine') return `NOW() - ${spec.tdengine}`
  if (kind === 'influxdb3') return `now() - ${spec.influxdb3}`
  return ''
}

/**
 * Engine-native bucket width for `{{bucket}}`: TDengine uses it inside
 * `INTERVAL({{bucket}})`, InfluxDB 3 inside `date_bin({{bucket}}, time)`.
 */
export function timeRangeBucketExpression(kind, range) {
  const spec = rangeSpec(range)
  if (kind === 'tdengine') return spec.tdengineBucket
  if (kind === 'influxdb3') return spec.influxdb3Bucket
  return ''
}

/** Lowercase macro name when the text between `{{` and `}}` is a supported macro. */
export function timeRangeMacroName(inner) {
  if (typeof inner !== 'string') return ''
  const name = inner.trim().toLowerCase()
  return DASHBOARD_TIME_RANGE_MACROS.includes(name) ? name : ''
}

function skipQuoted(sql, start, quote) {
  let i = start + 1
  while (i < sql.length) {
    if (sql[i] === '\\') {
      i += 2
      continue
    }
    if (sql[i] === quote) {
      if (sql[i + 1] === quote) {
        i += 2
        continue
      }
      return i + 1
    }
    i += 1
  }
  return sql.length
}

function skipDollarQuoted(sql, start) {
  const match = /^\$(?:[A-Za-z_][A-Za-z0-9_]*)?\$/.exec(sql.slice(start))
  if (!match) return -1
  const close = sql.indexOf(match[0], start + match[0].length)
  return close < 0 ? sql.length : close + match[0].length
}

/**
 * Replace supported `{{range}}` / `{{bucket}}` macros outside strings and
 * comments. Unknown macros are left untouched so validation can reject them.
 */
export function expandTimeRangeSql(sql, { kind, timeRange } = {}) {
  if (typeof sql !== 'string' || sql === '') return typeof sql === 'string' ? sql : ''
  const range = normalizeDashboardTimeRange(timeRange)
  const start = timeRangeStartExpression(kind, range)
  const bucket = timeRangeBucketExpression(kind, range)
  if (!start && !bucket) return sql
  let output = ''
  let i = 0
  while (i < sql.length) {
    const ch = sql[i]
    const next = sql[i + 1]
    if (ch === "'" || ch === '"' || ch === '`') {
      const end = skipQuoted(sql, i, ch)
      output += sql.slice(i, end)
      i = end
      continue
    }
    if (ch === '-' && next === '-') {
      let end = sql.indexOf('\n', i + 2)
      if (end < 0) end = sql.length
      output += sql.slice(i, end)
      i = end
      continue
    }
    if (ch === '#') {
      let end = sql.indexOf('\n', i + 1)
      if (end < 0) end = sql.length
      output += sql.slice(i, end)
      i = end
      continue
    }
    if (ch === '/' && next === '*') {
      const close = sql.indexOf('*/', i + 2)
      const end = close < 0 ? sql.length : close + 2
      output += sql.slice(i, end)
      i = end
      continue
    }
    if (ch === '$') {
      const end = skipDollarQuoted(sql, i)
      if (end > 0) {
        output += sql.slice(i, end)
        i = end
        continue
      }
    }
    if (ch === '{' && next === '{') {
      const close = sql.indexOf('}}', i + 2)
      if (close >= 0) {
        const name = timeRangeMacroName(sql.slice(i + 2, close))
        if (name === 'range') {
          output += start
          i = close + 2
          continue
        }
        if (name === 'bucket') {
          output += bucket
          i = close + 2
          continue
        }
      }
    }
    output += ch
    i += 1
  }
  return output
}
