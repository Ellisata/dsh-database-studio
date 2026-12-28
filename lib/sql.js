import { StudioError } from './store.js'
import { DASHBOARD_TIME_RANGE_MACROS } from '../shared/time-range.js'

const READ_STATEMENT_WORDS = new Set(['select', 'with', 'show', 'describe', 'desc', 'explain'])
const WITH_MAIN_READ_WORDS = new Set(['select', 'values'])
// These are statement verbs that must never appear inside a WITH query. Words
// such as comment/set/refresh are deliberately not here: they are valid column
// names and the old keyword blacklist rejected ordinary SELECT statements.
const WITH_FORBIDDEN_WORDS = new Set(['insert', 'update', 'delete', 'merge', 'upsert'])

function fail(code, message, status = 400) {
  throw new StudioError(code, message, status)
}

function isWordStart(ch) {
  return /[\p{L}_]/u.test(ch)
}

function isWordPart(ch) {
  return /[\p{L}\p{N}_$]/u.test(ch)
}

function skipBlockComment(sql, start) {
  const end = sql.indexOf('*/', start + 2)
  if (end < 0) fail('sql-invalid', 'SQL 中存在未闭合的注释。', 400)
  return end + 2
}

function readQuoted(sql, start, quote) {
  let i = start + 1
  let value = ''
  while (i < sql.length) {
    const ch = sql[i]
    if (ch === '\\') {
      if (i + 1 >= sql.length) break
      value += sql[i + 1]
      i += 2
      continue
    }
    if (ch === quote) {
      if (sql[i + 1] === quote) {
        value += quote
        i += 2
        continue
      }
      return { value, end: i + 1 }
    }
    value += ch
    i += 1
  }
  fail('sql-invalid', 'SQL 中存在未闭合的字符串或标识符。', 400)
}

function readDollarQuoted(sql, start) {
  const match = /^\$(?:[A-Za-z_][A-Za-z0-9_]*)?\$/.exec(sql.slice(start))
  if (!match) return null
  const tag = match[0]
  const close = sql.indexOf(tag, start + tag.length)
  if (close < 0) fail('sql-invalid', 'SQL 中存在未闭合的字符串。', 400)
  return { value: sql.slice(start + tag.length, close), end: close + tag.length }
}

/**
 * Tokenize the small SQL subset we need to reason about. Comments are dropped,
 * quoted strings and identifiers are kept distinct, and every token records
 * its parenthesis depth so top-level clauses can be inspected without being
 * confused by CTE/subquery occurrences of the same word.
 */
export function tokenizeSql(sql) {
  const tokens = []
  let i = 0
  let depth = 0
  while (i < sql.length) {
    const ch = sql[i]
    const next = sql[i + 1]
    if (/\s/.test(ch)) {
      i += 1
      continue
    }
    if (ch === '-' && next === '-') {
      i = sql.indexOf('\n', i + 2)
      if (i < 0) break
      continue
    }
    if (ch === '#') {
      i = sql.indexOf('\n', i + 1)
      if (i < 0) break
      continue
    }
    if (ch === '/' && next === '*') {
      i = skipBlockComment(sql, i)
      continue
    }
    if (ch === "'" || ch === '"' || ch === '`') {
      const start = i
      const quoted = readQuoted(sql, i, ch)
      tokens.push({
        type: ch === "'" ? 'string' : 'identifier',
        value: quoted.value,
        text: sql.slice(start, quoted.end),
        start,
        end: quoted.end,
        depth,
      })
      i = quoted.end
      continue
    }
    if (ch === '$') {
      const quoted = readDollarQuoted(sql, i)
      if (quoted) {
        tokens.push({ type: 'string', value: quoted.value, text: sql.slice(i, quoted.end), start: i, end: quoted.end, depth })
        i = quoted.end
        continue
      }
    }
    if (isWordStart(ch)) {
      const start = i
      i += 1
      while (i < sql.length && isWordPart(sql[i])) i += 1
      tokens.push({ type: 'word', value: sql.slice(start, i), text: sql.slice(start, i), start, end: i, depth })
      continue
    }
    if (/[0-9]/.test(ch)) {
      const start = i
      while (i < sql.length && /[0-9]/.test(sql[i])) i += 1
      if (sql[i] === '.' && /[0-9]/.test(sql[i + 1] || '')) {
        i += 1
        while (i < sql.length && /[0-9]/.test(sql[i])) i += 1
      }
      tokens.push({ type: 'number', value: sql.slice(start, i), text: sql.slice(start, i), start, end: i, depth })
      continue
    }
    if (ch === '(') {
      tokens.push({ type: 'symbol', value: ch, text: ch, start: i, end: i + 1, depth })
      depth += 1
      i += 1
      continue
    }
    if (ch === ')') {
      depth -= 1
      if (depth < 0) fail('sql-invalid', 'SQL 中存在无法配对的右括号。', 400)
      tokens.push({ type: 'symbol', value: ch, text: ch, start: i, end: i + 1, depth })
      i += 1
      continue
    }
    tokens.push({ type: ch === ';' ? 'semicolon' : 'symbol', value: ch, text: ch, start: i, end: i + 1, depth })
    i += 1
  }
  if (depth !== 0) fail('sql-invalid', 'SQL 中的括号未闭合。', 400)
  return tokens
}

