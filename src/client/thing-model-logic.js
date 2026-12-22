/**
 * Pure thing-model source form rules: draft creation, RPC payload building
 * (including `name=value` entry parsing) and dictionary preview rows. Kept
 * free of React so tests and the editor view share one implementation.
 */

import { T } from './utils.js'

export const THING_MODEL_SCRIPT_EXAMPLE = [
  '{',
  '  "thingModels": [ $map(data.items, function($m) {',
  '    {',
  '      "thingModelCode": $m.code,',
  '      "thingModelName": $m.name,',
  '      "properties": [ $map($m.properties, function($p) {',
  '        {',
  '          "propertyCode": $p.code,',
  '          "propertyName": $p.name,',
  '          "unit": $p.unit,',
  '          "dataType": $p.dataType,',
  '          "accessMode": $p.accessMode,',
  '          "description": $p.description',
  '        }',
  '      }) ]',
  '    }',
  '  }) ]',
  '}',
].join('\n')

export const THING_MODEL_MAPPING_FIELDS = [
  { key: 'modelCode', labelKey: 'tm.field.map.modelCode' },
  { key: 'modelName', labelKey: 'tm.field.map.modelName' },
  { key: 'properties', labelKey: 'tm.field.map.properties' },
  { key: 'propertyCode', labelKey: 'tm.field.map.propertyCode' },
  { key: 'propertyName', labelKey: 'tm.field.map.propertyName' },
  { key: 'unit', labelKey: 'tm.field.map.unit', optional: true },
  { key: 'dataType', labelKey: 'tm.field.map.dataType', optional: true },
  { key: 'accessMode', labelKey: 'tm.field.map.accessMode', optional: true },
  { key: 'description', labelKey: 'tm.field.map.description', optional: true },
]

export function thingSourceDraft() {
  return {
    name: '', baseUrl: '', authType: 'apiKeyHeader', apiKey: '', hasApiKey: false, clearApiKey: false,
    authHeaderName: 'X-API-Key', authQueryName: 'api_key',
    method: 'GET', path: '', headersText: '', queryText: '', body: '', timeoutMs: '10000',
    paginationMode: 'none', itemsPath: 'data.items',
    pageParam: 'page', pageSizeParam: 'pageSize', pageStart: '1', pageSize: '100',
    totalPath: '', cursorParam: 'cursor', cursorPath: '', hasMorePath: '', maxPages: '20',
    transformMode: 'mapping', script: '',
    mapping: {
      modelCode: 'code', modelName: 'name', properties: 'properties',
      propertyCode: 'code', propertyName: 'name',
      unit: 'unit', dataType: 'dataType', description: 'description',
    },
  }
}

export function thingSourceDraftFrom(source) {
  const base = thingSourceDraft()
  const pagination = source.pagination || {}
  const transform = source.transform || {}
  const entriesText = (entries) => (Array.isArray(entries) ? entries : [])
    .map((entry) => `${entry.name}=${entry.value}`).join('\n')
  return {
    ...base,
    name: source.name || '',
    baseUrl: source.baseUrl || '',
    authType: source.authType || 'none',
    apiKey: '',
    hasApiKey: Boolean(source.hasApiKey),
    clearApiKey: false,
    authHeaderName: source.authConfig?.headerName || 'X-API-Key',
    authQueryName: source.authConfig?.queryName || 'api_key',
    method: source.method || 'GET',
    path: source.path || '',
    headersText: entriesText(source.headers),
    queryText: entriesText(source.query),
    body: source.body || '',
    timeoutMs: String(source.timeoutMs ?? 10000),
    paginationMode: pagination.mode || 'none',
    itemsPath: pagination.itemsPath || '',
    pageParam: pagination.pageParam || 'page',
    pageSizeParam: pagination.pageSizeParam || 'pageSize',
    pageStart: String(pagination.pageStart ?? 1),
    pageSize: String(pagination.pageSize ?? 100),
    totalPath: pagination.totalPath || '',
    cursorParam: pagination.cursorParam || 'cursor',
    cursorPath: pagination.cursorPath || '',
    hasMorePath: pagination.hasMorePath || '',
    maxPages: String(pagination.maxPages ?? 20),
    transformMode: transform.mode || 'mapping',
    script: transform.script || '',
    mapping: { ...base.mapping, ...(transform.mapping || {}) },
  }
}

export function thingSourcePayload(draft, editingId, t, copyFromId) {
  const parseEntries = (text) => {
    const entries = []
    const lines = String(text || '').split(/\r?\n/)
    for (let index = 0; index < lines.length; index += 1) {
      const line = lines[index].trim()
      if (!line) continue
      const eq = line.indexOf('=')
      if (eq < 1) throw new Error(T(t, 'tm.field.entryError', { line: index + 1 }))
      entries.push({ name: line.slice(0, eq).trim(), value: line.slice(eq + 1).trim() })
    }
    return entries
  }
  const payload = {
    name: draft.name,
    baseUrl: draft.baseUrl,
    authType: draft.authType,
    authConfig: { headerName: draft.authHeaderName, queryName: draft.authQueryName },
    apiKey: draft.authType === 'none' ? '' : draft.apiKey,
    clearApiKey: draft.authType === 'none' && draft.clearApiKey === true,
    method: draft.method,
    path: draft.path,
    headers: parseEntries(draft.headersText),
    query: parseEntries(draft.queryText),
    body: draft.method === 'POST' ? draft.body : '',
    timeoutMs: draft.timeoutMs,
    pagination: {
      mode: draft.paginationMode,
      itemsPath: draft.itemsPath,
      pageParam: draft.pageParam,
      pageSizeParam: draft.pageSizeParam,
      pageStart: draft.pageStart,
      pageSize: draft.pageSize,
      totalPath: draft.totalPath,
      cursorParam: draft.cursorParam,
      cursorPath: draft.cursorPath,
      hasMorePath: draft.hasMorePath,
      maxPages: draft.maxPages,
    },
    transform: { mode: draft.transformMode, mapping: draft.mapping, script: draft.script },
  }
  if (editingId) payload.id = editingId
  else if (copyFromId) payload.copyApiKeyFrom = copyFromId
  return payload
}

export function thingModelPreviewRows(thingModels, limit = 60) {
  const rows = []
  let total = 0
  for (const model of thingModels || []) {
    const properties = Array.isArray(model.properties) ? model.properties : []
    total += properties.length > 0 ? properties.length : 1
  }
  for (const model of thingModels || []) {
    const properties = Array.isArray(model.properties) ? model.properties : []
    if (properties.length === 0) {
      if (rows.length < limit) rows.push({ model, property: null })
      continue
    }
    for (const property of properties) {
      if (rows.length >= limit) break
      rows.push({ model, property })
    }
    if (rows.length >= limit) break
  }
  return { rows, total }
}

export function dictionaryPreviewRows(dictionary, limit = 240) {
  const byModel = new Map()
  for (const property of dictionary.properties || []) {
    if (!byModel.has(property.modelCode)) byModel.set(property.modelCode, [])
    byModel.get(property.modelCode).push(property)
  }
  const rows = []
  let truncated = false
  for (const model of dictionary.models || []) {
    const properties = byModel.get(model.code) || []
    const added = properties.length > 0 ? properties : [null]
    for (const property of added) {
      if (rows.length >= limit) {
        truncated = true
        break
      }
      rows.push({ model, property })
    }
    if (truncated) break
  }
  return { rows, truncated }
}
