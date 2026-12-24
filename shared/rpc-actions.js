/**
 * Wire names shared by the browser and host RPC router. Keep this module
 * dependency-free so both runtimes can import it.
 */
export const RPC_CHANNEL = '/dsh-database-studio'
export const RPC_ENDPOINT = 'rpc'
export const RPC_ACTIONS = Object.freeze({
  STATE: 'state',
  CONNECTIONS_SAVE: 'connections.save',
  CONNECTIONS_DELETE: 'connections.delete',
  CONNECTIONS_TEST: 'connections.test',
  CONNECTIONS_TABLES: 'connections.tables',
  THING_SOURCES_SAVE: 'thingSources.save',
  THING_SOURCES_DELETE: 'thingSources.delete',
  THING_SOURCES_TEST: 'thingSources.test',
  THING_SOURCES_SYNC: 'thingSources.sync',
  DICTIONARIES_SAVE: 'dictionaries.save',
  DICTIONARIES_MANUAL_SAVE: 'dictionaries.manual.save',
  DICTIONARIES_MANUAL_DELETE: 'dictionaries.manual.delete',
  DICTIONARIES_DELETE: 'dictionaries.delete',
  REPORTS_SAVE: 'reports.save',
  REPORTS_DELETE: 'reports.delete',
  REPORTS_RUN: 'reports.run',
  REPORTS_PREVIEW: 'reports.preview',
  SUGGESTIONS_ACCEPT: 'suggestions.accept',
  SUGGESTIONS_DISMISS: 'suggestions.dismiss',
  SUGGESTIONS_CLEAR: 'suggestions.clear',
  DASHBOARDS_SAVE: 'dashboards.save',
  DASHBOARDS_DELETE: 'dashboards.delete',
  DASHBOARDS_EXPORT: 'dashboards.export',
  DASHBOARDS_IMPORT: 'dashboards.import',
  DASHBOARD_SUGGESTIONS_ACCEPT: 'dashboardSuggestions.accept',
  DASHBOARD_SUGGESTIONS_DISMISS: 'dashboardSuggestions.dismiss',
  DASHBOARD_SUGGESTIONS_CLEAR: 'dashboardSuggestions.clear',
})