function isWord(token, value) {
  return Boolean(token) && token.type === 'word' && token.value.toLowerCase() === value
}

function skipBalanced(tokens, openIndex) {
  const open = tokens[openIndex]
  if (!open || open.type !== 'symbol' || open.value !== '(') return -1
  const depth = open.depth
  for (let i = openIndex + 1; i < tokens.length; i += 1) {
    if (tokens[i].type === 'symbol' && tokens[i].value === ')' && tokens[i].depth === depth) return i + 1
  }
  return -1
}

/**
 * Return the main-statement verb following a WITH's CTE definitions. The
 * tokenizer's depth makes this a small, deterministic parser instead of a
 * regex that can be confused by nested subqueries.
 */
function mainWordAfterWith(tokens) {
  let i = 1
  if (isWord(tokens[i], 'recursive')) i += 1
  while (i < tokens.length) {
    if (tokens[i].type !== 'word' && tokens[i].type !== 'identifier') return null
    i += 1
    if (tokens[i] && tokens[i].type === 'symbol' && tokens[i].value === '(') {
      i = skipBalanced(tokens, i)
      if (i < 0) return null
    }
    if (!isWord(tokens[i], 'as')) return null
    i += 1
    if (isWord(tokens[i], 'not')) i += 1
    if (isWord(tokens[i], 'materialized')) i += 1
    if (!tokens[i] || tokens[i].type !== 'symbol' || tokens[i].value !== '(') return null
    i = skipBalanced(tokens, i)
    if (i < 0) return null
    if (tokens[i] && tokens[i].type === 'symbol' && tokens[i].value === ',') {
      i += 1
      continue
    }
    return tokens[i] && tokens[i].type === 'word'
      ? { word: tokens[i].value.toLowerCase(), index: i }
      : null
  }
  return null
}

