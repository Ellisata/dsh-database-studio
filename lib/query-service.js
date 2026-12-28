import { DEFAULT_TIMEOUT_MS, MAX_QUERY_ROWS, normalizeMaxRows, validateReadOnlySql } from './adapters.js'
import { attachDictionaryLabels } from './dictionary-labels.js'
import { QueryCoordinator } from './query-coordinator.js'
import { normalizeDashboardTimeRange, expandTimeRangeSql } from '../shared/time-range.js'
import { fail, isObject } from './validation.js'

/** Owns query deduplication, cancellation and result enrichment. */
export class QueryService {
  constructor({ store, connections, timeoutMs = DEFAULT_TIMEOUT_MS, queryLimit = 4, host }) {
    this.store = store
    this.connections = connections
    this.timeoutMs = timeoutMs
    this.coordinator = new QueryCoordinator({ limit: queryLimit })
    this.host = host
  }

  /**
   * Route every data query through one deduplicated, bounded lane. The key
   * includes the connection revision so edits apply even to in-flight queries.
   */
  async executeSharedQuery(connection, secret, sql, { maxRows, signal }) {
    const cleanSql = validateReadOnlySql(sql, connection)
    const effectiveMaxRows = normalizeMaxRows(maxRows, 200)
    const key = JSON.stringify([
      connection.id,
      connection.kind,
      connection.url,
      connection.database,
      connection.superTable || '',
      connection.username || '',
      connection.updatedAt || '',
      effectiveMaxRows,
      cleanSql,
    ])
    return this.coordinator.run({
      key,
      connection,
      secret,
      sql: cleanSql,
      maxRows: effectiveMaxRows,
      timeoutMs: this.timeoutMs,
      signal,
    })
  }

  /** Read only the report, its connection and the target dictionary. Read-only: no clone. */
  async reportContext(id) {
    const context = await this.store.view((state) => {
      const report = state.reports.find((item) => item.id === id)
      if (!report) return { report: null }
      return {
        report,
        connection: state.connections.find((item) => item.id === report.connectionId) || null,
        dictionary: state.dictionaries.find((item) => item.connectionId === report.connectionId) || null,
      }
    })
    if (!context.report) fail('not-found', '报表不存在，可能已被删除。', 404)
    if (!context.connection) fail('not-found', '报表使用的数据连接不存在。请编辑报表并重新选择连接。', 404)
    return context
  }

  async runReport(input, options = {}) {
    const id = isObject(input) ? input.id : undefined
    if (typeof id !== 'string' || !id) fail('invalid-input', '缺少报表 id。', 400)
    const timeRange = normalizeDashboardTimeRange(isObject(input) ? input.timeRange : undefined)
    const { report, connection, dictionary } = await this.reportContext(id)
    const secret = await this.connections.readSecret(connection.id)
    const sql = expandTimeRangeSql(report.sql, { kind: connection.kind, timeRange })
    const result = await this.host.executeSharedQuery(connection, secret, sql, {
      maxRows: normalizeMaxRows(options.maxRows, MAX_QUERY_ROWS),
      signal: options.signal,
    })
    return { reportId: id, timeRange, ...attachDictionaryLabels(dictionary, result) }
  }

  /** Read only the target connection and its dictionary for an ad-hoc preview. */
  async previewQuery(input, options = {}) {
    if (!isObject(input)) fail('query-invalid', '查询参数无效。', 400)
    const connectionId = typeof input.connectionId === 'string' ? input.connectionId : ''
    if (!connectionId) fail('query-invalid', '请选择数据连接。', 400)
    const context = await this.store.view((state) => {
      const connection = state.connections.find((item) => item.id === connectionId)
      if (!connection) return { connection: null }
      return {
        connection,
        dictionary: state.dictionaries.find((item) => item.connectionId === connectionId) || null,
      }
    })
    if (!context.connection) fail('not-found', '所选的数据连接不存在。', 404)
    const secret = await this.connections.readSecret(connectionId)
    const timeRange = normalizeDashboardTimeRange(input.timeRange)
    const sql = expandTimeRangeSql(input.sql, { kind: context.connection.kind, timeRange })
    const result = await this.host.executeSharedQuery(context.connection, secret, sql, {
      maxRows: normalizeMaxRows(options.maxRows, MAX_QUERY_ROWS),
      signal: options.signal,
    })
    return { connectionId, timeRange, ...attachDictionaryLabels(context.dictionary, result) }
  }
}
