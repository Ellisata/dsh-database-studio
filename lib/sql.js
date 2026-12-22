import { StudioError } from './store.js'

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
    return tokens[i] && tokens[i].type === 'word' ? tokens[i].value.toLowerCase() : null
  }
  return null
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
    if (!WITH_MAIN_READ_WORDS.has(main)) {
      fail('sql-readonly', `WITH 查询的主语句不允许写入或管理操作：${main.toUpperCase()}。`, 400)
    }
    if (afterWith.some((token) => token.type === 'word'
      && WITH_FORBIDDEN_WORDS.has(token.value.toLowerCase()))) {
      fail('sql-readonly', 'WITH 查询的子查询中不允许写入或管理语句。', 400)
    }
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
  const baseDepth = significant[firstWordIndex].depth
  const limitIndex = significant.findIndex((token) => token.type === 'word'
    && token.depth === baseDepth && token.value.toLowerCase() === 'limit')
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
  while (core.length >= 2
    && core[0].type === 'symbol' && core[0].value === '('
    && core[core.length - 1].type === 'symbol' && core[core.length - 1].value === ')'
    && core[core.length - 1].depth === core[0].depth) {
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
