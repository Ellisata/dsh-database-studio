import { StudioError } from './store.js'
import { SecretJournal } from './secret-journal.js'
import { diagnosticsFor } from '../diagnostics.js'
import {
  THING_SOURCE_CREDENTIAL_SCOPE,
  THING_SOURCE_PENDING_SCOPE,
  assertDictionaryLimits,
  dictionaryColumnsOrDefaults,
  dictionaryManualOrDefaults,
  dictionaryRowsFromModels,
  fetchThingModels,
  normalizeDictionaryColumns,
  normalizeManualModelEntry,
  normalizeManualPropertyEntry,
  normalizeThingSourceDraft,
} from './thing-models.js'

function fail(code, message, status = 400) {
  throw new StudioError(code, message, status)
}

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function sameManualProperty(entry, key) {
  return entry.modelCode === key.modelCode && entry.propertyCode === key.propertyCode
}

/** Find a connection dictionary or build an empty manual-only one. */
function dictionaryForManualEdit(draft, connectionId) {
  if (!draft.connections.some((connection) => connection.id === connectionId)) {
    fail('not-found', '数据连接不存在，可能已被删除。', 404)
  }
  const index = draft.dictionaries.findIndex((item) => item.connectionId === connectionId)
  if (index >= 0) return { index, dictionary: draft.dictionaries[index] }
  return {
    index: -1,
    dictionary: {
      connectionId,
      sourceId: '',
      sourceName: '',
      models: [],
      properties: [],
      columns: dictionaryColumnsOrDefaults(null),
      manual: { models: [], properties: [] },
      syncedAt: '',
    },
  }
}

function apiKeyFromPayload(payload) {
  return payload && typeof payload.apiKey === 'string' ? payload.apiKey : ''
}

function targetMatches(source, target) {
  return Boolean(target) && JSON.stringify(source) === JSON.stringify(target)
}

/**
 * Owns thing-model sources, their API keys and dictionary synchronisation.
 * API keys use the same staged-intent journal as database connection secrets.
 */
export class ThingSourceService {
  constructor({ store, credentials, diagnostics }) {
    this.store = store
    this.credentials = credentials
    this.diagnostics = diagnostics ?? diagnosticsFor(this)
    this.journal = new SecretJournal({
      credentials,
      scope: THING_SOURCE_CREDENTIAL_SCOPE,
      pendingScope: THING_SOURCE_PENDING_SCOPE,
      diagnostics: this.diagnostics,
    })
    this.queue = Promise.resolve()
    this.reconciled = false
    this.needsReconcile = false
    this.reconcilePromise = null
    // See ConnectionRepository: after a clean reconcile, reads can skip the
    // pending record unless this process knows a staged intent is in flight.
    this.scannedClean = false
    this.pendingIds = new Set()
    // Cached hasApiKey flags for list views; invalidated on mutations/reconcile.
    this.apiKeyPresence = new Map()
  }

  exclusive(task) {
    const run = async () => task()
    const result = this.queue.catch(() => {}).then(run)
    this.queue = result.catch(() => {})
    return result
  }

  markNeedsReconcile() {
    this.needsReconcile = true
  }

  /** The pending intent is effective immediately, just like connection secrets. */
  async readApiKey(id) {
    if (!this.scannedClean || this.needsReconcile || this.pendingIds.has(id)) {
      const pending = await this.journal.readPending(id)
      if (pending) return pending.op === 'set' ? apiKeyFromPayload(pending) : ''
    }
    return apiKeyFromPayload(await this.journal.readActive(id))
  }

  publicWith(source, hasApiKey) {
    return { ...source, hasApiKey: Boolean(hasApiKey) }
  }

  async publicSource(source) {
    let hasApiKey = this.apiKeyPresence.get(source.id)
    if (hasApiKey === undefined) {
      hasApiKey = (await this.readApiKey(source.id)) !== ''
      this.apiKeyPresence.set(source.id, hasApiKey)
    }
    return this.publicWith(source, hasApiKey)
  }

  /**
   * Promote an intent only when it belongs to the committed source revision;
   * otherwise discard it. Used before editing so a failed promotion is not lost.
   */
  async prepareForSave(source) {
    const pending = await this.journal.readPending(source.id)
    if (!pending) return
    if (pending.op === 'set' && targetMatches(source, pending.target)) {
      await this.journal.applyPending(source.id, (value) => ({ apiKey: apiKeyFromPayload(value) }))
    } else {
      await this.journal.dropPending(source.id)
    }
    this.pendingIds.delete(source.id)
    this.apiKeyPresence.delete(source.id)
  }