// Time-series guard heuristics. They are intentionally lexical and
// engine-agnostic: a query counts as time-bounded when a WHERE/HAVING/ON
// predicate compares a time-like column (or time value function/date literal)
// against a literal, relative time expression or function. Unusual column
// names still count when the other side is NOW()/now()/CURRENT_TIMESTAMP or an
// ISO date string, which keeps the guard from demanding one fixed schema.
const TIME_COLUMN_NAMES = new Set([
  'ts', 'time', '_time', 'timestamp', 'datetime', 'date', '_wstart', '_wend',
  'event_time', 'event_ts', 'created_at', 'updated_at', 'record_time', 'sample_time', 'log_time',
])
const TIME_VALUE_FUNCTIONS = new Set([
  'now', 'current_timestamp', 'current_date', 'current_time', 'localtime', 'localtimestamp',
  'sysdate', 'today', 'yesterday', 'utc_timestamp', 'unix_timestamp', 'to_timestamp',
  'to_date', 'to_datetime', 'todatetime', 'todate', 'from_unixtime', 'date_bin', 'date_trunc',
  'time_bucket', 'time_bucket_gapfill', 'make_timestamp', 'timestampadd', 'dateadd',
  'date_add', 'date_sub', 'strptime',
])
const RELATIVE_TIME_WORDS = new Set([
  'now', 'current_timestamp', 'current_date', 'current_time', 'localtime', 'localtimestamp',
  'sysdate', 'today', 'yesterday', 'utc_timestamp',
])
const SYSTEM_SCHEMAS = new Set(['information_schema', 'system', 'pg_catalog', 'performance_schema'])
const CLAUSE_STOP_WORDS = new Set([
  'group', 'order', 'limit', 'having', 'window', 'qualify', 'union', 'intersect', 'except',
  'into', 'for', 'fetch', 'offset', 'slimit', 'soffset', 'partition', 'where', 'join', 'left',
  'right', 'inner', 'outer', 'full', 'cross', 'natural',
])
const EXPRESSION_BOUNDARY_WORDS = new Set([
  'and', 'or', 'where', 'on', 'having', 'when', 'then', 'else', 'select', 'case', 'from', 'by',
  'is', 'like', 'ilike',
])
const SPECIAL_FROM_FUNCTIONS = new Set(['extract', 'trim', 'substring', 'position', 'overlay'])
const ISO_DATE_RE = /^\d{4}[-/]\d{1,2}[-/]\d{1,2}(?:[ T]\d{1,2}:\d{2}(?::\d{2}(?:\.\d{1,9})?)?)?(?:\s?(?:Z|UTC|[+-]\d{2}:?\d{2}))?$/i

function isTimeColumnName(name) {
  return TIME_COLUMN_NAMES.has(name) || /(_time|_ts|_timestamp|_at)$/.test(name)
}

function isSystemTable(name) {
  const parts = name.split('.')
  return parts.length >= 2 && SYSTEM_SCHEMAS.has(parts[0])
}

// Controlled macros a saved report may keep for the host to expand per engine
// and dashboard time range. Any other template marker is rejected.

function scanTemplateMarkers(tokens, sql) {
  const markers = []
  for (let i = 0; i < tokens.length; i += 1) {
    const token = tokens[i]
    const next = tokens[i + 1]
    if (!next) continue
    if (token.type === 'symbol' && next.type === 'symbol' && token.end === next.start) {
      if (token.value === '{' && next.value === '{') {
        let close = -1
        for (let j = i + 2; j + 1 < tokens.length; j += 1) {
          if (tokens[j].type === 'symbol' && tokens[j].value === '}'
            && tokens[j + 1].type === 'symbol' && tokens[j + 1].value === '}'
            && tokens[j].end === tokens[j + 1].start) {
            close = j
            break
          }
        }
        if (close >= 0) {
          markers.push({
            type: 'braces',
            label: '{{…}}',
            name: sql.slice(next.end, tokens[close].start).trim().toLowerCase(),
          })
          i = close + 1
          continue
        }
        markers.push({ type: 'braces', label: '{{…}}', name: '' })
        i += 1
        continue
      }
      if (token.value === '$' && next.value === '{') {
        markers.push({ type: 'dollar', label: '${…}', name: '' })
        i += 1
        continue
      }
    }
    if (token.type === 'symbol' && token.value === ':' && next.type === 'word' && token.end === next.start) {
      const previous = tokens[i - 1]
      // Skip PostgreSQL-style casts like `ts::timestamp`.
      if (!(previous && previous.type === 'symbol' && previous.value === ':')) {
        markers.push({ type: 'colon', label: `:${next.value}`, name: '' })
      }
    }
  }
  return markers
}

/**
 * Detect unsupported SQL template placeholders such as {{start}}, ${start} or
 * :start. Names listed in `allowedMacros` are skipped; those are the controlled
 * time-range macros expanded by the host for saved reports.
 */
export function findSqlPlaceholder(sql, allowedMacros = []) {
  const tokens = tokenizeSql(sql)
  const allowed = new Set(
    (Array.isArray(allowedMacros) ? allowedMacros : []).map((name) => String(name).toLowerCase()),
  )
  for (const marker of scanTemplateMarkers(tokens, sql)) {
    if (marker.type === 'braces' && marker.name && allowed.has(marker.name)) continue
    return marker.label
  }
  return null
}

