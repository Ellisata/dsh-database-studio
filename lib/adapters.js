import { StudioError } from './store.js'
import {
  analyzeTimeRange,
  applyRowLimit,
  quoteIdentifier,
  sqlString,
  validateReadOnlySql as validateSqlCore,
} from './sql.js'
import { ENGINE_KINDS, ENGINE_SPECS, engineSpec } from '../shared/engines.js'

export { ENGINE_KINDS }

/**
 * Engine-aware SQL policy adapter. The core tokenizer knows nothing about
 * database products; each engine chooses whether a table scope is mandatory.
 */
export function validateReadOnlySql(sql, connection) {
  const adapter = getAdapter(connection?.kind)
  return validateSqlCore(sql, {
    requiredTable: adapter.scopeTable && connection.superTable ? connection.superTable : '',
    requiredTableLabel: '超级表',
  })
}

/** Largest row page the host will ever return to the browser or an agent. */
export const MAX_QUERY_ROWS = 500
/** Default timeout for one database round trip (data queries). */
export const DEFAULT_TIMEOUT_MS = 20000
/** Default timeout for testing a database connection. */
export const CONNECTION_TEST_TIMEOUT_MS = 10000

function fail(code, message, status = 400) {
  throw new StudioError(code, message, status)
}

function timeoutLabel(timeoutMs) {
  return timeoutMs >= 1000 ? `${Math.round(timeoutMs / 1000)} 秒` : `${Math.max(1, Math.round(timeoutMs))} 毫秒`
}

function relativeTimeExample(kind, analysis) {
  const column = analysis.timeColumns[0] || (kind === 'influxdb3' ? 'time' : 'ts')
  return kind === 'influxdb3'
    ? `WHERE ${column} >= now() - INTERVAL '24 hours'`
    : `WHERE ${column} >= NOW() - 24h`
}

/**
 * Enforce the time-series query guard: a SELECT/WITH that scans a user table
 * must either bound a time column or carry an explicit top-level LIMIT.
 * Unbounded scans are rejected; LIMIT-bounded scans execute with a warning,
 * and absolute time ranges warn that a saved report will not roll forward.
 */
export function validateTimeRange(sql, connection, options = {}) {
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS
  const analysis = analyzeTimeRange(sql)
  const warnings = []
  if (!analysis.applicable) return { ...analysis, warnings }
  const example = relativeTimeExample(connection?.kind, analysis)
  const timeout = timeoutLabel(timeoutMs)
  if (!analysis.hasTimeFilter) {
    if (!analysis.hasLimit) {
      fail(
        'sql-time-range',
        `查询会扫描时序表，但既没有时间条件也没有 LIMIT。请在 WHERE 中限定时间范围（例如 ${example}），或为采样明细查询添加显式 LIMIT；单次查询超过 ${timeout} 会超时中止。`,
        400,
      )
    }
    warnings.push({
      code: 'time-range-missing',
      message: `查询没有时间条件，可能扫描整张时序表（单次查询超时上限 ${timeout}）。建议在 WHERE 中限定时间范围，例如 ${example}。`,
    })
  } else if (!analysis.relativeTime) {
    warnings.push({
      code: 'time-range-absolute',
      message: `查询使用固定的绝对时间范围，保存为报表后时间窗口不会随当前时间滚动；需要持续刷新时请改用相对时间表达式，例如 ${example}。`,
    })
  }
  return { ...analysis, warnings }
}

function safeText(value, max = 500) {
  const text = typeof value === 'string' ? value : String(value ?? '')
  return text.length > max ? `${text.slice(0, max)}…` : text
}

/** Cap one database HTTP response so a huge body cannot exhaust memory. */
const MAX_RESPONSE_BYTES = 16 * 1024 * 1024

function tooLargeResponse() {
  fail('db-response', `数据库响应超过 ${MAX_RESPONSE_BYTES} 字节上限。请缩小时间范围、减少列或添加聚合。`, 502)
}