  async save(input) {
    if (!input || typeof input !== 'object' || Array.isArray(input)) {
      fail('thing-source-invalid', '物模型源参数无效。', 400)
    }
    return this.exclusive(async () => {
      let saved
      let staged = false
      let stagingId = ''
      try {
        saved = await this.store.mutate(async (draft) => {
          const existing = typeof input.id === 'string' && input.id
            ? draft.thingSources.find((source) => source.id === input.id)
            : undefined
          if (input.id && !existing) fail('not-found', '要编辑的物模型源不存在，可能已被删除。', 404)
          const source = normalizeThingSourceDraft(input, existing, { requireName: true })
          const duplicate = draft.thingSources.find((candidate) =>
            candidate.id !== source.id && candidate.name.toLowerCase() === source.name.toLowerCase())
          if (duplicate) fail('name-taken', `已有名为「${source.name}」的物模型源，请换一个名称。`, 409)

          if (existing) await this.prepareForSave(existing)
          const previousKey = await this.readApiKey(source.id)
          const rawKey = typeof input.apiKey === 'string' ? input.apiKey.trim() : ''
          if (rawKey.length > 4000) fail('thing-source-invalid', 'OpenAPI 密钥内容过长。', 400)
          const wantsClear = input.clearApiKey === true
          if (wantsClear && rawKey !== '') {
            fail('thing-source-invalid', '不能同时填写新密钥并清除已有密钥。', 400)
          }
          const copyFromId = !existing && typeof input.copyApiKeyFrom === 'string' ? input.copyApiKeyFrom.trim() : ''
          let copiedKey = ''
          if (copyFromId && !wantsClear && rawKey === '' && source.authType !== 'none') {
            // Keep the copied key inside the credential store; the browser never receives it.
            const origin = draft.thingSources.find((item) => item.id === copyFromId)
            if (!origin) fail('not-found', '要复制的原物模型源不存在，可能已被删除。', 404)
            copiedKey = await this.readApiKey(origin.id)
          }
          const nextKey = wantsClear ? '' : (rawKey !== '' ? rawKey : (copiedKey !== '' ? copiedKey : previousKey))
          if (source.authType !== 'none' && nextKey === '') {
            fail('thing-source-auth', '当前鉴权方式需要填写 OpenAPI 密钥。', 400)
          }

          if (nextKey !== previousKey || wantsClear) {
            // Stage the intent before the JSON commit. No credential is mutated directly here.
            await this.journal.stage(source.id, nextKey !== ''
              ? { op: 'set', apiKey: nextKey, target: source }
              : { op: 'delete', target: source })
            this.pendingIds.add(source.id)
            this.apiKeyPresence.delete(source.id)
            staged = true
            stagingId = source.id
          }
          if (existing) {
            draft.thingSources[draft.thingSources.findIndex((item) => item.id === existing.id)] = source
          } else {
            draft.thingSources.push(source)
          }
          return { source, hasApiKey: nextKey !== '' }
        })
      } catch (error) {
        if (staged && stagingId) {
          try {
            await this.journal.dropPending(stagingId)
            this.pendingIds.delete(stagingId)
            this.apiKeyPresence.delete(stagingId)
          } catch (cleanupError) {
            this.diagnostics.record('thing-source-cleanup', cleanupError, `source=${stagingId}`)
            this.markNeedsReconcile()
          }
        }
        throw error
      }
      if (staged) {
        try {
          await this.journal.applyPending(saved.source.id, (value) => ({ apiKey: apiKeyFromPayload(value) }))
          this.pendingIds.delete(saved.source.id)
        } catch (error) {
          // The committed intent remains readable and is retried by reconciliation.
          this.diagnostics.record('thing-source-apply', error, `source=${saved.source.id}`)
          this.markNeedsReconcile()
        }
      }
      this.apiKeyPresence.set(saved.source.id, Boolean(saved.hasApiKey))
      return this.publicWith(saved.source, saved.hasApiKey)
    })
  }

