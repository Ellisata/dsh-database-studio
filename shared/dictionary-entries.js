/**
 * Merge synced dictionary entries with manual entries/overrides. Manual entries
 * with the same key replace synced entries in place; new manual entries are
 * appended. Shared by the host lookup and the browser dictionary preview.
 */
export function mergeDictionaryEntries(dictionary) {
  const syncedModels = Array.isArray(dictionary?.models) ? dictionary.models : []
  const syncedProperties = Array.isArray(dictionary?.properties) ? dictionary.properties : []
  const manual = dictionary?.manual && typeof dictionary.manual === 'object' ? dictionary.manual : {}
  const manualModels = Array.isArray(manual.models) ? manual.models : []
  const manualProperties = Array.isArray(manual.properties) ? manual.properties : []

  const models = []
  const modelIndex = new Map()
  for (const model of syncedModels) {
    if (!model || typeof model.code !== 'string') continue
    modelIndex.set(model.code, models.length)
    models.push({ ...model, origin: 'sync', overridesSync: false })
  }
  for (const model of manualModels) {
    if (!model || typeof model.code !== 'string') continue
    const index = modelIndex.get(model.code)
    if (index !== undefined) {
      models[index] = { ...models[index], ...model, origin: 'manual', overridesSync: true }
    } else {
      modelIndex.set(model.code, models.length)
      models.push({ ...model, origin: 'manual', overridesSync: false })
    }
  }

  const propertyKey = (property) => JSON.stringify([String(property.modelCode ?? ''), String(property.propertyCode ?? '')])
  const properties = []
  const propertyIndex = new Map()
  for (const property of syncedProperties) {
    if (!property || typeof property.modelCode !== 'string' || typeof property.propertyCode !== 'string') continue
    propertyIndex.set(propertyKey(property), properties.length)
    properties.push({ ...property, origin: 'sync', overridesSync: false })
  }
  for (const property of manualProperties) {
    if (!property || typeof property.modelCode !== 'string' || typeof property.propertyCode !== 'string') continue
    const key = propertyKey(property)
    const index = propertyIndex.get(key)
    if (index !== undefined) {
      properties[index] = { ...properties[index], ...property, origin: 'manual', overridesSync: true }
    } else {
      propertyIndex.set(key, properties.length)
      properties.push({ ...property, origin: 'manual', overridesSync: false })
    }
  }

  return { models, properties }
}