/** Return names defined by WITH clauses so CTE aliases are not mistaken for base tables. */
function cteNames(tokens) {
  const names = new Set()
  for (let i = 0; i < tokens.length; i += 1) {
    if (!isWord(tokens[i], 'with')) continue
    let j = i + 1
    if (isWord(tokens[j], 'recursive')) j += 1
    while (j < tokens.length) {
      const nameToken = tokens[j]
      if (!nameToken || (nameToken.type !== 'word' && nameToken.type !== 'identifier')) break
      const name = nameToken.value.toLowerCase()
      j += 1
      if (tokens[j] && tokens[j].type === 'symbol' && tokens[j].value === '(') {
        j = skipBalanced(tokens, j)
        if (j < 0) break
      }
      if (!isWord(tokens[j], 'as')) break
      j += 1
      if (isWord(tokens[j], 'not')) j += 1
      if (isWord(tokens[j], 'materialized')) j += 1
      if (!tokens[j] || tokens[j].type !== 'symbol' || tokens[j].value !== '(') break
      j = skipBalanced(tokens, j)
      if (j < 0) break
      names.add(name)
      if (tokens[j] && tokens[j].type === 'symbol' && tokens[j].value === ',') {
        j += 1
        continue
      }
      break
    }
  }
  return names
}

function isSpecialFrom(tokens, index) {
  const depth = tokens[index].depth
  for (let j = index - 1; j >= 0; j -= 1) {
    const token = tokens[j]
    if (token.depth === depth - 1 && token.type === 'symbol' && token.value === '(') {
      const previous = tokens[j - 1]
      return Boolean(previous) && previous.type === 'word'
        && SPECIAL_FROM_FUNCTIONS.has(previous.value.toLowerCase())
    }
    if (token.depth < depth - 1) break
  }
  return false
}

/** Collect base table references (schema-qualified names kept as `schema.table`). */
function tableReferences(tokens, ctes) {
  const tables = []
  const seen = new Set()
  for (let i = 0; i < tokens.length; i += 1) {
    const token = tokens[i]
    if (!isWord(token, 'from') && !isWord(token, 'join')) continue
    if (isWord(token, 'from') && isSpecialFrom(tokens, i)) continue
    let j = i + 1
    while (isWord(tokens[j], 'only') || isWord(tokens[j], 'lateral')) j += 1
    const first = tokens[j]
    if (!first || (first.type !== 'word' && first.type !== 'identifier')) continue
    const parts = [first.value]
    let k = j + 1
    while (tokens[k] && tokens[k].type === 'symbol' && tokens[k].value === '.'
      && tokens[k + 1] && (tokens[k + 1].type === 'word' || tokens[k + 1].type === 'identifier')) {
      parts.push(tokens[k + 1].value)
      k += 2
    }
    if (tokens[k] && tokens[k].type === 'symbol' && tokens[k].value === '(') continue
    const name = parts.join('.').toLowerCase()
    if (parts.length === 1 && ctes.has(name)) continue
    if (!seen.has(name)) {
      seen.add(name)
      tables.push(name)
    }
  }
  return tables
}

// A `limit` word is only a LIMIT clause when it is followed by something that
// can start a row count. Otherwise it is a column, alias or table name such as
// `SELECT limit FROM t` and must not be mistaken for a bound or a clause.
function isLimitClause(tokens, index) {
  if (!isWord(tokens[index], 'limit')) return false
  const next = tokens[index + 1]
  if (!next) return false
  if (next.type === 'number') return true
  if (next.type === 'word' && next.value.toLowerCase() === 'all') return true
  if (next.type === 'symbol' && ['?', '@', ':', '$', '('].includes(next.value)) return true
  return false
}

function findTopLevelLimit(tokens, baseDepth) {
  for (let index = 0; index < tokens.length; index += 1) {
    const token = tokens[index]
    if (token.depth === baseDepth && isLimitClause(tokens, index)) return index
  }
  return -1
}