async function readResponseText(response) {
  const length = Number(response.headers.get('content-length'))
  if (Number.isFinite(length) && length > MAX_RESPONSE_BYTES) tooLargeResponse()
  if (!response.body || typeof response.body.getReader !== 'function') {
    const text = await response.text()
    if (Buffer.byteLength(text, 'utf8') > MAX_RESPONSE_BYTES) tooLargeResponse()
    return text
  }
  const reader = response.body.getReader()
  const chunks = []
  let total = 0
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      total += value.byteLength
      if (total > MAX_RESPONSE_BYTES) {
        await reader.cancel().catch(() => {})
        tooLargeResponse()
      }
      chunks.push(Buffer.from(value))
    }
  } finally {
    reader.releaseLock()
  }
  return Buffer.concat(chunks).toString('utf8')
}

function makeAbortSignal(signal, timeoutMs) {
  const timeout = AbortSignal.timeout(Math.max(1, timeoutMs))
  return signal ? AbortSignal.any([signal, timeout]) : timeout
}

async function httpText(url, init, timeoutMs, signal) {
  let response
  let text
  try {
    response = await fetch(url, {
      ...init,
      redirect: 'error',
      signal: makeAbortSignal(signal, timeoutMs),
    })
    text = await readResponseText(response)
  } catch (error) {
    if (error instanceof StudioError) throw error
    if (error && error.name === 'TimeoutError') {
      fail('db-timeout', `数据库请求超时（${timeoutLabel(timeoutMs)}）。查询已中止；请检查网络与连接地址，并用更小的时间范围或更粗的聚合粒度重试。`, 504)
    }
    if (error && error.name === 'AbortError') {
      if (signal && signal.aborted) {
        fail('query-cancelled', '查询已取消。', 400)
      }
      fail('db-timeout', `数据库请求超时（${timeoutLabel(timeoutMs)}）。查询已中止；请检查网络与连接地址，并用更小的时间范围或更粗的聚合粒度重试。`, 504)
    }
    const detail = safeText(error?.cause?.code || error?.cause?.message || error?.message || error, 300)
    fail('db-network', `无法连接数据库：${detail}`, 502)
  }
  return { status: response.status, ok: response.ok, headers: response.headers, text }
}

function authFailure(status, payload) {
  const code = typeof payload === 'object' && payload !== null ? Number(payload.code) : NaN
  // TDengine's TSDB_CODE_MND_AUTH_FAILURE
  return status === 401 || status === 403 || code === 0x0357
}

function tdAuthorization(connection, secret) {
  const password = typeof secret?.password === 'string' ? secret.password : ''
  const username = connection.username || 'root'
  if (!username && password === '') return undefined
  return `Basic ${Buffer.from(`${username}:${password}`, 'utf8').toString('base64')}`
}

function sanitizeCell(value) {
  if (value === null || value === undefined) return null
  if (typeof value === 'number') return Number.isFinite(value) ? (Object.is(value, -0) ? 0 : value) : String(value)
  if (typeof value === 'bigint') return value.toString()
  if (typeof value === 'string') return safeText(value, 4000)
  if (typeof value === 'boolean') return value
  try {
    return safeText(JSON.stringify(value), 4000)
  } catch {
    return String(value)
  }
}

function parseJson(text, label, status) {
  try {
    return JSON.parse(text)
  } catch {
    const preview = safeText(text.trim(), 240)
    fail('db-response', `${label} 返回了无法解析的内容（HTTP ${status}）${preview ? `：${preview}` : '。'}`, 502)
  }
}

function normalizeTdResult(payload, maxRows) {
  const metas = Array.isArray(payload.column_meta) ? payload.column_meta : []
  const columns = metas.map((meta) => {
    if (Array.isArray(meta)) return { name: String(meta[0]), type: String(meta[1] ?? '') }
    if (meta && typeof meta === 'object') return { name: String(meta.name ?? meta.field ?? ''), type: String(meta.type ?? '') }
    return { name: String(meta), type: '' }
  })
  const data = Array.isArray(payload.data) ? payload.data : []
  let rows = data
  if (data.length > 0 && data[0] !== null && typeof data[0] === 'object' && !Array.isArray(data[0])) {
    rows = data.map((row) => columns.map((column) => row[column.name] ?? null))
  } else {
    rows = data.map((row) => (Array.isArray(row) ? row : [row]))
  }
  const totalRows = Number.isFinite(Number(payload.rows)) ? Number(payload.rows) : rows.length
  const limited = rows.slice(0, maxRows).map((row) => row.map(sanitizeCell))
  return {
    columns,
    rows: limited,
    rowCount: limited.length,
    totalRows,
    truncated: totalRows > limited.length || rows.length > limited.length,
  }
}

