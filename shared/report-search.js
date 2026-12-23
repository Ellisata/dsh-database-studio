/**
 * Report matching and ordering shared by the browser list views (reports page
 * and dashboard report drawer) and the agent-facing tools, so every entry
 * point searches the same fields the same way.
 */

const REPORT_SORT_MODES = Object.freeze(['recent', 'name'])

function searchTokens(query) {
  if (typeof query !== 'string') return []
  return query.trim().toLowerCase().split(/\s+/).filter(Boolean)
}

/** Lower-cased haystack built from the report and its optional connection. */
export function reportSearchText(report, connection) {
  return [
    report.name,
    report.description,
    report.sql,
    report.chartType,
    connection && connection.name,
    connection && connection.database,
  ]
    .filter((part) => typeof part === 'string' && part)
    .join('\n')
    .toLowerCase()
}

/**
 * Whether one report matches the query and facet filters. Query tokens are
 * AND-ed and matched case-insensitively against name, description, SQL,
 * chart type and connection name/database.
 */
export function matchesReport(report, options = {}) {
  if (!report || typeof report !== 'object') return false
  const { query = '', connectionId = '', chartType = '', connection } = options
  if (connectionId && report.connectionId !== connectionId) return false
  if (chartType && (report.chartType || 'line') !== chartType) return false
  const tokens = searchTokens(query)
  if (tokens.length === 0) return true
  const haystack = reportSearchText(report, connection)
  return tokens.every((token) => haystack.includes(token))
}

/** Filter reports by query and facets; accepts an optional connectionById Map. */
export function filterReports(reports, options = {}) {
  if (!Array.isArray(reports)) return []
  const { connectionById } = options
  return reports.filter((report) => matchesReport(report, {
    ...options,
    connection: connectionById && typeof connectionById.get === 'function'
      ? connectionById.get(report.connectionId)
      : options.connection,
  }))
}

/**
 * Return a sorted copy: `recent` (default) by last update, `name` by title,
 * or any other value to keep the stored order.
 */
export function sortReports(reports, mode = 'recent') {
  if (!Array.isArray(reports)) return []
  if (!REPORT_SORT_MODES.includes(mode)) return [...reports]
  if (mode === 'name') {
    return [...reports].sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')))
  }
  return [...reports].sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')))
}