function hasTopLevelLimit(tokens, baseDepth) {
  return findTopLevelLimit(tokens, baseDepth) >= 0
}

/**
 * Whether the significant tokens form one parenthesized expression, e.g.
 * `(SELECT ...)` or `((SELECT ...))`. `(SELECT ...) UNION (SELECT ...)` is not
 * wholly wrapped even though it starts with `(` and ends with `)`.
 */
function isWhollyWrapped(tokens) {
  if (tokens.length < 2) return false
  const first = tokens[0]
  const last = tokens[tokens.length - 1]
  if (first.type !== 'symbol' || first.value !== '(') return false
  if (last.type !== 'symbol' || last.value !== ')') return false
  if (last.depth !== first.depth) return false
  for (let index = 1; index < tokens.length; index += 1) {
    const token = tokens[index]
    if (token.type === 'symbol' && token.value === ')' && token.depth === first.depth) {
      return index === tokens.length - 1
    }
  }
  return false
}

function predicateSegments(tokens) {
  const segments = []
  for (let i = 0; i < tokens.length; i += 1) {
    if (!isWord(tokens[i], 'where') && !isWord(tokens[i], 'having') && !isWord(tokens[i], 'on')) continue
    const depth = tokens[i].depth
    let j = i + 1
    while (j < tokens.length) {
      const token = tokens[j]
      if (token.depth < depth) break
      if (token.depth === depth && token.type === 'word' && CLAUSE_STOP_WORDS.has(token.value.toLowerCase())) break
      j += 1
    }
    if (j > i + 1) segments.push(tokens.slice(i + 1, j))
  }
  return segments
}

function comparisonOps(segment) {
  const ops = []
  for (let i = 0; i < segment.length; i += 1) {
    const token = segment[i]
    if (token.type === 'symbol') {
      const next = segment[i + 1]
      if (next && next.type === 'symbol' && next.depth === token.depth && next.start === token.end) {
        const pair = token.value + next.value
        const op = pair === '>=' || pair === '<=' || pair === '<>' || pair === '!='
          ? pair
          : pair === '==' ? '=' : null
        if (op) {
          ops.push({ index: i, length: 2, op, depth: token.depth })
          i += 1
          continue
        }
      }
      if (token.value === '>' || token.value === '<' || token.value === '=') {
        ops.push({ index: i, length: 1, op: token.value, depth: token.depth })
      }
    } else if (token.type === 'word') {
      const word = token.value.toLowerCase()
      if (word === 'between' || word === 'in') ops.push({ index: i, length: 1, op: word, depth: token.depth })
    }
  }
  return ops
}

function isComparisonSymbol(token) {
  return token.type === 'symbol' && ['>', '<', '=', '!'].includes(token.value)
}

function collectLeftExpression(segment, opIndex, depth) {
  const collected = []
  let balance = 0
  for (let j = opIndex - 1; j >= 0; j -= 1) {
    const token = segment[j]
    if (token.depth < depth) break
    if (token.type === 'symbol' && token.value === ')' && token.depth === depth) {
      balance += 1
      collected.push(token)
      continue
    }
    if (token.type === 'symbol' && token.value === '(' && token.depth === depth) {
      if (balance > 0) {
        balance -= 1
        collected.push(token)
        continue
      }
      break
    }
    if (balance === 0 && token.depth === depth) {
      if (token.type === 'symbol' && token.value === ',') break
      if (token.type === 'word' && EXPRESSION_BOUNDARY_WORDS.has(token.value.toLowerCase())) break
      if (isComparisonSymbol(token)) break
    }
    collected.push(token)
  }
  return collected.reverse()
}

function collectRightExpression(segment, startIndex, depth) {
  const collected = []
  let balance = 0
  for (let j = startIndex; j < segment.length; j += 1) {
    const token = segment[j]
    if (token.depth < depth) break
    if (token.type === 'symbol' && token.value === '(' && token.depth === depth) {
      balance += 1
      collected.push(token)
      continue
    }
    if (token.type === 'symbol' && token.value === ')' && token.depth === depth) {
      if (balance > 0) {
        balance -= 1
        collected.push(token)
        continue
      }
      break
    }
    if (balance === 0 && token.depth === depth) {
      if (token.type === 'symbol' && token.value === ',') break
      if (token.type === 'word' && EXPRESSION_BOUNDARY_WORDS.has(token.value.toLowerCase())) break
      if (isComparisonSymbol(token)) break
    }
    collected.push(token)
  }
  return collected
}