async function tdQueryRaw(connection, secret, sql, options = {}) {
  const maxRows = options.maxRows ?? MAX_QUERY_ROWS
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS
  const url = `${connection.url}/rest/sql/${encodeURIComponent(connection.database)}`
  const headers = {
    'Content-Type': 'text/plain; charset=utf-8',
    Accept: 'application/json',
  }
  const authorization = tdAuthorization(connection, secret)
  if (authorization) headers.Authorization = authorization
  const response = await httpText(url, { method: 'POST', headers, body: sql }, timeoutMs, options.signal)
  const payload = parseJson(response.text, 'TDengine', response.status)
  if (authFailure(response.status, payload)) {
    fail('auth-failed', 'TDengine 认证失败：请检查用户名和密码。', 502)
  }
  if (!response.ok || (payload && typeof payload === 'object' && payload.code !== undefined && Number(payload.code) !== 0)) {
    const desc = payload && typeof payload === 'object'
      ? (payload.desc || payload.message || `错误码 ${payload.code ?? response.status}`)
      : `HTTP ${response.status}`
    fail('db-error', `TDengine 查询失败：${safeText(desc, 700)}`, 502)
  }
  if (!payload || typeof payload !== 'object') {
    fail('db-response', 'TDengine 返回的数据格式无法识别。', 502)
  }
  return normalizeTdResult(payload, maxRows)
}

function looksLikeTimeName(name) {
  return /^(time|ts|timestamp|datetime|date|time_bucket|bucket|_time)$/i.test(String(name))
    || /(_time|_ts|_timestamp|_at)$/i.test(String(name))
}

function inferColumnType(name, values) {
  const first = values.find((value) => value !== null && value !== undefined)
  if (first === undefined) return looksLikeTimeName(name) ? 'timestamp' : ''
  if (typeof first === 'number') return 'number'
  if (typeof first === 'boolean') return 'boolean'
  if (typeof first === 'string') return looksLikeTimeName(name) ? 'timestamp' : 'string'
  return typeof first
}

function normalizeInfluxRows(rawRows) {
  if (rawRows.length === 0) return { columns: [], rows: [] }
  if (rawRows.every(Array.isArray)) {
    const width = Math.max(...rawRows.map((row) => row.length))
    const columns = Array.from({ length: width }, (_, index) => ({ name: `column_${index + 1}`, type: '' }))
    return { columns, rows: rawRows }
  }
  if (rawRows.every((row) => row !== null && typeof row === 'object')) {
    const names = []
    const seen = new Set()
    for (const row of rawRows.slice(0, 200)) {
      for (const key of Object.keys(row)) {
        if (!seen.has(key)) {
          seen.add(key)
          names.push(key)
        }
      }
    }
    const columns = names.map((name) => ({
      name,
      type: inferColumnType(name, rawRows.slice(0, 100).map((row) => row[name])),
    }))
    return { columns, rows: rawRows.map((row) => names.map((name) => row[name] ?? null)) }
  }
  return { columns: [{ name: 'value', type: typeof rawRows[0] }], rows: rawRows.map((value) => [value]) }
}

function normalizeInfluxPayload(payload) {
  if (Array.isArray(payload)) return normalizeInfluxRows(payload)
  if (payload && typeof payload === 'object' && Array.isArray(payload.columns) && Array.isArray(payload.rows)) {
    const columns = payload.columns.map((column, index) => (
      typeof column === 'string'
        ? { name: column, type: '' }
        : { name: String(column.name ?? column.field ?? `column_${index + 1}`), type: String(column.type ?? column.data_type ?? '') }
    ))
    const rows = payload.rows.map((row) => {
      if (Array.isArray(row)) return row
      if (row && typeof row === 'object') return columns.map((column) => row[column.name] ?? null)
      return [row]
    })
    return { columns, rows }
  }
  if (payload && typeof payload === 'object' && Array.isArray(payload.data)) {
    return normalizeInfluxRows(payload.data)
  }
  fail('db-response', 'InfluxDB 3 返回的数据格式无法识别。', 502)
}