  async delete(input) {
    const id = input && typeof input === 'object' ? input.id : undefined
    if (typeof id !== 'string' || !id) fail('invalid-input', '缺少物模型源 id。', 400)
    return this.exclusive(async () => {
      let target
      let staged = false
      try {
        await this.store.mutate(async (draft) => {
          const index = draft.thingSources.findIndex((source) => source.id === id)
          if (index < 0) fail('not-found', '物模型源不存在，可能已被删除。', 404)
          target = draft.thingSources[index]
          await this.journal.stage(id, { op: 'delete', target })
          this.pendingIds.add(id)
          this.apiKeyPresence.delete(id)
          staged = true
          draft.thingSources.splice(index, 1)
          for (let dictionaryIndex = 0; dictionaryIndex < draft.dictionaries.length; dictionaryIndex += 1) {
            const dictionary = draft.dictionaries[dictionaryIndex]
            if (dictionary.sourceId !== id) continue
            // Entities are immutable (copy-on-write): replace the dictionary row.
            draft.dictionaries[dictionaryIndex] = { ...dictionary, sourceMissing: true }
          }
        })
      } catch (error) {
        if (staged) {
          try {
            await this.journal.dropPending(id)
            this.pendingIds.delete(id)
            this.apiKeyPresence.delete(id)
          } catch (cleanupError) {
            this.diagnostics.record('thing-source-cleanup', cleanupError, `source=${id}`)
            this.markNeedsReconcile()
          }
        }
        throw error
      }
      let secretCleanupPending = false
      try {
        await this.journal.applyPending(id)
        this.pendingIds.delete(id)
      } catch (error) {
        this.diagnostics.record('thing-source-cleanup', error, `source=${id}`)
        this.markNeedsReconcile()
        secretCleanupPending = true
      }
      this.apiKeyPresence.delete(id)
      return { id, deleted: true, ...(secretCleanupPending ? { secretCleanupPending: true } : {}) }
    })
  }

  async test(input, options = {}) {
    if (!input || typeof input !== 'object' || Array.isArray(input)) {
      fail('thing-source-invalid', '物模型源参数无效。', 400)
    }
    const id = typeof input.id === 'string' && input.id ? input.id : undefined
    let existing
    if (id) {
      const sources = await this.store.view((state) => state.thingSources)
      existing = sources.find((source) => source.id === id)
      if (!existing) fail('not-found', '要测试的物模型源不存在，可能已被删除。', 404)
    }
    const source = normalizeThingSourceDraft(input, existing, { requireName: false })
    const requestedKey = typeof input.apiKey === 'string' ? input.apiKey.trim() : ''
    let apiKey = existing ? await this.readApiKey(id) : ''
    const copyFromId = !existing && requestedKey === '' && input.clearApiKey !== true
      && typeof input.copyApiKeyFrom === 'string' ? input.copyApiKeyFrom.trim() : ''
    if (copyFromId && source.authType !== 'none') {
      const origin = await this.store.view((state) => state.thingSources.find((item) => item.id === copyFromId))
      if (!origin) fail('not-found', '要复制的原物模型源不存在，可能已被删除。', 404)
      apiKey = await this.readApiKey(origin.id)
    }
    if (requestedKey !== '') apiKey = requestedKey
    if (input.clearApiKey === true) apiKey = ''
    if (source.authType !== 'none' && apiKey === '') {
      fail('thing-source-auth', '当前鉴权方式需要填写 OpenAPI 密钥。', 400)
    }
    const fetched = await fetchThingModels(source, apiKey, { signal: options.signal })
    return {
      thingModels: fetched.thingModels,
      modelCount: fetched.modelCount,
      propertyCount: fetched.propertyCount,
      pageCount: fetched.pageCount,
      elapsedMs: fetched.elapsedMs,
    }
  }