function analyzeExpression(tokens, timeColumns) {
  const result = { timeColumn: false, timeFunction: false, relative: false, literal: false, empty: tokens.length === 0 }
  for (let i = 0; i < tokens.length; i += 1) {
    const token = tokens[i]
    if (token.type !== 'word' && token.type !== 'identifier') {
      if (token.type === 'string' && ISO_DATE_RE.test(token.value.trim())) result.literal = true
      continue
    }
    // A token followed by `.` is a table/schema qualifier, not a column.
    const next = tokens[i + 1]
    if (next && next.type === 'symbol' && next.value === '.') continue
    const lower = token.value.toLowerCase()
    if (isTimeColumnName(lower)) {
      result.timeColumn = true
      timeColumns.add(lower)
    }
    if (TIME_VALUE_FUNCTIONS.has(lower)) result.timeFunction = true
    if (RELATIVE_TIME_WORDS.has(lower)) result.relative = true
  }
  return result
}

function hasTimeColumnOnly(expr) {
  return expr.timeColumn && !expr.timeFunction && !expr.literal && !expr.relative
}

function segmentHasRelativeWord(segment) {
  return segment.some((token) => token.type === 'word' && RELATIVE_TIME_WORDS.has(token.value.toLowerCase()))
}

/**
 * Decide whether a SELECT/WITH query is scoped to a bounded time range.
 * Only queries that read at least one non-system table are "applicable";
 * SHOW/DESCRIBE/EXPLAIN, `SELECT 1`, CTE-only queries and information_schema
 * lookups are left alone. `hasLimit` inspects only a top-level LIMIT.
 */
export function analyzeTimeRange(sql) {
  if (typeof sql !== 'string' || sql.trim() === '') {
    return { statement: '', applicable: false, hasTimeFilter: false, relativeTime: false, hasLimit: false, tables: [], timeColumns: [] }
  }
  const tokens = tokenizeSql(sql.trim())
  const firstWord = tokens.find((token) => token.type === 'word')
  const statement = firstWord ? firstWord.value.toLowerCase() : ''
  const empty = {
    statement,
    applicable: false,
    hasTimeFilter: false,
    relativeTime: false,
    hasLimit: false,
    tables: [],
    timeColumns: [],
  }
  if (statement !== 'select' && statement !== 'with') return empty
  const ctes = cteNames(tokens)
  const tables = tableReferences(tokens, ctes)
  const significant = tokens.filter((token) => token.type !== 'semicolon')
  const baseDepth = isWhollyWrapped(significant) ? firstWord.depth : 0
  const hasLimit = hasTopLevelLimit(significant, baseDepth)
  if (tables.length === 0 || tables.every(isSystemTable)) {
    return { ...empty, hasLimit, tables }
  }
  const timeColumns = new Set()
  let hasTimeFilter = false
  let relativeTime = false
  for (const segment of predicateSegments(tokens)) {
    for (const op of comparisonOps(segment)) {
      if (op.op === 'between' || op.op === 'in') {
        const left = analyzeExpression(collectLeftExpression(segment, op.index, op.depth), timeColumns)
        if (!left.timeColumn && !left.timeFunction && !left.literal && !left.relative) continue
        hasTimeFilter = true
        if (left.relative || segmentHasRelativeWord(segment)) relativeTime = true
        continue
      }
      const left = analyzeExpression(collectLeftExpression(segment, op.index, op.depth), timeColumns)
      const right = analyzeExpression(collectRightExpression(segment, op.index + op.length, op.depth), timeColumns)
      const leftAnchor = left.timeColumn || left.timeFunction || left.literal || left.relative
      const rightAnchor = right.timeColumn || right.timeFunction || right.literal || right.relative
      // Time-column-to-time-column comparisons (joins such as a.ts = b.ts) do
      // not bound a scan; at least one side must be a value/relative time.
      const bounded = (leftAnchor && !right.empty && !hasTimeColumnOnly(right))
        || (rightAnchor && !left.empty && !hasTimeColumnOnly(left))
      if (!bounded) continue
      hasTimeFilter = true
      if (left.relative || right.relative) relativeTime = true
    }
  }
  return {
    statement,
    applicable: true,
    hasTimeFilter,
    relativeTime,
    hasLimit,
    tables,
    timeColumns: [...timeColumns],
  }
}