function parseInfluxText(text) {
  if (text.trim() === '') return []
  try {
    return JSON.parse(text)
  } catch {
    const rows = []
    for (const line of text.split(/\r?\n/)) {
      if (line.trim() === '') continue
      try {
        rows.push(JSON.parse(line))
      } catch {
        fail('db-response', `InfluxDB 3 返回了无法解析的内容：${safeText(text, 240)}`, 502)
      }
    }
    return rows
  }
}

async function influxQueryRaw(connection, secret, sql, options = {}) {
  const maxRows = options.maxRows ?? MAX_QUERY_ROWS
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS
  const url = `${connection.url}/api/v3/query_sql`
  const headers = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  }
  const token = typeof secret?.token === 'string' ? secret.token.trim() : ''
  if (token) headers.Authorization = `Bearer ${token}`
  const response = await httpText(url, {
    method: 'POST',
    headers,
    body: JSON.stringify({ db: connection.database, q: sql, format: 'json' }),
  }, timeoutMs, options.signal)
  const payload = parseInfluxText(response.text)
  if (authFailure(response.status, payload)) {
    fail('auth-failed', 'InfluxDB 3 认证失败：请检查 Token 是否正确。', 502)
  }
  if (!response.ok) {
    let detail = ''
    if (typeof payload === 'string') detail = payload
    else if (payload && typeof payload === 'object') detail = payload.error || payload.message || payload.detail || JSON.stringify(payload)
    fail('db-error', `InfluxDB 3 查询失败（HTTP ${response.status}）：${safeText(detail, 700)}`, 502)
  }
  if (payload && typeof payload === 'object' && !Array.isArray(payload) && payload.error && !payload.data) {
    fail('db-error', `InfluxDB 3 查询失败：${safeText(payload.error, 700)}`, 502)
  }
  const normalized = normalizeInfluxPayload(payload)
  const limitedRows = normalized.rows.slice(0, maxRows).map((row) => row.map(sanitizeCell))
  return {
    columns: normalized.columns,
    rows: limitedRows,
    rowCount: limitedRows.length,
    totalRows: normalized.rows.length,
    truncated: normalized.rows.length > limitedRows.length,
  }
}

export function connectionSpec(kind) {
  const spec = engineSpec(kind)
  if (!spec || !ENGINE_DEFINITIONS[kind]) fail('connection-invalid', '不支持的时序数据库类型。', 400)
  return spec
}

/** Clamp a requested row limit to the plugin's shared page budget. */
export function normalizeMaxRows(value, fallback = 200) {
  if (value === undefined || value === null || value === '') return fallback
  const requested = Number(value)
  return Number.isFinite(requested)
    ? Math.max(1, Math.min(MAX_QUERY_ROWS, Math.floor(requested)))
    : fallback
}

function normalizeBaseAddress(value, spec) {
  let text = String(value ?? '').trim()
  if (text === '') fail('connection-invalid', '请填写连接地址。', 400)
  if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(text)) text = `http://${text}`
  let url
  try {
    url = new URL(text)
  } catch {
    fail('connection-invalid', '连接地址格式无效，请填写如 http://127.0.0.1:6041 的地址。', 400)
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    fail('connection-invalid', '连接地址仅支持 http:// 或 https://。', 400)
  }
  if (url.username || url.password) {
    fail('connection-invalid', '不要在连接地址中内嵌用户名或密码；请使用单独的身份验证字段。', 400)
  }
  if (url.search || url.hash) {
    fail('connection-invalid', '连接地址不能包含查询参数或片段，请只填写基础地址。', 400)
  }
  let pathname = url.pathname.replace(/\/+$/g, '')
  pathname = pathname.replace(spec.endpointPath, '')
  const base = `${url.origin}${pathname === '/' ? '' : pathname}`
  return base
}

/** Normalize a user-entered base address for the selected engine. */
export function normalizeConnectionAddress(value, kind) {
  return normalizeBaseAddress(value, connectionSpec(kind))
}