  async sync(input, options = {}) {
    if (!input || typeof input !== 'object' || Array.isArray(input)) fail('invalid-input', '同步参数无效。', 400)
    const sourceId = typeof input.sourceId === 'string' ? input.sourceId.trim() : ''
    const connectionId = typeof input.connectionId === 'string' ? input.connectionId.trim() : ''
    if (!sourceId) fail('invalid-input', '请选择物模型源。', 400)
    if (!connectionId) fail('invalid-input', '请选择要同步到的数据连接。', 400)
    const selection = await this.store.view((state) => ({
      source: state.thingSources.find((item) => item.id === sourceId),
      connectionExists: state.connections.some((connection) => connection.id === connectionId),
    }))
    const requestedColumns = input.columns !== undefined && input.columns !== null
      ? normalizeDictionaryColumns(input.columns)
      : null
    const source = selection.source
    if (!source) fail('not-found', '物模型源不存在，可能已被删除。', 404)
    if (!selection.connectionExists) fail('not-found', '要同步到的数据连接不存在。', 404)
    const apiKey = await this.readApiKey(sourceId)
    if (source.authType !== 'none' && apiKey === '') {
      fail('thing-source-auth', '该物模型源尚未配置 OpenAPI 密钥。', 400)
    }
    const fetched = await fetchThingModels(source, apiKey, { signal: options.signal })
    const rows = dictionaryRowsFromModels(fetched.thingModels)
    const syncedAt = new Date().toISOString()
    let savedColumns
    await this.store.mutate((draft) => {
      if (!draft.thingSources.some((item) => item.id === sourceId)) {
        fail('not-found', '物模型源在同步期间已被删除。', 404)
      }
      if (!draft.connections.some((connection) => connection.id === connectionId)) {
        fail('not-found', '数据连接在同步期间已被删除。', 404)
      }
      const index = draft.dictionaries.findIndex((item) => item.connectionId === connectionId)
      const existing = index >= 0 ? draft.dictionaries[index] : null
      const columns = requestedColumns || dictionaryColumnsOrDefaults(existing)
      savedColumns = columns
      const dictionary = {
        connectionId,
        sourceId,
        sourceName: source.name,
        models: rows.models,
        properties: rows.properties,
        columns,
        manual: dictionaryManualOrDefaults(existing),
        syncedAt,
      }
      if (index >= 0) draft.dictionaries[index] = dictionary
      else draft.dictionaries.push(dictionary)
    })
    return {
      connectionId,
      sourceId,
      sourceName: source.name,
      syncedAt,
      columns: savedColumns,
      modelCount: fetched.modelCount,
      propertyCount: fetched.propertyCount,
      pageCount: fetched.pageCount,
      elapsedMs: fetched.elapsedMs,
    }
  }

  /** Save custom translation column names on an existing connection dictionary. */
  async saveDictionaryColumns(input) {
    if (!input || typeof input !== 'object' || Array.isArray(input)) {
      fail('invalid-input', '编码字典列名参数无效。', 400)
    }
    const connectionId = typeof input.connectionId === 'string' ? input.connectionId.trim() : ''
    if (!connectionId) fail('invalid-input', '缺少数据连接 id。', 400)
    const columns = normalizeDictionaryColumns(input.columns)
    return this.store.mutate((draft) => {
      const index = draft.dictionaries.findIndex((item) => item.connectionId === connectionId)
      if (index < 0) fail('not-found', '该数据连接还没有编码字典，请先同步物模型源或添加手动条目。', 404)
      const updated = { ...draft.dictionaries[index], columns }
      draft.dictionaries[index] = updated
      return { connectionId, columns: updated.columns }
    })
  }