/**
 * Validate a single read-only statement. This is an application-level precheck
 * for clear feedback; the real boundary remains the database account's
 * privileges (documented in the README). It intentionally does not scan for
 * ordinary column names such as `comment` or `refresh`.
 */
export function validateReadOnlySql(sql, { requiredTable = '', requiredTableLabel = '表' } = {}) {
  if (typeof sql !== 'string' || sql.trim() === '') {
    fail('sql-invalid', 'SQL 不能为空。', 400)
  }
  const text = sql.trim()
  if (text.length > 20000) fail('sql-invalid', 'SQL 过长（上限 20000 个字符）。', 400)
  const tokens = tokenizeSql(text)
  const meaningful = tokens.filter((token) => token.type !== 'semicolon')
  if (meaningful.length === 0) fail('sql-invalid', 'SQL 不能为空。', 400)

  const lastMeaningfulIndex = tokens.reduce((last, token, index) => (
    token.type === 'semicolon' ? last : index
  ), -1)
  if (tokens.some((token, index) => token.type === 'semicolon' && index < lastMeaningfulIndex)) {
    fail('sql-readonly', '一次只能执行一条 SQL 语句。', 400)
  }

  const firstWordIndex = meaningful.findIndex((token) => token.type === 'word')
  if (firstWordIndex < 0) fail('sql-readonly', '仅允许只读查询（SELECT / WITH / SHOW / DESCRIBE）。', 400)
  if (meaningful.slice(0, firstWordIndex).some((token) => !(token.type === 'symbol' && token.value === '('))) {
    fail('sql-invalid', 'SQL 语句开头格式无效。', 400)
  }
  const firstWord = meaningful[firstWordIndex]
  const lead = firstWord.value.toLowerCase()
  if (!READ_STATEMENT_WORDS.has(lead)) {
    fail('sql-readonly', '仅允许只读查询（SELECT / WITH / SHOW / DESCRIBE）。', 400)
  }

  const baseDepth = firstWord.depth
  if (lead === 'select') {
    if (meaningful.some((token) => token.type === 'word'
      && token.depth === baseDepth && token.value.toLowerCase() === 'into')) {
      fail('sql-readonly', '查询包含不允许的 SELECT INTO 写法。', 400)
    }
  }
  if (lead === 'with') {
    const afterWith = meaningful.slice(firstWordIndex)
    const main = mainWordAfterWith(afterWith)
    if (main === null) fail('sql-invalid', '无法解析 WITH 查询的只读主语句。', 400)
    if (!WITH_MAIN_READ_WORDS.has(main.word)) {
      fail('sql-readonly', `WITH 查询的主语句不允许写入或管理操作：${main.word.toUpperCase()}。`, 400)
    }
    if (main.word === 'select') {
      const mainDepth = afterWith[main.index].depth
      if (afterWith.some((token, index) => index > main.index
        && token.type === 'word' && token.depth === mainDepth
        && token.value.toLowerCase() === 'into')) {
        fail('sql-readonly', '查询包含不允许的 SELECT INTO 写法。', 400)
      }
    }
    // Only statement positions (right after a `(` that opens a CTE/subquery
    // body) can start a write statement. Scanning every word would reject
    // ordinary columns named `update`, `delete` or `insert`.
    if (afterWith.some((token, index) => {
      if (token.type !== 'word' || !WITH_FORBIDDEN_WORDS.has(token.value.toLowerCase())) return false
      const previous = afterWith[index - 1]
      return Boolean(previous) && previous.type === 'symbol' && previous.value === '('
    })) {
      fail('sql-readonly', 'WITH 查询的子查询中不允许写入或管理语句。', 400)
    }
  }

  const placeholder = findSqlPlaceholder(text)
  if (placeholder) {
    const supported = DASHBOARD_TIME_RANGE_MACROS.map((name) => `{{${name}}}`).join('、')
    fail(
      'sql-placeholder',
      `SQL 不支持模板占位符「${placeholder}」：查询会按原文执行，不会替换变量。报表 SQL 只能使用受控时间宏 ${supported}（由宿主按看板时间范围和数据库引擎展开），其余情况请直接使用数据库原生的相对时间表达式（如 TDengine 的 WHERE ts >= NOW() - 24h、InfluxDB 3 的 WHERE time >= now() - INTERVAL '24 hours'），或写入明确的 ISO 时间范围。`,
      400,
    )
  }

  // Engine adapters may supply a table name that every read query must scope to.
  if (requiredTable) {
    const wanted = String(requiredTable).toLowerCase()
    const referenced = tokens.some((token) => (token.type === 'word' || token.type === 'identifier')
      && token.value.toLowerCase() === wanted)
    if (!referenced) {
      fail('sql-out-of-scope', `查询必须引用已配置的${requiredTableLabel}「${requiredTable}」。`, 400)
    }
  }
  return text
}