async function describeTdengineTable(connection, secret, table, options) {
  const target = table || connection.superTable
  const sql = `DESCRIBE ${quoteIdentifier(target)}`
  let result
  try {
    result = await tdQueryRaw(connection, secret, sql, { ...options, maxRows: 5000 })
  } catch (error) {
    // Some TDengine versions reject DESCRIBE on a stable; SELECT gives the
    // same column metadata without requiring a data row.
    if (error && error.name === 'StudioError' && error.code === 'db-error') {
      result = await tdQueryRaw(connection, secret, `SELECT * FROM ${quoteIdentifier(target)} LIMIT 1`, { ...options, maxRows: 1 })
      return {
        kind: 'tdengine', database: connection.database, superTable: connection.superTable || '',
        table: target,
        columns: result.columns.map((column) => ({ name: column.name, type: column.type })),
      }
    }
    throw error
  }
  const names = result.columns.map((column) => column.name.toLowerCase())
  const fieldIndex = names.findIndex((name) => name === 'field' || name === 'name')
  const typeIndex = names.findIndex((name) => name === 'type' || name === 'data_type')
  const noteIndex = names.findIndex((name) => name === 'note')
  const columns = result.rows.map((row) => {
    const column = {
      name: String(row[fieldIndex >= 0 ? fieldIndex : 0] ?? ''),
      type: String(row[typeIndex >= 0 ? typeIndex : 1] ?? ''),
    }
    if (noteIndex >= 0 && row[noteIndex] !== null && row[noteIndex] !== '') column.note = String(row[noteIndex])
    return column
  }).filter((column) => column.name !== '')
  return {
    kind: 'tdengine', database: connection.database, superTable: connection.superTable || '',
    table: target,
    columns,
  }
}

/** List the super tables of a TDengine database with the same bounded shape InfluxDB 3 uses. */
async function listTdengineTables(connection, secret, options) {
  const limit = 201
  const result = await tdQueryRaw(connection, secret, 'SHOW STABLES', { ...options, maxRows: limit })
  const names = result.columns.map((column) => column.name.toLowerCase())
  const nameIndex = names.findIndex((name) => name === 'name' || name === 'stable_name' || name === 'table_name')
  const tables = result.rows
    .map((row) => String(row[nameIndex >= 0 ? nameIndex : 0] ?? ''))
    .filter(Boolean)
  const limited = tables.slice(0, limit - 1)
  return {
    kind: 'tdengine', database: connection.database,
    tables: limited,
    tableCount: limited.length,
    truncated: result.truncated || tables.length > limited.length,
  }
}

async function describeInflux(connection, secret, table, options) {
  if (table) {
    const limit = 501
    const result = await influxQueryRaw(connection, secret,
      `SELECT column_name, data_type FROM information_schema.columns WHERE table_name = ${sqlString(table)} AND table_schema NOT IN ('information_schema', 'system') ORDER BY ordinal_position LIMIT ${limit}`,
      { ...options, maxRows: limit })
    const names = result.columns.map((column) => column.name.toLowerCase())
    const nameIndex = names.indexOf('column_name')
    const typeIndex = names.indexOf('data_type')
    if (result.rows.length === 0) {
      fail('not-found', `InfluxDB 3 中没有找到表「${table}」的字段信息。请先列举可用表。`, 404)
    }
    return {
      kind: 'influxdb3', database: connection.database, table,
      columns: result.rows.map((row) => ({
        name: String(row[nameIndex >= 0 ? nameIndex : 0] ?? ''),
        type: String(row[typeIndex >= 0 ? typeIndex : 1] ?? ''),
      })).filter((column) => column.name !== ''),
      truncated: result.truncated,
    }
  }
  const limit = 201
  const result = await influxQueryRaw(connection, secret,
    `SELECT table_name FROM information_schema.tables WHERE table_schema = 'iox' ORDER BY table_name LIMIT ${limit}`,
    { ...options, maxRows: limit })
  const names = result.columns.map((column) => column.name.toLowerCase())
  const nameIndex = names.indexOf('table_name')
  return {
    kind: 'influxdb3', database: connection.database,
    tables: result.rows.map((row) => String(row[nameIndex >= 0 ? nameIndex : 0] ?? '')).filter(Boolean),
    tableCount: result.rows.length,
    truncated: result.truncated,
  }
}

function boundReadQuery(connection, sql, maxRows) {
  return applyRowLimit(validateReadOnlySql(sql, connection), maxRows)
}

/**
 * The single engine registry. A new engine supplies one definition containing
 * its connection spec and complete adapter (query/describe/test/sql policy).
 */
