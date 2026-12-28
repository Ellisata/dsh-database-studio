import { Worker } from 'node:worker_threads'
import { StudioError, makeId } from './store.js'
import { mergeDictionaryEntries } from '../shared/dictionary-entries.js'

export const THING_SOURCE_AUTH_TYPES = Object.freeze(['none', 'bearer', 'apiKeyHeader', 'apiKeyQuery'])
export const THING_SOURCE_PAGINATION_MODES = Object.freeze(['none', 'page', 'cursor'])
export const THING_SOURCE_TRANSFORM_MODES = Object.freeze(['mapping', 'jsonata'])
export const THING_SOURCE_CREDENTIAL_SCOPE = 'dsh-database-studio-thing-source'
export const THING_SOURCE_PENDING_SCOPE = 'dsh-database-studio-thing-source-pending'

const THING_SOURCE_METHODS = new Set(['GET', 'POST'])
const MAX_DICTIONARY_COLUMN_NAMES = 20
const MAX_DICTIONARY_COLUMN_NAME_LENGTH = 200
export const DEFAULT_DICTIONARY_COLUMNS = Object.freeze({
  model: Object.freeze(['thing_model_code']),
  property: Object.freeze(['property_code']),
})
const MAX_QUERY_ENTRIES = 50
const MAX_RESPONSE_BYTES = 2 * 1024 * 1024
const MAX_MODEL_COUNT = 2000
const MAX_PROPERTY_COUNT = 10000
const JSONATA_TIMEOUT_MS = 1500
const JSONATA_MAX_SCRIPT_LENGTH = 20000

export function thingSourceSecretKey(id) {
  return `${THING_SOURCE_CREDENTIAL_SCOPE}/${id}`
}

export function readThingSourceSecret(record) {
  if (!record || record.kind !== 'grant' || !isObject(record.payload)) return ''
  return typeof record.payload.apiKey === 'string' ? record.payload.apiKey : ''
}

export function makeThingSourceSecretRecord(apiKey) {
  return { kind: 'grant', payload: { apiKey } }
}

function fail(code, message, status = 400) {
  throw new StudioError(code, message, status)
}

function invalid(message) {
  fail('thing-source-invalid', message, 400)
}

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function stringValue(value) {
  if (typeof value === 'string') return value
  if (typeof value === 'number' && Number.isFinite(value)) return String(value)
  return ''
}

function boundedText(value, label, { required = false, max = 200 } = {}) {
  if (value !== undefined && value !== null && typeof value !== 'string' && typeof value !== 'number') {
    invalid(`${label}必须是文本。`)
  }
  const text = stringValue(value).trim()
  if (required && text === '') invalid(`请填写${label}。`)
  if (text.length > max) invalid(`${label}不能超过 ${max} 个字符。`)
  return text
}

function optionalText(value, label, max = 500) {
  return boundedText(value, label, { required: false, max })
}

function integerValue(value, label, { min, max, fallback }) {
  if (value === undefined || value === null || value === '') return fallback
  const number = Number(value)
  if (!Number.isInteger(number) || number < min || number > max) {
    invalid(`${label}必须是 ${min} 到 ${max} 的整数。`)
  }
  return number
}

function booleanValue(value) {
  return value === true
}

function normalizeEntries(value, label) {
  if (value === undefined || value === null) return []
  if (!Array.isArray(value)) invalid(`${label}必须是键值对列表。`)
  if (value.length > MAX_QUERY_ENTRIES) invalid(`${label}最多填写 ${MAX_QUERY_ENTRIES} 项。`)
  const entries = []
  for (const [index, raw] of value.entries()) {
    if (!isObject(raw)) invalid(`${label}第 ${index + 1} 项格式无效。`)
    const name = boundedText(raw.name, `${label}第 ${index + 1} 项名称`, { required: true, max: 200 })
    if (/[\u0000-\u0020\u007f]/.test(name)) invalid(`${label}第 ${index + 1} 项名称包含不允许的字符。`)
    const entryValue = boundedText(raw.value, `${label}第 ${index + 1} 项值`, { max: 2000 })
    entries.push({ name, value: entryValue })
  }
  return entries
}