function limitCountTokenIndex(tokens, limitIndex) {
  const count = tokens[limitIndex + 1]
  if (!count || count.type !== 'number' || !/^\d+$/.test(count.value)) return null
  const after = tokens[limitIndex + 2]
  if (after && after.type === 'symbol' && after.value === ',') {
    const second = tokens[limitIndex + 3]
    return second && second.type === 'number' && /^\d+$/.test(second.value) ? limitIndex + 3 : null
  }
  return limitIndex + 1
}

/**
 * Bound the amount of data the database is asked to return. For SELECT/WITH
 * queries the top-level LIMIT (or an appended LIMIT) is set to maxRows + 1 so
 * the adapter can report truncation without downloading an unbounded result.
 * SHOW/DESCRIBE/EXPLAIN are left untouched.
 */
export function applyRowLimit(sql, maxRows) {
  const cap = Math.max(1, Math.floor(Number(maxRows))) + 1
  const tokens = tokenizeSql(sql)
  const significant = tokens.filter((token) => token.type !== 'semicolon')
  if (significant.length === 0) return sql
  const firstWordIndex = significant.findIndex((token) => token.type === 'word')
  if (firstWordIndex < 0) return sql
  const lead = significant[firstWordIndex].value.toLowerCase()
  if (lead !== 'select' && lead !== 'with') return sql
  const whollyWrapped = isWhollyWrapped(significant)
  // A parenthesized first branch such as `(SELECT ...) UNION (SELECT ...)`
  // has its top-level clauses at depth 0; only a wholly wrapped query has its
  // LIMIT one level inside the outer parentheses.
  const baseDepth = whollyWrapped ? significant[firstWordIndex].depth : 0
  const limitIndex = findTopLevelLimit(significant, baseDepth)
  if (limitIndex >= 0) {
    const countIndex = limitCountTokenIndex(significant, limitIndex)
    if (countIndex === null) return sql
    const count = significant[countIndex]
    const value = Number(count.value)
    if (!Number.isSafeInteger(value) || value <= cap) return sql
    return `${sql.slice(0, count.start)}${cap}${sql.slice(count.end)}`
  }

  // For a wholly parenthesized query the LIMIT belongs just inside the final
  // closing parenthesis, not after it.
  let insertAt = significant[significant.length - 1].end
  let core = significant
  while (isWhollyWrapped(core)) {
    insertAt = core[core.length - 1].start
    core = core.slice(1, -1)
  }
  return `${sql.slice(0, insertAt)} LIMIT ${cap}${sql.slice(insertAt)}`
}

export function quoteIdentifier(value) {
  return `\`${String(value).replace(/`/g, '``')}\``
}

export function sqlString(value) {
  return `'${String(value).replace(/'/g, "''")}'`
}
