import {
  DEFAULT_TIMEOUT_MS,
  MAX_QUERY_ROWS,
  describeSource,
} from './adapters.js'
import { ConnectionRepository } from './connections.js'
import { ConnectionService } from './connection-service.js'
import { QueryService } from './query-service.js'
import { ReportService } from './report-service.js'
import { DashboardService } from './dashboard-service.js'
import { ThingSourceService } from './thing-source-service.js'
import { dictionaryColumnsOrDefaults, dictionaryManualOrDefaults } from './thing-models.js'
import { attachDictionaryLabels } from './dictionary-labels.js'
import { hydrateDashboardsForClient } from './dashboard-model.js'
import {
  DASHBOARD_DEFAULT_ACCENT,
  DASHBOARD_SERIES_PALETTES,
  DASHBOARD_THEME_PRESETS,
  DASHBOARD_COCKPIT_THEMES,
} from '../shared/dashboard-policy.js'
import { normalizeDashboardTimeRange } from '../shared/time-range.js'
import { filterReports, sortReports } from '../shared/report-search.js'
import { fail, isObject } from './validation.js'
import { RPC_ACTIONS } from '../shared/rpc-actions.js'
import { diagnosticsFor } from '../diagnostics.js'

export {
  DASHBOARD_COCKPIT_THEMES,
  DASHBOARD_DEFAULT_ACCENT,
  DASHBOARD_REFRESH_INTERVAL_OPTIONS,
  DASHBOARD_SERIES_PALETTES,
  DASHBOARD_THEME_PRESETS,
  normalizeDashboardAccent,
  normalizeDashboardPalette,
  normalizeDashboardRefreshInterval,
} from '../shared/dashboard-policy.js'
export {
  DASHBOARD_DEFAULT_TIME_RANGE,
  DASHBOARD_TIME_RANGE_OPTIONS,
  normalizeDashboardTimeRange,
} from '../shared/time-range.js'

/**
 * Application facade used by both the browser RPC and agent tools.
 *
 * Domain operations live in focused services; this class only composes them,
 * exposes agent-facing methods and keeps the small routing surface stable.
 */
export class StudioService {
  constructor({ store, credentials, timeoutMs = DEFAULT_TIMEOUT_MS, queryLimit = 4, diagnostics }) {
    this.store = store
    this.credentials = credentials
    this.timeoutMs = timeoutMs
    this.diagnostics = diagnostics ?? diagnosticsFor(this)
    this.connections = new ConnectionRepository({ store, credentials, diagnostics: this.diagnostics })
    this.connectionService = new ConnectionService({
      store,
      credentials,
      repository: this.connections,
      diagnostics: this.diagnostics,
    })
    this.queryService = new QueryService({
      store,
      connections: this.connections,
      timeoutMs,
      queryLimit,
      host: this,
    })
    this.queries = this.queryService.coordinator
    this.reportService = new ReportService({ store })
    this.dashboardService = new DashboardService({ store })
    this.thingSourceService = new ThingSourceService({ store, credentials, diagnostics: this.diagnostics })
  }

  async readSecret(id) {
    return this.connections.readSecret(id)
  }

  hasStoredSecret(connection, secret) {
    return this.connections.hasStoredSecret(connection, secret)
  }

  async publicConnection(connection) {
    return this.connections.publicConnection(connection)
  }

  // ---- Connection domain ----------------------------------------------------

  normalizeConnectionDraft(input, existing, options = {}) {
    return this.connectionService.normalizeDraft(input, existing, options)
  }

  saveConnection(input) {
    return this.connectionService.save(input)
  }

  deleteConnection(input) {
    return this.connectionService.delete(input)
  }

  testConnection(input, options = {}) {
    return this.connectionService.test(input, options)
  }

  /**
   * List the tables visible to one connection for the report-advisor scope
   * picker. TDengine lists the database's super tables (and reports the
   * optional default super table); InfluxDB 3 lists iox user tables with the
   * same bounded query db_describe uses.
   */
  async connectionTables(input, options = {}) {
    if (!isObject(input)) fail('invalid-input', '请求参数无效。', 400)
    const connectionId = typeof input.connectionId === 'string' ? input.connectionId : ''
    if (!connectionId) fail('invalid-input', '请选择数据连接。', 400)
    const connection = await this.store.view((state) => (
      state.connections.find((item) => item.id === connectionId) || null
    ))
    if (!connection) fail('not-found', '所选的数据连接不存在。', 404)
    const secret = await this.readSecret(connection.id)
    // A listing always passes an explicit table scope so a configured TDengine
    // default super table cannot collapse the picker down to one table.
    const described = await describeSource(connection, secret, '', {
      signal: options.signal,
      timeoutMs: this.timeoutMs,
      listTables: true,
    })
    return {
      connectionId,
      kind: described.kind,
      database: described.database,
      superTable: connection.superTable || '',
      tables: described.tables || [],
      tableCount: described.tableCount || 0,
      truncated: Boolean(described.truncated),
    }
  }

