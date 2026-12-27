/**
 * Portable dashboard template format shared by host validation and the browser
 * preview. A template is a static, read-only delivery artifact: it carries
 * connection placeholders, read-only SQL, widget layout and presentation only.
 * Credentials, connection addresses, usernames and local record ids never
 * belong in this shape; parsing only reads the allowlisted fields below.
 *
 * Keep this module free of Node.js, React and DSH imports.
 */
export const DASHBOARD_TEMPLATE_FORMAT = 'dsh-database-studio.dashboard-template'
export const DASHBOARD_TEMPLATE_VERSION = 1
export const DASHBOARD_TEMPLATE_MAX_CONNECTIONS = 20
export const DASHBOARD_TEMPLATE_MAX_REPORTS = 50
export const DASHBOARD_TEMPLATE_MAX_WIDGETS = 50
export const DASHBOARD_TEMPLATE_MAX_TEXT = 1_000_000

const REPORT_TEXT_FIELDS = Object.freeze([
  ['description', 500],
  ['xField', 256],
  ['unit', 20],
  ['seriesField', 256],
  ['severityField', 256],
  ['messageField', 256],
  ['stateField', 256],
])
const REPORT_NUMBER_FIELDS = Object.freeze([
  'gaugeMin', 'gaugeMax', 'gaugeWarn', 'gaugeDanger', 'histogramBins',
])

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function optionalText(value, max) {
  return typeof value === 'string' ? value.trim().slice(0, max) : ''
}

function normalized(value) {
  return typeof value === 'string' ? value.trim().toLowerCase() : ''
}

/**
 * Validate and read a template received from a file, clipboard or RPC payload.
 * Accepts a JSON string or an already parsed object. Returns `{ ok, template }`
 * or `{ ok: false, code, ref? }` so both host and browser can map the failure
 * to their own message while sharing one structural policy.
 */