  /** Add or update one manual model/property entry on a connection dictionary. */
  async saveManualEntry(input) {
    if (!isObject(input)) fail('invalid-input', '手动字典参数无效。', 400)
    const connectionId = typeof input.connectionId === 'string' ? input.connectionId.trim() : ''
    if (!connectionId) fail('invalid-input', '缺少数据连接 id。', 400)
    const kind = input.kind === 'model' || input.kind === 'property' ? input.kind : ''
    if (!kind) fail('invalid-input', '手动字典条目类型必须是 model 或 property。', 400)
    const original = isObject(input.original) ? input.original : null
    const entry = kind === 'model'
      ? normalizeManualModelEntry(input.entry)
      : normalizeManualPropertyEntry(input.entry)
    return this.store.mutate((draft) => {
      const { index, dictionary } = dictionaryForManualEdit(draft, connectionId)
      const manual = dictionaryManualOrDefaults(dictionary)
      if (kind === 'model') {
        const originalCode = original && typeof original.code === 'string' ? original.code.trim() : ''
        if (originalCode !== '') {
          const previousIndex = manual.models.findIndex((model) => model.code === originalCode)
          if (previousIndex < 0) fail('not-found', '要编辑的手动物模型不存在，可能已被删除。', 404)
          if (originalCode !== entry.code) {
            const conflictIndex = manual.models.findIndex((model) => model.code === entry.code)
            if (conflictIndex >= 0 && conflictIndex !== previousIndex) {
              fail('conflict', `手动物模型编码「${entry.code}」已存在。`, 409)
            }
            const moving = manual.properties.filter((property) => property.modelCode === originalCode)
            const targetCodes = new Set(manual.properties
              .filter((property) => property.modelCode === entry.code)
              .map((property) => property.propertyCode))
            for (const property of moving) {
              if (targetCodes.has(property.propertyCode)) {
                fail('conflict', `模型编码「${entry.code}」下已存在属性「${property.propertyCode}」。`, 409)
              }
            }
            for (const property of manual.properties) {
              if (property.modelCode === originalCode) property.modelCode = entry.code
            }
          }
          manual.models.splice(previousIndex, 1, entry)
        } else {
          const existingIndex = manual.models.findIndex((model) => model.code === entry.code)
          if (existingIndex >= 0) manual.models.splice(existingIndex, 1, entry)
          else manual.models.push(entry)
        }
      } else {
        const modelCodes = new Set([
          ...(Array.isArray(dictionary.models) ? dictionary.models.map((model) => model.code) : []),
          ...manual.models.map((model) => model.code),
        ])
        if (!modelCodes.has(entry.modelCode)) {
          fail('thing-source-invalid', `所属模型「${entry.modelCode}」不存在，请先添加手动物模型。`, 400)
        }
        const key = { modelCode: entry.modelCode, propertyCode: entry.propertyCode }
        const existingIndex = manual.properties.findIndex((property) => sameManualProperty(property, key))
        const originalKey = original
          && typeof original.modelCode === 'string' && typeof original.propertyCode === 'string'
          && original.modelCode.trim() !== '' && original.propertyCode.trim() !== ''
          ? { modelCode: original.modelCode.trim(), propertyCode: original.propertyCode.trim() }
          : null
        if (originalKey) {
          const previousIndex = manual.properties.findIndex((property) => sameManualProperty(property, originalKey))
          if (previousIndex < 0) fail('not-found', '要编辑的手动属性不存在，可能已被删除。', 404)
          if (!sameManualProperty(originalKey, key)) {
            if (existingIndex >= 0 && existingIndex !== previousIndex) {
              fail('conflict', `手动属性「${entry.modelCode} / ${entry.propertyCode}」已存在。`, 409)
            }
            manual.properties.splice(previousIndex, 1)
            const targetIndex = manual.properties.findIndex((property) => sameManualProperty(property, key))
            if (targetIndex >= 0) manual.properties.splice(targetIndex, 1, entry)
            else manual.properties.push(entry)
          } else {
            manual.properties.splice(previousIndex, 1, entry)
          }
        } else if (existingIndex >= 0) {
          manual.properties.splice(existingIndex, 1, entry)
        } else {
          manual.properties.push(entry)
        }
      }
      const updated = { ...dictionary, manual, updatedAt: new Date().toISOString() }
      assertDictionaryLimits(updated)
      if (index >= 0) draft.dictionaries[index] = updated
      else draft.dictionaries.push(updated)
      return { connectionId, kind, entry }
    })
  }

  /** Remove one manual entry, revealing the synced entry again when overridden. */
  async deleteManualEntry(input) {
    if (!isObject(input)) fail('invalid-input', '手动字典参数无效。', 400)
    const connectionId = typeof input.connectionId === 'string' ? input.connectionId.trim() : ''
    if (!connectionId) fail('invalid-input', '缺少数据连接 id。', 400)
    const kind = input.kind === 'model' || input.kind === 'property' ? input.kind : ''
    if (!kind) fail('invalid-input', '手动字典条目类型必须是 model 或 property。', 400)
    return this.store.mutate((draft) => {
      if (!draft.connections.some((connection) => connection.id === connectionId)) {
        fail('not-found', '数据连接不存在，可能已被删除。', 404)
      }
      const index = draft.dictionaries.findIndex((item) => item.connectionId === connectionId)
      if (index < 0) fail('not-found', '编码字典不存在，可能已被删除。', 404)
      const dictionary = draft.dictionaries[index]
      const manual = dictionaryManualOrDefaults(dictionary)
      if (kind === 'model') {
        const code = typeof input.code === 'string' ? input.code.trim() : ''
        if (!code) fail('invalid-input', '缺少模型编码。', 400)
        const previousIndex = manual.models.findIndex((model) => model.code === code)
        if (previousIndex < 0) fail('not-found', '要删除的手动物模型不存在，可能已被删除。', 404)
        manual.models.splice(previousIndex, 1)
        const stillSynced = (Array.isArray(dictionary.models) ? dictionary.models : [])
          .some((model) => model.code === code)
        if (!stillSynced) manual.properties = manual.properties.filter((property) => property.modelCode !== code)
      } else {
        const modelCode = typeof input.modelCode === 'string' ? input.modelCode.trim() : ''
        const propertyCode = typeof input.propertyCode === 'string' ? input.propertyCode.trim() : ''
        if (!modelCode || !propertyCode) fail('invalid-input', '缺少模型编码或属性编码。', 400)
        const previousIndex = manual.properties.findIndex((property) => sameManualProperty(property, { modelCode, propertyCode }))
        if (previousIndex < 0) fail('not-found', '要删除的手动属性不存在，可能已被删除。', 404)
        manual.properties.splice(previousIndex, 1)
      }
      const updated = { ...dictionary, manual, updatedAt: new Date().toISOString() }
      const syncedCount = (Array.isArray(updated.models) ? updated.models.length : 0)
        + (Array.isArray(updated.properties) ? updated.properties.length : 0)
      const manualCount = manual.models.length + manual.properties.length
      const dictionaryRemoved = !updated.sourceId && syncedCount === 0 && manualCount === 0
      if (dictionaryRemoved) draft.dictionaries.splice(index, 1)
      else draft.dictionaries[index] = updated
      return { connectionId, kind, deleted: true, dictionaryRemoved }
    })
  }