  // ---- Thing models and dictionaries ---------------------------------------

  async readThingSourceApiKey(id) {
    return this.thingSourceService.readApiKey(id)
  }

  publicThingSourceWith(source, hasApiKey) {
    return this.thingSourceService.publicWith(source, hasApiKey)
  }

  publicThingSource(source) {
    return this.thingSourceService.publicSource(source)
  }

  saveThingSource(input) {
    return this.thingSourceService.save(input)
  }

  deleteThingSource(input) {
    return this.thingSourceService.delete(input)
  }

  testThingSource(input, options = {}) {
    return this.thingSourceService.test(input, options)
  }

  syncThingModels(input, options = {}) {
    return this.thingSourceService.sync(input, options)
  }

  saveDictionaryColumns(input) {
    return this.thingSourceService.saveDictionaryColumns(input)
  }

  saveDictionaryManualEntry(input) {
    return this.thingSourceService.saveManualEntry(input)
  }

  deleteDictionaryManualEntry(input) {
    return this.thingSourceService.deleteManualEntry(input)
  }

  deleteDictionary(input) {
    return this.thingSourceService.deleteDictionary(input)
  }

  // ---- Reports, dashboards and queries --------------------------------------

  normalizeReportDraft(input, existing, state) {
    return this.reportService.normalizeReportDraft(input, existing, state)
  }

  saveReport(input) {
    return this.reportService.save(input)
  }

  deleteReport(input) {
    return this.reportService.delete(input)
  }

  proposeReportSuggestion(input) {
    return this.reportService.propose(input)
  }

  acceptReportSuggestion(input) {
    return this.reportService.acceptSuggestion(input)
  }

  dismissReportSuggestion(input) {
    return this.reportService.dismissSuggestion(input)
  }

  clearReportSuggestions(input) {
    return this.reportService.clearSuggestions(input)
  }

  dictionaryLabelsForResult(state, connectionId, result) {
    return attachDictionaryLabels(
      state.dictionaries.find((item) => item.connectionId === connectionId),
      result,
    )
  }

  executeSharedQuery(connection, secret, sql, options) {
    return this.queryService.executeSharedQuery(connection, secret, sql, options)
  }

  runReport(input, options = {}) {
    return this.queryService.runReport(input, options)
  }

  previewQuery(input, options = {}) {
    return this.queryService.previewQuery(input, options)
  }

  normalizeDashboardDraft(input, existing, state) {
    return this.dashboardService.normalizeDashboardDraft(input, existing, state)
  }

  saveDashboard(input) {
    return this.dashboardService.save(input)
  }

  deleteDashboard(input) {
    return this.dashboardService.delete(input)
  }

  exportDashboard(input) {
    return this.dashboardService.exportTemplate(input)
  }

  importDashboard(input) {
    return this.dashboardService.importTemplate(input)
  }

  proposeDashboardSuggestion(input) {
    return this.dashboardService.propose(input)
  }

  acceptDashboardSuggestion(input) {
    return this.dashboardService.acceptSuggestion(input)
  }

  dismissDashboardSuggestion(input) {
    return this.dashboardService.dismissSuggestion(input)
  }

  clearDashboardSuggestions() {
    return this.dashboardService.clearSuggestions()
  }

  /** Return the complete state safe to send to the browser. */
  async state() {
    await this.connections.ensureReconciled()
    await this.thingSourceService.ensureReconciled()
    // Read-only view: entities are frozen and only projected into new arrays;
    // the RPC response is serialized, so cloning the whole state is unnecessary.
    const state = await this.store.view((snapshot) => snapshot)
    const connections = await Promise.all(state.connections.map((connection) => this.publicConnection(connection)))
    const thingSources = await Promise.all(state.thingSources.map((source) => this.publicThingSource(source)))
    const connectionIds = new Set(state.connections.map((connection) => connection.id))
    const reportIds = new Set(state.reports.map((report) => report.id))
    return {
      connections,
      thingSources,
      dictionaries: state.dictionaries
        .filter((dictionary) => connectionIds.has(dictionary.connectionId))
        .map((dictionary) => ({
          ...dictionary,
          columns: dictionaryColumnsOrDefaults(dictionary),
          manual: dictionaryManualOrDefaults(dictionary),
        })),
      reports: [...state.reports],
      suggestions: state.suggestions.filter((suggestion) => connectionIds.has(suggestion.connectionId)),
      dashboardSuggestions: state.dashboardSuggestions.filter((suggestion) => (
        Array.isArray(suggestion.widgets)
        && suggestion.widgets.length > 0
        && suggestion.widgets.every((widget) => reportIds.has(widget.reportId))
      )),
      dashboards: hydrateDashboardsForClient(state.dashboards, this.diagnostics),
      themeOptions: {
        defaultAccent: DASHBOARD_DEFAULT_ACCENT,
        palettes: DASHBOARD_SERIES_PALETTES,
        presets: DASHBOARD_THEME_PRESETS,
        cockpitThemes: DASHBOARD_COCKPIT_THEMES,
      },
      limits: { maxRows: MAX_QUERY_ROWS },
    }
  }

