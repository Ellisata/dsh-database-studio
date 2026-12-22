import { buildDictionaryLookup } from './thing-models.js'

/**
 * Attach only the labels referenced by this result. Codes remain in the rows;
 * the browser performs the replacement so raw data stays available.
 */
export function attachDictionaryLabels(dictionary, result) {
  if (!dictionary) return result
  const columns = Array.isArray(result.columns) ? result.columns : []
  const rows = Array.isArray(result.rows) ? result.rows : []
  const modelIndex = columns.findIndex((column) => String(column.name || '').toLowerCase() === 'thing_model_code')
  const propertyIndex = columns.findIndex((column) => String(column.name || '').toLowerCase() === 'property_code')
  if (modelIndex < 0 && propertyIndex < 0) return result
  const lookup = buildDictionaryLookup(dictionary)
  const rowModels = new Set()
  const rowPairs = new Set()
  const rowProperties = new Set()
  for (const row of rows) {
    if (!Array.isArray(row)) continue
    if (modelIndex >= 0 && row[modelIndex] !== null && row[modelIndex] !== undefined) {
      rowModels.add(String(row[modelIndex]))
    }
    if (propertyIndex >= 0 && row[propertyIndex] !== null && row[propertyIndex] !== undefined) {
      const propertyCode = String(row[propertyIndex])
      rowProperties.add(propertyCode)
      if (modelIndex >= 0 && row[modelIndex] !== null && row[modelIndex] !== undefined) {
        rowPairs.add(`${String(row[modelIndex])}\u0000${propertyCode}`)
      }
    }
  }
  const models = []
  for (const code of rowModels) {
    if (lookup.modelNames[code]) models.push([code, lookup.modelNames[code]])
  }
  const properties = []
  const globalCandidates = new Map()
  for (const property of dictionary.properties || []) {
    if (!globalCandidates.has(property.propertyCode)) {
      globalCandidates.set(property.propertyCode, { name: property.name, unique: true })
    } else {
      const candidate = globalCandidates.get(property.propertyCode)
      if (candidate.name !== property.name) candidate.unique = false
    }
  }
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
  return { ...result, labels: { models, properties, globalProperties } }
}