const ENGINE_DEFINITIONS = Object.freeze({
  tdengine: Object.freeze({
    spec: ENGINE_SPECS.tdengine,
    adapter: Object.freeze({
      kind: 'tdengine',
      scopeTable: false,
      prepareQuery: boundReadQuery,
      async query(connection, secret, sql, options) {
        return tdQueryRaw(connection, secret, sql, options)
      },
      async describe(connection, secret, table, options) {
        if (table) return describeTdengineTable(connection, secret, table, options)
        // Without an explicit listing, an omitted table uses the optional default
        // super table when configured; the picker always asks for the table list.
        if (!options.listTables && connection.superTable) {
          return describeTdengineTable(connection, secret, connection.superTable, options)
        }
        return listTdengineTables(connection, secret, options)
      },
      async test(connection, secret, options) {
        const started = Date.now()
        await tdQueryRaw(connection, secret, 'SELECT 1 AS ok', { ...options, maxRows: 1 })
        if (connection.superTable) {
          const schema = await describeTdengineTable(connection, secret, connection.superTable, options)
          return {
            ok: true,
            latencyMs: Date.now() - started,
            fieldCount: schema.columns.length,
            message: `连接成功，默认超级表「${connection.superTable}」可访问（${schema.columns.length} 个字段）。`,
          }
        }
        return {
          ok: true,
          latencyMs: Date.now() - started,
          message: `连接成功，数据库「${connection.database}」可访问。`,
        }
      },
    }),
  }),
  influxdb3: Object.freeze({
    spec: ENGINE_SPECS.influxdb3,
    adapter: Object.freeze({
      kind: 'influxdb3',
      scopeTable: false,
      prepareQuery: boundReadQuery,
      async query(connection, secret, sql, options) {
        return influxQueryRaw(connection, secret, sql, options)
      },
      async describe(connection, secret, table, options) {
        return describeInflux(connection, secret, table, options)
      },
      async test(connection, secret, options) {
        const started = Date.now()
        await influxQueryRaw(connection, secret, 'SELECT 1 AS ok', { ...options, maxRows: 1 })
        return {
          ok: true,
          latencyMs: Date.now() - started,
          message: `连接成功，数据库「${connection.database}」可访问。`,
        }
      },
    }),
  }),
})

/** Engine descriptors for presentation or extension code. */
export function engineDefinitions() {
  return ENGINE_DEFINITIONS
}

/** Return the adapter for one engine; unknown kinds fail at the boundary. */
export function getAdapter(kind) {
  const adapter = ENGINE_DEFINITIONS[kind]?.adapter
  if (!adapter) fail('connection-invalid', '不支持的时序数据库类型。', 400)
  return adapter
}

/**
 * Describe the configured time-series source. For TDengine an omitted table
 * describes the optional default super table when configured, otherwise lists
 * the database's super tables; for InfluxDB 3 an omitted table lists user tables.
 */
export async function describeSource(connection, secret, table, options = {}) {
  const adapter = getAdapter(connection.kind)
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS
  const cleanTable = typeof table === 'string' ? table.trim() : ''
  const started = Date.now()
  const described = await adapter.describe(connection, secret, cleanTable, {
    signal: options.signal,
    timeoutMs,
    listTables: options.listTables === true,
  })
  return { ...described, elapsedMs: Date.now() - started }
}

/** Execute one validated read-only query and return a bounded tabular result. */
export async function executeQuery(connection, secret, sql, options = {}) {
  const adapter = getAdapter(connection.kind)
  const maxRows = normalizeMaxRows(options.maxRows, 200)
  // SQL policy belongs to the engine adapter; non-SQL engines can supply their own.
  const boundedSql = adapter.prepareQuery(connection, sql, maxRows)
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS
  const timeRange = validateTimeRange(sql, connection, { timeoutMs })
  const started = Date.now()
  const raw = await adapter.query(connection, secret, boundedSql, {
    signal: options.signal,
    timeoutMs,
    maxRows,
  })
  return { ...raw, elapsedMs: Date.now() - started, warnings: timeRange.warnings }
}

/** Test a connection, including the optional TDengine default super table. */
export async function testConnection(connection, secret, options = {}) {
  const adapter = getAdapter(connection.kind)
  const timeoutMs = options.timeoutMs ?? CONNECTION_TEST_TIMEOUT_MS
  return adapter.test(connection, secret, { signal: options.signal, timeoutMs })
}