  /** Route one browser request action to the application services. */
  async rpc(action, payload, options = {}) {
    if (typeof action !== 'string' || action === '') fail('invalid-action', '缺少操作名称。', 400)
    switch (action) {
      case RPC_ACTIONS.STATE: return this.state()
      case RPC_ACTIONS.CONNECTIONS_SAVE: return this.saveConnection(payload)
      case RPC_ACTIONS.CONNECTIONS_DELETE: return this.deleteConnection(payload)
      case RPC_ACTIONS.CONNECTIONS_TEST: return this.testConnection(payload, options)
      case RPC_ACTIONS.CONNECTIONS_TABLES: return this.connectionTables(payload, options)
      case RPC_ACTIONS.THING_SOURCES_SAVE: return this.saveThingSource(payload)
      case RPC_ACTIONS.THING_SOURCES_DELETE: return this.deleteThingSource(payload)
      case RPC_ACTIONS.THING_SOURCES_TEST: return this.testThingSource(payload, options)
      case RPC_ACTIONS.THING_SOURCES_SYNC: return this.syncThingModels(payload, options)
      case RPC_ACTIONS.DICTIONARIES_SAVE: return this.saveDictionaryColumns(payload)
      case RPC_ACTIONS.DICTIONARIES_MANUAL_SAVE: return this.saveDictionaryManualEntry(payload)
      case RPC_ACTIONS.DICTIONARIES_MANUAL_DELETE: return this.deleteDictionaryManualEntry(payload)
      case RPC_ACTIONS.DICTIONARIES_DELETE: return this.deleteDictionary(payload)
      case RPC_ACTIONS.REPORTS_SAVE: return this.saveReport(payload)
      case RPC_ACTIONS.REPORTS_DELETE: return this.deleteReport(payload)
      case RPC_ACTIONS.REPORTS_RUN: return this.runReport(payload, options)
      case RPC_ACTIONS.REPORTS_PREVIEW: return this.previewQuery(payload, options)
      case RPC_ACTIONS.SUGGESTIONS_ACCEPT: return this.acceptReportSuggestion(payload)
      case RPC_ACTIONS.SUGGESTIONS_DISMISS: return this.dismissReportSuggestion(payload)
      case RPC_ACTIONS.SUGGESTIONS_CLEAR: return this.clearReportSuggestions(payload)
      case RPC_ACTIONS.DASHBOARDS_SAVE: return this.saveDashboard(payload)
      case RPC_ACTIONS.DASHBOARDS_DELETE: return this.deleteDashboard(payload)
      case RPC_ACTIONS.DASHBOARDS_EXPORT: return this.exportDashboard(payload)
      case RPC_ACTIONS.DASHBOARDS_IMPORT: return this.importDashboard(payload)
      case RPC_ACTIONS.DASHBOARD_SUGGESTIONS_ACCEPT: return this.acceptDashboardSuggestion(payload)
      case RPC_ACTIONS.DASHBOARD_SUGGESTIONS_DISMISS: return this.dismissDashboardSuggestion(payload)
      case RPC_ACTIONS.DASHBOARD_SUGGESTIONS_CLEAR: return this.clearDashboardSuggestions(payload)
      default: fail('invalid-action', `未知操作：${action}`, 404)
    }
  }

  // ---- Agent-facing methods -------------------------------------------------

  async listConnectionsForAgent() {
    await this.connections.ensureReconciled()
    await this.thingSourceService.ensureReconciled()
    const connections = await this.store.view((state) => state.connections.map((connection) => ({
      id: connection.id,
      name: connection.name,
      kind: connection.kind,
      database: connection.database,
      superTable: connection.superTable || '',
    })))
    return { connections }
  }

  async getConnectionAndSecret(connectionId) {
    if (typeof connectionId !== 'string' || connectionId === '') {
      fail('not-found', '请提供有效的 connectionId。可先调用 db_list_connections。', 400)
    }
    const connection = await this.store.view((state) => (
      state.connections.find((item) => item.id === connectionId) || null
    ))
    if (!connection) {
      fail('not-found', `未找到连接「${connectionId}」。请先调用 db_list_connections 查看可用连接。`, 404)
    }
    const secret = await this.readSecret(connection.id)
    return { connection, secret }
  }