  async deleteDictionary(input) {
    const connectionId = input && typeof input === 'object' && typeof input.connectionId === 'string'
      ? input.connectionId : ''
    if (!connectionId) fail('invalid-input', '缺少数据连接 id。', 400)
    return this.store.mutate((draft) => {
      const before = draft.dictionaries.length
      draft.dictionaries = draft.dictionaries.filter((dictionary) => dictionary.connectionId !== connectionId)
      return { connectionId, deleted: draft.dictionaries.length < before }
    })
  }

  /**
   * Reconcile committed sources with pending intents, then remove orphaned keys.
   * Best effort: failures remain marked for a later state/read to retry.
   */
  async ensureReconciled() {
    if (this.reconciled && !this.needsReconcile) return null
    if (this.reconcilePromise) return this.reconcilePromise
    const run = this.exclusive(async () => {
      let result
      try {
        result = await this.reconcileNow()
        this.reconciled = true
        this.needsReconcile = result.failed > 0
      } catch (error) {
        this.diagnostics.record('thing-source-reconcile', error)
        this.needsReconcile = true
        result = { applied: 0, removed: 0, failed: 1 }
      }
      return result
    }).finally(() => { this.reconcilePromise = null })
    this.reconcilePromise = run
    return run
  }

  async reconcileNow() {
    const result = { applied: 0, removed: 0, failed: 0 }
    this.apiKeyPresence.clear()
    if (!this.credentials || typeof this.credentials.listRecords !== 'function') {
      this.reconciled = true
      this.scannedClean = false
      return result
    }
    const sources = await this.store.view((state) => state.thingSources)
    const byId = new Map(sources.map((source) => [source.id, source]))
    const entries = await this.credentials.listRecords()
    for (const entry of entries) {
      const key = String(entry.key)
      if (!key.startsWith(`${THING_SOURCE_PENDING_SCOPE}/`)) continue
      const id = key.slice(THING_SOURCE_PENDING_SCOPE.length + 1)
      if (!id) continue
      try {
        const pending = await this.journal.readPending(id)
        if (!pending) {
          await this.journal.dropPending(id)
          result.removed += 1
          continue
        }
        const source = byId.get(id)
        if (!source) {
          if (pending.op === 'delete') {
            await this.journal.applyPending(id)
            result.removed += 1
          } else {
            await this.journal.dropPending(id)
            result.removed += 1
          }
        } else if (pending.op === 'set' && targetMatches(source, pending.target)) {
          await this.journal.applyPending(id, (value) => ({ apiKey: apiKeyFromPayload(value) }))
          result.applied += 1
        } else {
          await this.journal.dropPending(id)
          result.removed += 1
        }
      } catch (error) {
        this.diagnostics.record('thing-source-reconcile', error, `source=${id}`)
        result.failed += 1
      }
    }
    for (const entry of entries) {
      const key = String(entry.key)
      if (!key.startsWith(`${THING_SOURCE_CREDENTIAL_SCOPE}/`)) continue
      const id = key.slice(THING_SOURCE_CREDENTIAL_SCOPE.length + 1)
      if (!id || byId.has(id)) continue
      try {
        await this.credentials.deleteRecord(key)
        result.removed += 1
      } catch (error) {
        this.diagnostics.record('thing-source-cleanup', error, `source=${id}`)
        result.failed += 1
      }
    }
    this.scannedClean = result.failed === 0
    this.pendingIds.clear()
    return result
  }
}
