import { buildDictionaryLookup, dictionaryColumnsOrDefaults } from './thing-models.js'
import { mergeDictionaryEntries } from '../shared/dictionary-entries.js'

function columnIndexes(columns, names) {
  const wanted = new Set((names || []).map((name) => String(name).toLowerCase()))
  if (wanted.size === 0) return []
  const indexes = []
  for (const [index, column] of columns.entries()) {
    if (wanted.has(String(column?.name || '').toLowerCase())) indexes.push(index)
  }
  return indexes
}

/** Pair a property column with the closest configured model column. */
function nearestModelIndex(modelIndexes, propertyIndex) {
  let best = -1
  let bestDistance = Infinity
  for (const modelIndex of modelIndexes) {
    const distance = Math.abs(modelIndex - propertyIndex)
    if (distance < bestDistance) {
      best = modelIndex
      bestDistance = distance
    }
  }
  return best
}

/**
 * Attach only the labels referenced by this result. Codes remain in the rows;
 * the browser performs the replacement so raw data stays available. The
 * translated columns come from the dictionary's custom column settings and
 * fall back to the historical thing_model_code / property_code names.
 */
// State dictionaries are replaced (never mutated) on each store mutation, so
// merging a large dictionary can be cached per dictionary object identity.
const dictionaryIndexCache = new WeakMap()

function dictionaryIndex(dictionary) {
  const cached = dictionaryIndexCache.get(dictionary)
  if (cached) return cached
  const merged = mergeDictionaryEntries(dictionary)
  const lookup = buildDictionaryLookup(dictionary, merged)
  const globalCandidates = new Map()
  for (const property of merged.properties) {
    if (!globalCandidates.has(property.propertyCode)) {
      globalCandidates.set(property.propertyCode, { name: property.name, unique: true })
    } else {
      const candidate = globalCandidates.get(property.propertyCode)
      if (candidate.name !== property.name) candidate.unique = false
    }
  }
  const index = { lookup, globalCandidates }
  dictionaryIndexCache.set(dictionary, index)
  return index
}

export function attachDictionaryLabels(dictionary, result) {
  if (!dictionary) return result
  const columns = Array.isArray(result.columns) ? result.columns : []
  const rows = Array.isArray(result.rows) ? result.rows : []
  const configured = dictionaryColumnsOrDefaults(dictionary)
  const modelIndexes = columnIndexes(columns, configured.model)
  const propertyIndexes = columnIndexes(columns, configured.property)
  if (modelIndexes.length === 0 && propertyIndexes.length === 0) return result
  const { lookup, globalCandidates } = dictionaryIndex(dictionary)
  const rowModels = new Set()
  const rowPairs = new Set()
  const rowProperties = new Set()
  for (const row of rows) {
    if (!Array.isArray(row)) continue
    for (const modelIndex of modelIndexes) {
      if (row[modelIndex] !== null && row[modelIndex] !== undefined) {
        rowModels.add(String(row[modelIndex]))
      }
    }
    for (const propertyIndex of propertyIndexes) {
      if (row[propertyIndex] === null || row[propertyIndex] === undefined) continue
      const propertyCode = String(row[propertyIndex])
      rowProperties.add(propertyCode)
      const modelIndex = nearestModelIndex(modelIndexes, propertyIndex)
      const modelValue = modelIndex >= 0 ? row[modelIndex] : undefined
      if (modelValue !== null && modelValue !== undefined) {
        rowPairs.add(`${String(modelValue)}\u0000${propertyCode}`)
      }
    }
  }
  const models = []
  for (const code of rowModels) {
    if (lookup.modelNames[code]) models.push([code, lookup.modelNames[code]])
  }
  const properties = []
  for (const key of rowPairs) {
    const [modelCode, propertyCode] = key.split('\u0000')
    const name = lookup.propertyNames[modelCode]?.[propertyCode]
    if (name) properties.push([modelCode, propertyCode, name])
  }
  const globalProperties = []
  for (const code of rowProperties) {
    const candidate = globalCandidates.get(code)
    if (candidate && candidate.unique && candidate.name) globalProperties.push([code, candidate.name])
  }
  if (models.length === 0 && properties.length === 0 && globalProperties.length === 0) return result
  return {
    ...result,
    labels: {
      models,
      properties,
      globalProperties,
      columns: { model: modelIndexes, property: propertyIndexes },
    },
  }
}