  async describeForAgent(connectionId, table, options = {}) {
    const { connection, secret } = await this.getConnectionAndSecret(connectionId)
    const result = await describeSource(connection, secret, table, {
      signal: options.signal,
      timeoutMs: this.timeoutMs,
    })
    return {
      connectionId,
      connectionName: connection.name,
      ...result,
    }
  }

  async listReportsForAgent(input = {}) {
    const args = input && typeof input === 'object' ? input : {}
    const query = typeof args.query === 'string' ? args.query : ''
    const connectionId = typeof args.connectionId === 'string' ? args.connectionId : ''
    const chartType = typeof args.chartType === 'string' ? args.chartType : ''
    const requestedLimit = Number.isFinite(Number(args.limit)) ? Math.floor(Number(args.limit)) : 20
    const limit = Math.max(1, Math.min(50, requestedLimit))
    const state = await this.store.view((draft) => ({ reports: draft.reports, connections: draft.connections }))
    const connectionById = new Map(state.connections.map((connection) => [connection.id, connection]))
    const matched = sortReports(filterReports(state.reports, { query, connectionId, chartType, connectionById }))
    const reports = matched.slice(0, limit).map((report) => ({
      id: report.id,
      name: report.name,
      description: report.description || '',
      connectionId: report.connectionId,
      connectionName: connectionById.get(report.connectionId)?.name || '',
      chartType: report.chartType || 'line',
      updatedAt: report.updatedAt || '',
    }))
    return { reports, total: matched.length, truncated: matched.length > reports.length }
  }

  async getReportForAgent(id) {
    if (typeof id !== 'string' || id === '') {
      fail('invalid-input', '请提供有效的报表 id。可先调用 db_list_reports。', 400)
    }
    const state = await this.store.view((draft) => ({
      report: draft.reports.find((report) => report.id === id) || null,
      connections: draft.connections,
    }))
    if (!state.report) {
      fail('not-found', `未找到报表「${id}」。请先调用 db_list_reports 查看可用报表。`, 404)
    }
    const connection = state.connections.find((item) => item.id === state.report.connectionId)
    return { ...state.report, connectionName: connection ? connection.name : '' }
  }

  async queryForAgent(connectionId, sql, maxRows, options = {}) {
    const { connection, secret } = await this.getConnectionAndSecret(connectionId)
    const requestedRows = Number.isFinite(Number(maxRows)) ? Math.floor(Number(maxRows)) : 100
    const result = await this.executeSharedQuery(connection, secret, sql, {
      maxRows: Math.max(1, Math.min(200, requestedRows)),
      signal: options.signal,
    })
    return { connectionId, connectionName: connection.name, ...result }
  }

  async listDashboardsForAgent() {
    const state = await this.store.view((draft) => ({
      dashboards: draft.dashboards,
      reports: draft.reports,
      connections: draft.connections,
    }))
    const reportById = new Map(state.reports.map((report) => [report.id, report]))
    const connectionById = new Map(state.connections.map((connection) => [connection.id, connection]))
    const dashboards = state.dashboards.map((dashboard) => {
      const widgets = Array.isArray(dashboard.widgets) ? dashboard.widgets : []
      const reportIds = [...new Set(widgets.map((widget) => widget.reportId))]
      const dashReports = reportIds.map((id) => reportById.get(id)).filter(Boolean)
      const connectionNames = [...new Set(dashReports
        .map((report) => connectionById.get(report.connectionId)?.name || '')
        .filter(Boolean))]
      return {
        id: dashboard.id,
        name: dashboard.name,
        description: dashboard.description || '',
        theme: dashboard.theme || 'classic',
        refreshIntervalSec: dashboard.refreshIntervalSec ?? 0,
        timeRange: normalizeDashboardTimeRange(dashboard.timeRange),
        widgetCount: widgets.length,
        reportIds,
        reportNames: dashReports.map((report) => report.name),
        connectionNames,
        updatedAt: dashboard.updatedAt || '',
      }
    })
    return { dashboards }
  }

  async getDashboardForAgent(id) {
    if (typeof id !== 'string' || id === '') {
      fail('invalid-input', '请提供有效的看板 id。可先调用 db_list_dashboards。', 400)
    }
    const state = await this.store.view((draft) => ({
      dashboard: draft.dashboards.find((dashboard) => dashboard.id === id) || null,
      reports: draft.reports,
    }))
    if (!state.dashboard) {
      fail('not-found', `未找到看板「${id}」。请先调用 db_list_dashboards 查看可用看板。`, 404)
    }
    const reportById = new Map(state.reports.map((report) => [report.id, report]))
    const widgets = Array.isArray(state.dashboard.widgets) ? state.dashboard.widgets : []
    const reportNames = {}
    for (const widget of widgets) {
      const report = reportById.get(widget.reportId)
      reportNames[widget.reportId] = report ? report.name : ''
    }
    return { ...state.dashboard, reportNames }
  }
}