function normalizeBaseUrl(value) {
  const text = boundedText(value, '接口地址', { required: true, max: 2000 })
  let url
  try {
    url = new URL(text)
  } catch {
    invalid('接口地址必须是有效的 HTTP(S) 地址。')
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') invalid('接口地址仅支持 HTTP 或 HTTPS。')
  if (url.username || url.password) invalid('不要在接口地址中写入用户名或密码；请使用鉴权配置。')
  if (url.search || url.hash) invalid('接口地址只填写基础地址，不要带查询参数或 # 片段。')
  return `${url.origin}${url.pathname}`.replace(/\/+$/, '')
}

function normalizePath(value) {
  const raw = typeof value === 'string' ? value.trim() : ''
  if (raw === '') return ''
  if (!raw.startsWith('/')) invalid('接口路径必须以 / 开头。')
  if (raw.includes('?') || raw.includes('#')) invalid('接口路径不要包含 ? 或 #；查询参数请填在固定查询参数中。')
  if (/[\u0000-\u001f\u007f]/.test(raw)) invalid('接口路径不能包含控制字符。')
  if (raw.startsWith('//')) invalid('接口路径不能以 // 开头。')
  if (raw.length > 2000) invalid('接口路径不能超过 2000 个字符。')
  return raw
}

function normalizeMapping(value, required = true) {
  const raw = isObject(value) ? value : {}
  const fields = {
    modelCode: '模型编码字段',
    modelName: '模型名称字段',
    properties: '属性列表字段',
    propertyCode: '属性编码字段',
    propertyName: '属性名称字段',
    unit: '单位字段',
    dataType: '数据类型字段',
    accessMode: '访问模式字段',
    description: '说明字段',
  }
  const mapping = {}
  for (const [key, label] of Object.entries(fields)) {
    const isRequired = required && ['modelCode', 'modelName', 'properties', 'propertyCode', 'propertyName'].includes(key)
    mapping[key] = boundedText(raw[key], label, { required: isRequired, max: 500 })
  }
  return mapping
}

/**
 * Validate one editable thing-model source. The API key is deliberately not
 * part of this shape: it lives in the host credential store.
 */
export function normalizeThingSourceDraft(input, existing, options = {}) {
  if (!isObject(input)) invalid('物模型源参数无效。')
  const requireName = options.requireName !== false
  const nameInput = input.name !== undefined ? input.name : existing?.name
  const name = requireName
    ? boundedText(nameInput, '物模型源名称', { required: true, max: 100 })
    : (boundedText(nameInput, '物模型源名称', { max: 100 }) || existing?.name || '未命名物模型源')
  const baseUrl = normalizeBaseUrl(input.baseUrl !== undefined ? input.baseUrl : existing?.baseUrl)
  const authType = (input.authType !== undefined ? input.authType : existing?.authType) || 'none'
  if (!THING_SOURCE_AUTH_TYPES.includes(authType)) invalid('不支持的鉴权方式。')
  const previousAuth = existing?.authConfig || {}
  const authConfig = isObject(input.authConfig) ? input.authConfig : previousAuth
  const authHeaderName = optionalText(authConfig.headerName, '密钥请求头名称', 200) || 'X-API-Key'
  const authQueryName = optionalText(authConfig.queryName, '密钥查询参数名', 200) || 'api_key'
  if (/[\u0000-\u0020\u007f]/.test(authHeaderName)) invalid('密钥请求头名称不能包含空白或控制字符。')
  if (/[\u0000-\u0020\u007f]/.test(authQueryName)) invalid('密钥查询参数名不能包含空白或控制字符。')

  const method = String(input.method !== undefined ? input.method : (existing?.method || 'GET')).toUpperCase()
  if (!THING_SOURCE_METHODS.has(method)) invalid('请求方法仅支持 GET 或 POST。')
  const path = normalizePath(input.path !== undefined ? input.path : (existing?.path || ''))
  const headers = normalizeEntries(input.headers !== undefined ? input.headers : (existing?.headers || []), '固定请求头')
  for (const [index, header] of headers.entries()) {
    if (!/^[!#$%&'*+\-.^_`|~0-9A-Za-z]+$/.test(header.name)) invalid(`固定请求头第 ${index + 1} 项名称无效。`)
    if (/[\r\n]/.test(header.value)) invalid(`固定请求头第 ${index + 1} 项值不能换行。`)
  }
  const query = normalizeEntries(input.query !== undefined ? input.query : (existing?.query || []), '固定查询参数')
  const body = optionalText(input.body !== undefined ? input.body : (existing?.body || ''), '请求体', 20000)
  if (body !== '') {
    try {
      JSON.parse(body)
    } catch {
      invalid('请求体必须是有效的 JSON。')
    }
  }
  const timeoutMs = integerValue(input.timeoutMs !== undefined ? input.timeoutMs : existing?.timeoutMs, '请求超时', {
    min: 1000, max: 30000, fallback: 10000,
  })

  const paginationInput = isObject(input.pagination) ? input.pagination : (existing?.pagination || {})
  const previousPagination = existing?.pagination || {}
  const paginationValue = (key) => (
    paginationInput[key] !== undefined ? paginationInput[key] : previousPagination[key]
  )
  const paginationMode = paginationInput.mode || existing?.pagination?.mode || 'none'
  if (!THING_SOURCE_PAGINATION_MODES.includes(paginationMode)) invalid('不支持的分页方式。')
  const itemsPath = boundedText(
    paginationInput.itemsPath !== undefined ? paginationInput.itemsPath : existing?.pagination?.itemsPath,
    '模型数组路径', { required: true, max: 500 },
  )
  const rawPageSizeParam = paginationValue('pageSizeParam')
  const pageSizeParam = rawPageSizeParam === undefined
    ? 'pageSize'
    : optionalText(rawPageSizeParam, '每页条数参数名', 200)
  const pagination = {
    mode: paginationMode,
    itemsPath,
    pageParam: optionalText(paginationValue('pageParam'), '页码参数名', 200) || 'page',
    pageSizeParam,
    pageStart: integerValue(
      paginationValue('pageStart'),
      '起始页码', { min: 0, max: 100000, fallback: 1 },
    ),
    pageSize: integerValue(
      paginationValue('pageSize'),
      '每页条数', { min: 1, max: 1000, fallback: 100 },
    ),
    totalPath: optionalText(paginationValue('totalPath'), '总数路径', 500),
    cursorParam: optionalText(paginationValue('cursorParam'), '游标参数名', 200) || 'cursor',
    cursorPath: optionalText(paginationValue('cursorPath'), '下一页游标路径', 500),
    hasMorePath: optionalText(paginationValue('hasMorePath'), 'hasMore 字段路径', 500),
    maxPages: integerValue(
      paginationValue('maxPages'),
      '最多请求页数', { min: 1, max: 50, fallback: 20 },
    ),
  }
  if (pagination.mode === 'page') {
    if (/[\u0000-\u0020\u007f]/.test(pagination.pageParam)) invalid('页码参数名不能包含空白或控制字符。')
    if (/[\u0000-\u0020\u007f]/.test(pagination.pageSizeParam)) invalid('每页条数参数名不能包含空白或控制字符。')
    if (!pagination.pageSizeParam) invalid('页码分页需要填写每页条数参数名。')
  }
  if (pagination.mode === 'cursor') {
    if (/[\u0000-\u0020\u007f]/.test(pagination.cursorParam)) invalid('游标参数名不能包含空白或控制字符。')
    if (!pagination.cursorPath) invalid('游标分页需要填写下一页游标路径。')
    if (pagination.pageSizeParam && /[\u0000-\u0020\u007f]/.test(pagination.pageSizeParam)) {
      invalid('每页条数参数名不能包含空白或控制字符。')
    }
  }

  const transformInput = isObject(input.transform) ? input.transform : (existing?.transform || {})
  const transformMode = transformInput.mode || existing?.transform?.mode || 'mapping'
  if (!THING_SOURCE_TRANSFORM_MODES.includes(transformMode)) invalid('不支持的响应转换方式。')
  const mapping = normalizeMapping(
    transformInput.mapping !== undefined ? transformInput.mapping : existing?.transform?.mapping,
    transformMode === 'mapping',
  )
  const script = boundedText(
    transformInput.script !== undefined ? transformInput.script : existing?.transform?.script,
    'JSONata 脚本', { max: JSONATA_MAX_SCRIPT_LENGTH },
  )
  if (transformMode === 'jsonata' && script === '') invalid('JSONata 模式需要填写转换脚本。')

  const previous = existing || {
    id: options.id || makeId('thing'),
    createdAt: new Date().toISOString(),
  }
  const previousStamp = Date.parse(previous.updatedAt || '')
  const now = new Date(Number.isFinite(previousStamp)
    ? Math.max(Date.now(), previousStamp + 1)
    : Date.now()).toISOString()
  return {
    id: previous.id,
    name,
    baseUrl,
    authType,
    authConfig: { headerName: authHeaderName, queryName: authQueryName },
    method,
    path,
    query,
    headers,
    body: method === 'POST' ? body : '',
    timeoutMs,
    pagination,
    transform: { mode: transformMode, mapping, script },
    createdAt: previous.createdAt || now,
    updatedAt: now,
  }
}

function parsePath(path) {
  const text = String(path || '').trim()
  if (text === '') return []
  let rest = text
  if (rest.startsWith('$')) rest = rest.slice(1)
  if (rest.startsWith('.')) rest = rest.slice(1)
  const tokens = []
  let index = 0
  while (index < rest.length) {
    if (rest[index] === '.') { index += 1; continue }
    if (rest[index] === '[') {
      let end = index + 1
      let quote = ''
      if (rest[end] === '"' || rest[end] === "'") {
        quote = rest[end]
        end += 1
        let value = ''
        let escaped = false
        while (end < rest.length) {
          const char = rest[end]
          if (escaped) { value += char; escaped = false; end += 1; continue }
          if (char === '\\') { escaped = true; end += 1; continue }
          if (char === quote) break
          value += char
          end += 1
        }
        if (end >= rest.length || rest[end] !== quote) throw new Error('路径中的方括号引号未闭合。')
        end += 1
        if (rest[end] !== ']') throw new Error('路径中的方括号未闭合。')
        tokens.push(value)
        index = end + 1
        continue
      }
      const close = rest.indexOf(']', end)
      if (close < 0) throw new Error('路径中的方括号未闭合。')
      const inner = rest.slice(end, close).trim()
      if (/^\d+$/.test(inner)) tokens.push(Number(inner))
      else if ((inner.startsWith('"') && inner.endsWith('"')) || (inner.startsWith("'") && inner.endsWith("'"))) {
        tokens.push(inner.slice(1, -1))
      } else throw new Error('方括号中只能是数组下标或带引号的字段名。')
      index = close + 1
      continue
    }
    let end = index
    while (end < rest.length && rest[end] !== '.' && rest[end] !== '[') end += 1
    const token = rest.slice(index, end)
    if (token === '') throw new Error('路径中存在空字段。')
    tokens.push(token)
    index = end
  }
  return tokens
}

// Mapping a large batch reads the same few paths thousands of times; cache
// the parsed token lists (bounded) instead of re-parsing each lookup.
const pathTokenCache = new Map()
const MAX_PATH_CACHE = 500

function pathTokens(path) {
  const key = String(path ?? '')
  let tokens = pathTokenCache.get(key)
  if (tokens === undefined) {
    tokens = parsePath(key)
    if (pathTokenCache.size >= MAX_PATH_CACHE) pathTokenCache.clear()
    pathTokenCache.set(key, tokens)
  }
  return tokens
}

function valueAtPath(value, path) {
  const tokens = pathTokens(path)
  let current = value
  for (const token of tokens) {
    if (current === null || current === undefined) return undefined
    if (typeof token === 'number') {
      if (!Array.isArray(current)) return undefined
      current = current[token]
    } else {
      if (typeof current !== 'object') return undefined
      current = current[token]
    }
  }
  return current
}

function normalizeThingModels(raw, options = {}) {
  const context = options.context || ''
  if (!isObject(raw)) invalid(`${context}JSONata 脚本必须返回对象 { thingModels: [...] }。`)
  if (!Array.isArray(raw.thingModels)) invalid(`${context}缺少 thingModels 数组。`)
  if (raw.thingModels.length > MAX_MODEL_COUNT) invalid(`${context}物模型数量超过 ${MAX_MODEL_COUNT} 个上限。`)
  const models = []
  const seenModels = new Set()
  let propertyCount = 0
  for (const [modelIndex, modelRaw] of raw.thingModels.entries()) {
    const where = `${context}第 ${modelIndex + 1} 个物模型`
    if (!isObject(modelRaw)) invalid(`${where}不是对象。`)
    const code = boundedText(modelRaw.thingModelCode, `${where}的 thingModelCode`, { required: true, max: 256 })
    const name = boundedText(modelRaw.thingModelName, `${where}的 thingModelName`, { required: true, max: 500 })
    if (seenModels.has(code)) invalid(`${where}的物模型编码「${code}」重复。`)
    seenModels.add(code)
    if (!Array.isArray(modelRaw.properties)) invalid(`${where}的 properties 必须是数组。`)
    const properties = []
    const seenProperties = new Set()
    for (const [propertyIndex, propertyRaw] of modelRaw.properties.entries()) {
      const propertyWhere = `${where}的第 ${propertyIndex + 1} 个属性`
      if (!isObject(propertyRaw)) invalid(`${propertyWhere}不是对象。`)
      const propertyCode = boundedText(propertyRaw.propertyCode, `${propertyWhere}的 propertyCode`, { required: true, max: 256 })
      const propertyName = boundedText(propertyRaw.propertyName, `${propertyWhere}的 propertyName`, { required: true, max: 500 })
      if (seenProperties.has(propertyCode)) invalid(`${where}的属性编码「${propertyCode}」重复。`)
      seenProperties.add(propertyCode)
      propertyCount += 1
      if (propertyCount > MAX_PROPERTY_COUNT) invalid(`属性总数超过 ${MAX_PROPERTY_COUNT} 个上限。`)
      properties.push({
        propertyCode,
        propertyName,
        unit: optionalText(propertyRaw.unit, `${propertyWhere}的 unit`, 100),
        dataType: optionalText(propertyRaw.dataType, `${propertyWhere}的 dataType`, 100),
        accessMode: optionalText(propertyRaw.accessMode, `${propertyWhere}的 accessMode`, 100),
        description: optionalText(propertyRaw.description, `${propertyWhere}的 description`, 1000),
      })
    }
    models.push({ thingModelCode: code, thingModelName: name, properties })
  }
  return { thingModels: models, modelCount: models.length, propertyCount }
}

function mappingBatch(source, rawResponse) {
  const itemsPath = source.pagination.itemsPath
  let rawItems
  try {
    rawItems = valueAtPath(rawResponse, itemsPath)
  } catch (error) {
    invalid(`模型数组路径无效：${error.message}`)
  }
  if (!Array.isArray(rawItems)) {
    invalid(`模型数组路径「${itemsPath}」没有命中数组；请检查响应结构和该路径。`)
  }
  const mapping = source.transform.mapping
  const read = (item, path, label, context, required = false) => {
    let value
    try {
      value = valueAtPath(item, path)
    } catch (error) {
      invalid(`${context}的${label}路径无效：${error.message}`)
    }
    if (required && (value === undefined || value === null)) invalid(`${context}的${label}路径「${path}」未命中。`)
    return value
  }
  const thingModels = rawItems.map((item, index) => {
    const context = `第 ${index + 1} 个模型`
    if (!isObject(item)) invalid(`${context}不是对象。`)
    const rawProperties = read(item, mapping.properties, '属性列表字段', context, true)
    if (!Array.isArray(rawProperties)) invalid(`${context}的 properties 路径「${mapping.properties}」不是数组。`)
    return {
      thingModelCode: read(item, mapping.modelCode, '模型编码字段', context, true),
      thingModelName: read(item, mapping.modelName, '模型名称字段', context, true),
      properties: rawProperties.map((property, propertyIndex) => {
        const propertyContext = `${context}的第 ${propertyIndex + 1} 个属性`
        if (!isObject(property)) invalid(`${propertyContext}不是对象。`)
        return {
          propertyCode: read(property, mapping.propertyCode, '属性编码字段', propertyContext, true),
          propertyName: read(property, mapping.propertyName, '属性名称字段', propertyContext, true),
          ...(mapping.unit ? { unit: read(property, mapping.unit, '单位字段', propertyContext) } : {}),
          ...(mapping.dataType ? { dataType: read(property, mapping.dataType, '数据类型字段', propertyContext) } : {}),
          ...(mapping.accessMode ? { accessMode: read(property, mapping.accessMode, '访问模式字段', propertyContext) } : {}),
          ...(mapping.description ? { description: read(property, mapping.description, '说明字段', propertyContext) } : {}),
        }
      }),
    }
  })
  return { thingModels }
}

async function evaluateJsonata(script, input, signal) {
  let worker
  let timer
  let abortListener
  let cancelled = false
  try {
    worker = new Worker(new URL('./thing-model-script-worker.js', import.meta.url), {
      workerData: { script, input },
      resourceLimits: { maxOldGenerationSizeMb: 32, maxYoungGenerationSizeMb: 16 },
    })
    if (signal) {
      abortListener = () => {
        cancelled = true
        worker.terminate().catch(() => {})
      }
      if (signal.aborted) abortListener()
      else signal.addEventListener('abort', abortListener, { once: true })
    }
    const message = await new Promise((resolve, reject) => {
      let settled = false
      const cancelError = () => new StudioError('query-cancelled', '查询已取消。', 400)
      timer = setTimeout(() => {
        if (settled) return
        settled = true
        reject(new StudioError('thing-source-script', `JSONata 执行超过 ${JSONATA_TIMEOUT_MS} ms，已终止。`, 400))
        worker.terminate().catch(() => {})
      }, JSONATA_TIMEOUT_MS)
      worker.once('message', (value) => {
        if (settled) return
        settled = true
        resolve(value)
      })
      worker.once('error', (error) => {
        if (settled) return
        settled = true
        reject(cancelled || signal?.aborted
          ? cancelError()
          : new StudioError('thing-source-script', `JSONata 执行失败：${error.message}`, 400))
      })
      worker.once('exit', (code) => {
        if (settled) return
        settled = true
        reject(cancelled || signal?.aborted
          ? cancelError()
          : new StudioError('thing-source-script', `JSONata 执行器已退出（代码 ${code}）。`, 400))
      })
    })
    if (!message || message.ok !== true) {
      const detail = message?.error?.message || '未知脚本错误'
      const position = Number.isInteger(message?.error?.position) ? `（位置 ${message.error.position}）` : ''
      throw new StudioError('thing-source-script', `JSONata 表达式错误${position}：${detail}`, 400)
    }
    return message.result
  } finally {
    clearTimeout(timer)
    if (signal && abortListener) signal.removeEventListener('abort', abortListener)
    if (worker) await worker.terminate().catch(() => {})
  }
}

async function transformPage(source, rawResponse, options = {}) {
  if (source.transform.mode === 'mapping') {
    return normalizeThingModels(mappingBatch(source, rawResponse), { context: options.context || '' })
  }
  const result = await evaluateJsonata(source.transform.script, rawResponse, options.signal)
  return normalizeThingModels(result, { context: options.context || '' })
}

function requestUrl(source, extraQuery) {
  const base = new URL(source.baseUrl)
  let requestUrl
  try {
    requestUrl = new URL(`${source.baseUrl}${source.path || ''}`)
  } catch {
    invalid('接口地址和路径无法组成有效 URL。')
  }
  if (requestUrl.origin !== base.origin) invalid('接口路径不能跳转到其他域名。')
  for (const entry of source.query) requestUrl.searchParams.append(entry.name, entry.value)
  for (const [name, value] of Object.entries(extraQuery)) {
    if (value !== undefined && value !== null && value !== '') requestUrl.searchParams.set(name, String(value))
  }
  return requestUrl
}

function readTotal(value) {
  if (typeof value === 'number' && Number.isFinite(value) && value >= 0) return value
  if (typeof value === 'string' && value.trim() !== '' && Number.isFinite(Number(value))) return Number(value)
  return null
}

function readBooleanFlag(value) {
  if (typeof value === 'boolean') return value
  if (value === 'true') return true
  if (value === 'false') return false
  return null
}

function envelopeFeedback(payload) {
  if (!isObject(payload)) return null
  const hasCode = Object.prototype.hasOwnProperty.call(payload, 'code')
    && payload.code !== undefined && payload.code !== null && String(payload.code).trim() !== ''
  const code = hasCode ? String(payload.code).trim() : ''
  const msg = typeof payload.msg === 'string' ? payload.msg.trim() : ''
  if (!hasCode && msg === '') return null
  return { code, msg }
}

function formatEnvelopeFeedback(feedback) {
  if (!feedback) return ''
  const code = feedback.code ? `（code=${feedback.code}）` : ''
  const message = feedback.msg ? `：${feedback.msg}` : ''
  return `${code}${message}`
}

function businessEnvelopeFailure(payload) {
  if (!isObject(payload)) return null
  if (typeof payload.isSuccess === 'boolean') {
    if (payload.isSuccess) return null
    return envelopeFeedback(payload) || { code: '', msg: '' }
  }
  // Compatible gateways may omit isSuccess but still return the code/msg envelope.
  if (!Object.prototype.hasOwnProperty.call(payload, 'code') || typeof payload.msg !== 'string') return null
  return String(payload.code).trim() === '0' ? null : (envelopeFeedback(payload) || { code: '', msg: '' })
}

async function readResponseText(response) {
  const length = Number(response.headers.get('content-length'))
  if (Number.isFinite(length) && length > MAX_RESPONSE_BYTES) {
    fail('thing-source-response', `接口响应超过 ${MAX_RESPONSE_BYTES} 字节上限。`, 400)
  }
  if (!response.body || typeof response.body.getReader !== 'function') {
    const text = await response.text()
    if (Buffer.byteLength(text, 'utf8') > MAX_RESPONSE_BYTES) {
      fail('thing-source-response', `接口响应超过 ${MAX_RESPONSE_BYTES} 字节上限。`, 400)
    }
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
        fail('thing-source-response', `接口响应超过 ${MAX_RESPONSE_BYTES} 字节上限。`, 400)
      }
      chunks.push(Buffer.from(value))
    }
  } finally {
    reader.releaseLock()
  }
  return Buffer.concat(chunks).toString('utf8')
}

async function requestJson(source, apiKey, extraQuery, options = {}) {
  const requestUrlValue = requestUrl(source, extraQuery)
  const headers = new Headers()
  for (const entry of source.headers) headers.set(entry.name, entry.value)
  if (!headers.has('Accept')) headers.set('Accept', 'application/json')
  if (source.method === 'POST' && source.body !== '') headers.set('Content-Type', 'application/json')
  if (source.authType === 'bearer') {
    if (!apiKey) fail('thing-source-auth', '未提供 OpenAPI 密钥。', 400)
    headers.set('Authorization', `Bearer ${apiKey}`)
  } else if (source.authType === 'apiKeyHeader') {
    if (!apiKey) fail('thing-source-auth', '未提供 OpenAPI 密钥。', 400)
    headers.set(source.authConfig.headerName, apiKey)
  } else if (source.authType === 'apiKeyQuery') {
    if (!apiKey) fail('thing-source-auth', '未提供 OpenAPI 密钥。', 400)
    requestUrlValue.searchParams.set(source.authConfig.queryName, apiKey)
  }
  const controller = new AbortController()
  let timedOut = false
  const timer = setTimeout(() => { timedOut = true; controller.abort() }, source.timeoutMs)
  const onAbort = () => controller.abort()
  if (options.signal) {
    if (options.signal.aborted) controller.abort()
    else options.signal.addEventListener('abort', onAbort, { once: true })
  }
  const started = Date.now()
  try {
    let response
    try {
      response = await fetch(requestUrlValue, {
        method: source.method,
        headers,
        body: source.method === 'POST' && source.body !== '' ? source.body : undefined,
        redirect: 'error',
        signal: controller.signal,
      })
    } catch (error) {
      if (timedOut) fail('thing-source-timeout', `请求超时（${source.timeoutMs} ms）。`, 400)
      if (options.signal && options.signal.aborted) fail('query-cancelled', '查询已取消。', 400)
      fail('thing-source-network', `请求开放接口失败：${error?.message || String(error)}`, 400)
    }
    let text
    try {
      text = await readResponseText(response)
    } catch (error) {
      if (timedOut) fail('thing-source-timeout', `读取响应超时（${source.timeoutMs} ms）。`, 400)
      if (options.signal && options.signal.aborted) fail('query-cancelled', '查询已取消。', 400)
      throw error
    }
    if (!response.ok) {
      const snippet = text.replace(/\s+/g, ' ').slice(0, 240)
      let detail = ''
      try {
        detail = formatEnvelopeFeedback(envelopeFeedback(JSON.parse(text)))
      } catch {
        // A non-JSON HTTP error still falls back to the short response snippet.
      }
      fail('thing-source-http', `开放接口返回 HTTP ${response.status}${detail || (snippet ? `：${snippet}` : '')}`, 400)
    }
    if (text.trim() === '') fail('thing-source-response', '开放接口返回了空响应，无法解析 JSON。', 400)
    let payload
    try {
      payload = JSON.parse(text)
    } catch {
      fail('thing-source-response', '开放接口返回的内容不是有效的 JSON。', 400)
    }
    const failure = businessEnvelopeFailure(payload)
    if (failure) {
      fail('thing-source-business', `开放接口返回业务失败${formatEnvelopeFeedback(failure) || '（isSuccess=false）'}。`, 400)
    }
    return { value: payload, status: response.status, elapsedMs: Date.now() - started }
  } finally {
    clearTimeout(timer)
    if (options.signal) options.signal.removeEventListener('abort', onAbort)
  }
}

/**
 * Fetch and normalize every page of a thing-model source. Network errors are
 * mapped to StudioError; the API key is only used in request headers/query and
 * is never included in returned diagnostics.
 */
export async function fetchThingModels(source, apiKey, options = {}) {
  const pages = []
  const allModels = []
  const seenModels = new Set()
  const { pagination } = source
  const maxPages = pagination.mode === 'none' ? 1 : pagination.maxPages
  let page = pagination.pageStart
  let cursor = ''
  let rawSeen = 0
  let elapsedMs = 0
  for (let pageIndex = 0; pageIndex < maxPages; pageIndex += 1) {
    const extraQuery = {}
    if (pagination.mode === 'page') {
      extraQuery[pagination.pageParam] = page
      extraQuery[pagination.pageSizeParam] = pagination.pageSize
    } else if (pagination.mode === 'cursor') {
      if (pagination.pageSizeParam) extraQuery[pagination.pageSizeParam] = pagination.pageSize
      if (cursor !== '') extraQuery[pagination.cursorParam] = cursor
    }
    const result = await requestJson(source, apiKey, extraQuery, options)
    elapsedMs += result.elapsedMs
    pages.push({ pageIndex: pageIndex + 1, status: result.status, elapsedMs: result.elapsedMs })
    let rawItems
    try {
      rawItems = valueAtPath(result.value, pagination.itemsPath)
    } catch (error) {
      invalid(`模型数组路径无效：${error.message}`)
    }
    if (!Array.isArray(rawItems)) {
      invalid(`模型数组路径「${pagination.itemsPath}」没有命中数组；请检查响应结构和该路径。`)
    }
    rawSeen += rawItems.length
    const batch = await transformPage(source, result.value, {
      context: `第 ${pageIndex + 1} 页：`,
      signal: options.signal,
    })
    for (const model of batch.thingModels) {
      if (seenModels.has(model.thingModelCode)) {
        invalid(`物模型编码「${model.thingModelCode}」重复；请检查分页参数或响应结构。`)
      }
      seenModels.add(model.thingModelCode)
      allModels.push(model)
    }
    if (pagination.mode === 'none') break
    let done = false
    if (pagination.mode === 'page') {
      if (rawItems.length === 0) done = true
      else {
        let total = null
        if (pagination.totalPath) {
          try {
            total = readTotal(valueAtPath(result.value, pagination.totalPath))
          } catch (error) {
            invalid(`总数路径无效：${error.message}`)
          }
        }
        if (total !== null) done = rawSeen >= total
        else done = rawItems.length < pagination.pageSize
      }
      page += 1
    } else if (pagination.mode === 'cursor') {
      let nextCursor
      try {
        nextCursor = valueAtPath(result.value, pagination.cursorPath)
      } catch (error) {
        invalid(`下一页游标路径无效：${error.message}`)
      }
      let hasMore = null
      if (pagination.hasMorePath) {
        let rawHasMore
        try {
          rawHasMore = valueAtPath(result.value, pagination.hasMorePath)
        } catch (error) {
          invalid(`hasMore 字段路径无效：${error.message}`)
        }
        hasMore = readBooleanFlag(rawHasMore)
        if (hasMore === null) {
          invalid(`hasMore 字段路径「${pagination.hasMorePath}」没有命中布尔值。`)
        }
      }
      const nextCursorText = typeof nextCursor === 'string' ? nextCursor : stringValue(nextCursor)
      const hasCursor = nextCursorText !== ''
      if (hasMore === false) done = true
      else if (hasMore === true && !hasCursor) {
        invalid('接口标记分页仍有下一页，但没有返回下一页游标；请检查下一页游标路径。')
      } else if (!hasCursor) {
        done = true
      } else {
        cursor = nextCursorText
      }
      if (rawItems.length === 0) done = true
    }
    if (done) break
    if (pageIndex + 1 >= maxPages) {
      invalid(`分页达到最多请求页数 ${maxPages} 后仍有下一页；请调大每页条数或最多请求页数，避免不完整同步。`)
    }
  }
  if (allModels.length > MAX_MODEL_COUNT) invalid(`物模型数量超过 ${MAX_MODEL_COUNT} 个上限。`)
  let propertyCount = 0
  for (const model of allModels) propertyCount += model.properties.length
  return {
    thingModels: allModels,
    modelCount: allModels.length,
    propertyCount,
    pageCount: pages.length,
    pages,
    elapsedMs,
  }
}

/** Build dictionary rows from a validated fixed-schema batch. */
export function dictionaryRowsFromModels(thingModels) {
  const models = []
  const properties = []
  for (const model of thingModels || []) {
    models.push({ code: model.thingModelCode, name: model.thingModelName })
    for (const property of model.properties || []) {
      properties.push({
        modelCode: model.thingModelCode,
        propertyCode: property.propertyCode,
        name: property.propertyName,
        unit: property.unit || '',
        dataType: property.dataType || '',
        accessMode: property.accessMode || '',
        description: property.description || '',
      })
    }
  }
  return { models, properties }
}

function dictionaryColumnList(value, label) {
  if (value === undefined || value === null) return null
  const rawItems = Array.isArray(value)
    ? value
    : (typeof value === 'string' ? value.split(/[\r\n,，]+/) : null)
  if (rawItems === null) invalid(`${label}必须是列名数组或以逗号、换行分隔的文本。`)
  const names = []
  const seen = new Set()
  for (const [index, raw] of rawItems.entries()) {
    if (raw !== undefined && raw !== null && typeof raw !== 'string' && typeof raw !== 'number') {
      invalid(`${label}第 ${index + 1} 项必须是文本。`)
    }
    const name = stringValue(raw).trim()
    if (name === '') continue
    if (/[\u0000-\u001f\u007f]/.test(name)) invalid(`${label}第 ${index + 1} 项包含不允许的字符。`)
    if (name.length > MAX_DICTIONARY_COLUMN_NAME_LENGTH) {
      invalid(`${label}第 ${index + 1} 项不能超过 ${MAX_DICTIONARY_COLUMN_NAME_LENGTH} 个字符。`)
    }
    const key = name.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    names.push(name)
  }
  if (names.length > MAX_DICTIONARY_COLUMN_NAMES) {
    invalid(`${label}最多填写 ${MAX_DICTIONARY_COLUMN_NAMES} 个列名。`)
  }
  return names
}

/**
 * Validate custom translation column names for one dictionary. Missing keys
 * keep the historical defaults; an explicit empty list disables translation
 * for that column type.
 */
export function normalizeDictionaryColumns(input) {
  if (input !== undefined && input !== null && !isObject(input)) invalid('编码字典列名参数无效。')
  const raw = isObject(input) ? input : {}
  const model = dictionaryColumnList(raw.model, '模型编码列名')
  const property = dictionaryColumnList(raw.property, '属性编码列名')
  return {
    model: model === null ? [...DEFAULT_DICTIONARY_COLUMNS.model] : model,
    property: property === null ? [...DEFAULT_DICTIONARY_COLUMNS.property] : property,
  }
}

/** Read column settings from a stored dictionary; legacy entries use defaults. */
export function dictionaryColumnsOrDefaults(dictionary) {
  const stored = isObject(dictionary) && isObject(dictionary.columns) ? dictionary.columns : {}
  const pick = (value, fallback) => {
    if (!Array.isArray(value)) return [...fallback]
    return value
      .filter((name) => typeof name === 'string' && name.trim() !== '')
      .map((name) => name.trim())
  }
  return {
    model: pick(stored.model, DEFAULT_DICTIONARY_COLUMNS.model),
    property: pick(stored.property, DEFAULT_DICTIONARY_COLUMNS.property),
  }
}

/** Validate one manually entered model entry. */
export function normalizeManualModelEntry(raw) {
  if (!isObject(raw)) invalid('手动物模型参数无效。')
  return {
    code: boundedText(raw.code, '模型编码', { required: true, max: 256 }),
    name: boundedText(raw.name, '模型名称', { required: true, max: 500 }),
  }
}

/** Validate one manually entered property entry. */
export function normalizeManualPropertyEntry(raw) {
  if (!isObject(raw)) invalid('手动属性参数无效。')
  return {
    modelCode: boundedText(raw.modelCode, '所属模型编码', { required: true, max: 256 }),
    propertyCode: boundedText(raw.propertyCode, '属性编码', { required: true, max: 256 }),
    name: boundedText(raw.name, '属性名称', { required: true, max: 500 }),
    unit: optionalText(raw.unit, '单位', 100),
    dataType: optionalText(raw.dataType, '数据类型', 100),
    accessMode: optionalText(raw.accessMode, '访问模式', 100),
    description: optionalText(raw.description, '说明', 1000),
  }
}

/** Read manual entries from a stored dictionary; legacy entries have none. */
export function dictionaryManualOrDefaults(dictionary) {
  const manual = isObject(dictionary) && isObject(dictionary.manual) ? dictionary.manual : {}
  const entries = (value) => (Array.isArray(value) ? value.filter(isObject).map((entry) => ({ ...entry })) : [])
  return {
    models: entries(manual.models),
    properties: entries(manual.properties),
  }
}

/** Enforce the same model/property caps on the merged synced + manual view. */
export function assertDictionaryLimits(dictionary) {
  const merged = mergeDictionaryEntries(dictionary)
  if (merged.models.length > MAX_MODEL_COUNT) invalid(`物模型数量超过 ${MAX_MODEL_COUNT} 个上限。`)
  if (merged.properties.length > MAX_PROPERTY_COUNT) invalid(`属性总数超过 ${MAX_PROPERTY_COUNT} 个上限。`)
}

/**
 * Build a compact label lookup for query results from one connection
 * dictionary. Callers that already merged the dictionary may pass the result
 * to avoid merging a large dictionary twice.
 */
export function buildDictionaryLookup(dictionary, premerged) {
  const modelNames = Object.create(null)
  const propertyNames = Object.create(null)
  if (!dictionary) return { modelNames, propertyNames }
  const merged = premerged || mergeDictionaryEntries(dictionary)
  for (const model of merged.models) {
    if (model && typeof model.code === 'string' && typeof model.name === 'string') modelNames[model.code] = model.name
  }
  for (const property of merged.properties) {
    if (!property || typeof property.modelCode !== 'string' || typeof property.propertyCode !== 'string') continue
    if (!Object.prototype.hasOwnProperty.call(propertyNames, property.modelCode)) {
      propertyNames[property.modelCode] = Object.create(null)
    }
    propertyNames[property.modelCode][property.propertyCode] = property.name
  }
  return { modelNames, propertyNames }
}