export function readDashboardTemplate(input) {
  let value = input
  if (typeof input === 'string') {
    if (input.length > DASHBOARD_TEMPLATE_MAX_TEXT) return { ok: false, code: 'template-too-large' }
    try {
      value = JSON.parse(input)
    } catch {
      return { ok: false, code: 'template-json' }
    }
  }
  if (!isRecord(value)) return { ok: false, code: 'template-shape' }
  if (value.format !== DASHBOARD_TEMPLATE_FORMAT) return { ok: false, code: 'template-format' }
  if (value.version !== DASHBOARD_TEMPLATE_VERSION) return { ok: false, code: 'template-version' }
  if (!Array.isArray(value.connections) || !Array.isArray(value.reports) || !isRecord(value.dashboard)) {
    return { ok: false, code: 'template-shape' }
  }
  const rawWidgets = value.dashboard.widgets
  if (!Array.isArray(rawWidgets)) return { ok: false, code: 'template-shape' }
  if (value.connections.length > DASHBOARD_TEMPLATE_MAX_CONNECTIONS
    || value.reports.length > DASHBOARD_TEMPLATE_MAX_REPORTS
    || rawWidgets.length > DASHBOARD_TEMPLATE_MAX_WIDGETS) {
    return { ok: false, code: 'template-too-large' }
  }

  const connections = []
  const connectionIds = new Set()
  for (const raw of value.connections) {
    if (!isRecord(raw) || typeof raw.id !== 'string' || raw.id.trim() === '') {
      return { ok: false, code: 'template-shape' }
    }
    const id = raw.id.trim()
    if (id.length > 100 || connectionIds.has(id)) return { ok: false, code: 'template-shape', ref: id }
    const kind = optionalText(raw.kind, 40)
    const database = optionalText(raw.database, 200)
    if (kind === '' || database === '') return { ok: false, code: 'template-shape', ref: id }
    connectionIds.add(id)
    // Only non-secret matching hints are read; url, username and credentials
    // are intentionally dropped even if a hand-edited file contains them.
    connections.push({
      id,
      name: optionalText(raw.name, 100),
      kind,
      database,
      superTable: optionalText(raw.superTable, 256),
    })
  }

  const reports = []
  const reportIds = new Set()
  for (const raw of value.reports) {
    if (!isRecord(raw) || typeof raw.id !== 'string' || raw.id.trim() === '') {
      return { ok: false, code: 'template-shape' }
    }
    const id = raw.id.trim()
    if (id.length > 100 || reportIds.has(id)) return { ok: false, code: 'template-shape', ref: id }
    const connectionId = optionalText(raw.connectionId, 100)
    if (!connectionIds.has(connectionId)) {
      return { ok: false, code: 'template-connection-missing', ref: connectionId || id }
    }
    if (typeof raw.name !== 'string' || typeof raw.sql !== 'string') {
      return { ok: false, code: 'template-shape', ref: id }
    }
    if (raw.chartType !== undefined && typeof raw.chartType !== 'string') {
      return { ok: false, code: 'template-shape', ref: id }
    }
    if (raw.yFields !== undefined
      && (!Array.isArray(raw.yFields) || raw.yFields.some((field) => typeof field !== 'string'))) {
      return { ok: false, code: 'template-shape', ref: id }
    }
    reportIds.add(id)
    const report = {
      id,
      name: raw.name.trim().slice(0, 100),
      connectionId,
      sql: raw.sql.slice(0, 20000),
      chartType: raw.chartType === undefined ? 'line' : raw.chartType,
      yFields: raw.yFields === undefined ? [] : raw.yFields.map((field) => field.slice(0, 256)),
    }
    for (const [field, max] of REPORT_TEXT_FIELDS) report[field] = optionalText(raw[field], max)
    for (const field of REPORT_NUMBER_FIELDS) {
      if (raw[field] === undefined) {
        report[field] = undefined
      } else if (raw[field] === null || typeof raw[field] === 'number' || typeof raw[field] === 'string') {
        report[field] = raw[field]
      } else {
        return { ok: false, code: 'template-shape', ref: id }
      }
    }
    reports.push(report)
  }

  const widgets = []
  const widgetIds = new Set()
  for (const raw of rawWidgets) {
    if (!isRecord(raw) || typeof raw.reportId !== 'string') return { ok: false, code: 'template-shape' }
    const reportId = raw.reportId.trim()
    if (!reportIds.has(reportId)) return { ok: false, code: 'template-report-missing', ref: reportId }
    let id = optionalText(raw.id, 100)
    if (id === '' || widgetIds.has(id)) id = ''
    else widgetIds.add(id)
    const widget = { id, reportId }
    for (const field of ['x', 'y', 'w', 'h']) {
      if (raw[field] === undefined) continue
      if (raw[field] === null) continue
      if (!Number.isFinite(Number(raw[field]))) {
        return { ok: false, code: 'template-shape', ref: reportId }
      }
      widget[field] = Number(raw[field])
    }
    widgets.push(widget)
  }

  const refreshIntervalSec = value.dashboard.refreshIntervalSec
  if (refreshIntervalSec !== undefined && refreshIntervalSec !== null
    && typeof refreshIntervalSec !== 'number' && typeof refreshIntervalSec !== 'string') {
    return { ok: false, code: 'template-shape' }
  }
  const timeRange = value.dashboard.timeRange
  if (timeRange !== undefined && timeRange !== null && typeof timeRange !== 'string') {
    return { ok: false, code: 'template-shape' }
  }
  return {
    ok: true,
    template: {
      format: DASHBOARD_TEMPLATE_FORMAT,
      version: DASHBOARD_TEMPLATE_VERSION,
      readOnly: true,
      connections,
      reports,
      dashboard: {
        name: optionalText(value.dashboard.name, 100),
        description: optionalText(value.dashboard.description, 500),
        theme: optionalText(value.dashboard.theme, 40) || 'classic',
        themeAccent: optionalText(value.dashboard.themeAccent, 40),
        themePalette: optionalText(value.dashboard.themePalette, 40),
        refreshIntervalSec: refreshIntervalSec ?? undefined,
        timeRange: timeRange ?? undefined,
        widgets,
      },
    },
  }
}

/**
 * Suggest local connections for each template connection placeholder. The
 * browser uses this to prefill the binding form; the user can still override
 * every row. Priority: kind + database + super table, kind + database,
 * kind + name, then the only local connection of that kind when unambiguous.
 */
export function suggestConnectionMapping(placeholders, connections) {
  const mapping = {}
  const list = Array.isArray(placeholders) ? placeholders : []
  const locals = (Array.isArray(connections) ? connections : [])
    .filter((connection) => connection && typeof connection.id === 'string')
  for (const placeholder of list) {
    if (!placeholder || typeof placeholder.id !== 'string') continue
    const id = placeholder.id.trim()
    if (id === '') continue
    const kind = normalized(placeholder.kind)
    const database = normalized(placeholder.database)
    const superTable = normalized(placeholder.superTable)
    const name = normalized(placeholder.name)
    const sameKind = locals.filter((connection) => normalized(connection.kind) === kind)
    const suggestion = sameKind.find((connection) => (
      normalized(connection.database) === database && normalized(connection.superTable) === superTable
    )) || sameKind.find((connection) => normalized(connection.database) === database)
      || (name === '' ? undefined : sameKind.find((connection) => normalized(connection.name) === name))
      || (sameKind.length === 1 ? sameKind[0] : undefined)
    mapping[id] = suggestion ? suggestion.id : ''
  }
  return mapping
}
