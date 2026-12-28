import {
  CONNECTION_TEST_TIMEOUT_MS,
  connectionSpec,
  normalizeConnectionAddress,
  testConnection as probeConnection,
} from './adapters.js'
import { makeId } from './store.js'
import { diagnosticsFor } from '../diagnostics.js'
import { fail, identifierText, isObject, requiredText } from './validation.js'

/** Validation, persistence and connection testing for database connections. */
export class ConnectionService {
  constructor({ store, credentials, repository, diagnostics }) {
    this.store = store
    this.credentials = credentials
    this.repository = repository
    this.diagnostics = diagnostics ?? diagnosticsFor(this)
  }

  normalizeDraft(input, existing, options = {}) {
    if (!isObject(input)) fail('connection-invalid', '连接参数无效。', 400)
    const kind = input.kind === undefined && existing ? existing.kind : input.kind
    const spec = connectionSpec(kind)
    if (existing && existing.kind !== kind) {
      fail('connection-invalid', '已保存的连接不能更改数据库类型；请新建一个连接。', 400)
    }
    const requireName = options.requireName !== false
    const name = requireName
      ? requiredText(input.name ?? existing?.name, '连接名称', 100)
      : (typeof input.name === 'string' && input.name.trim() ? input.name.trim().slice(0, 100) : (existing?.name || '未命名连接'))
    const database = requiredText(input.database ?? existing?.database, '数据库名称', 200)
    const url = normalizeConnectionAddress(input.url ?? existing?.url, kind)
    let superTable = ''
    let username = ''
    if (spec.requiresSuperTable) {
      superTable = identifierText(input.superTable ?? existing?.superTable, '超级表名称')
    } else if (spec.optionalSuperTable) {
      const rawSuperTable = input.superTable ?? existing?.superTable
      const text = typeof rawSuperTable === 'string' ? rawSuperTable.trim() : ''
      superTable = text === '' ? '' : identifierText(text, '超级表名称')
    }
    if (spec.requiresUsername) {
      username = requiredText(input.username ?? existing?.username, '用户名', 200)
    }
    const previous = existing || {
      id: options.id || makeId('conn'),
      createdAt: new Date().toISOString(),
    }
    const previousStamp = Date.parse(previous.updatedAt || '')
    const now = new Date(Number.isFinite(previousStamp)
      ? Math.max(Date.now(), previousStamp + 1)
      : Date.now()).toISOString()
    return {
      id: previous.id,
      name,
      kind,
      url,
      database,
      superTable,
      username,
      createdAt: previous.createdAt || now,
      updatedAt: now,
    }
  }

  async save(input) {
    if (!isObject(input)) fail('connection-invalid', '连接参数无效。', 400)
    return this.repository.exclusive(async () => {
      let saved
      let existingBefore
      let secretChange = null
      let staged = false
      try {
        await this.store.mutate(async (draft) => {
          const existing = typeof input.id === 'string' && input.id
            ? draft.connections.find((connection) => connection.id === input.id)
            : undefined
          if (input.id && !existing) fail('not-found', '要编辑的连接不存在，可能已被删除。', 404)
          existingBefore = existing
          const connection = this.normalizeDraft(input, existing, { requireName: true })
          const duplicate = draft.connections.find((candidate) =>
            candidate.id !== connection.id && candidate.name.toLowerCase() === connection.name.toLowerCase())
          if (duplicate) fail('name-taken', `已有名为「${connection.name}」的连接，请换一个名称。`, 409)
          if (existing) {
            await this.repository.prepareForSave(existing.id, existing)
            const index = draft.connections.findIndex((item) => item.id === existing.id)
            draft.connections[index] = connection
          } else {
            draft.connections.push(connection)
          }
          saved = connection
          const spec = connectionSpec(connection.kind)
          const rawSecret = input[spec.secretField]
          let requestedSecret = typeof rawSecret === 'string' ? rawSecret : ''
          if (spec.trimSecret) requestedSecret = requestedSecret.trim()
          if (requestedSecret.length > 4000) fail('connection-invalid', '凭据内容过长。', 400)
          const wantsClear = input.clearSecret === true
          if (wantsClear && requestedSecret !== '') {
            fail('connection-invalid', '不能同时填写新凭据并清除已有凭据。', 400)
          }
          const copySourceId = !existing && typeof input.copySecretFrom === 'string' ? input.copySecretFrom : ''
          if (wantsClear) {
            secretChange = { op: 'delete' }
            await this.repository.stageSecretDelete(saved.id, saved)
            staged = true
          } else if (requestedSecret !== '') {
            const previousSecret = existingBefore ? await this.repository.readSecret(saved.id) : {}
            const next = { ...(previousSecret || {}), [spec.secretField]: requestedSecret }
            secretChange = { op: 'set', secret: next }
            await this.repository.stageSecretSet(saved.id, next, saved)
            staged = true
          } else if (copySourceId) {
            // Duplicate credentials inside the credential store; they never travel through the browser.
            const source = draft.connections.find((item) => item.id === copySourceId)
            if (!source) fail('not-found', '要复制的原连接不存在，可能已被删除。', 404)
            if (source.kind !== connection.kind) {
              fail('connection-invalid', '连接类型不同，不能沿用原连接的凭据。', 400)
            }
            const sourceSecret = await this.repository.readSecret(source.id)
            const copiedValue = sourceSecret && typeof sourceSecret[spec.secretField] === 'string'
              ? sourceSecret[spec.secretField] : ''
            if (copiedValue !== '') {
              const next = { [spec.secretField]: copiedValue }
              secretChange = { op: 'set', secret: next }
              await this.repository.stageSecretSet(saved.id, next, saved)
              staged = true
            }
          }
        })
      } catch (error) {
        if (staged && saved) {
          try {
            await this.repository.dropPending(saved.id)
          } catch (cleanupError) {
            this.diagnostics.record('credential-cleanup', cleanupError, `connection=${saved.id}`)
            this.repository.markNeedsReconcile()
          }
        }
        throw error
      }
      const knownHasSecret = secretChange
        ? (secretChange.op === 'set'
          ? this.repository.hasStoredSecret(saved, secretChange.secret)
          : false)
        : undefined
      if (secretChange) {
        try {
          await this.repository.applyPending(saved.id)
        } catch (error) {
          this.diagnostics.record('credential-apply', error, `connection=${saved.id}`)
          this.repository.markNeedsReconcile()
        }
      }
      if (knownHasSecret !== undefined) {
        this.repository.rememberPresence(saved.id, knownHasSecret)
      }
      return knownHasSecret === undefined
        ? this.repository.publicConnection(saved)
        : this.repository.publicConnectionWith(saved, knownHasSecret)
    })
  }

  async delete(input) {
    const id = isObject(input) ? input.id : undefined
    if (typeof id !== 'string' || !id) fail('invalid-input', '缺少连接 id。', 400)
    return this.repository.exclusive(async () => {
      let staged = false
      try {
        await this.store.mutate(async (draft) => {
          const index = draft.connections.findIndex((connection) => connection.id === id)
          if (index < 0) fail('not-found', '连接不存在，可能已被删除。', 404)
          const used = draft.reports.filter((report) => report.connectionId === id)
          if (used.length > 0) {
            fail('connection-in-use', `该连接正被 ${used.length} 个报表使用。请先删除或调整这些报表，再删除连接。`, 409)
          }
          const existing = draft.connections[index]
          draft.connections.splice(index, 1)
          draft.dictionaries = draft.dictionaries.filter((dictionary) => dictionary.connectionId !== id)
          draft.suggestions = draft.suggestions.filter((suggestion) => suggestion.connectionId !== id)
          await this.repository.stageSecretDelete(id, existing)
          staged = true
        })
      } catch (error) {
        if (staged) {
          try {
            await this.repository.dropPending(id)
          } catch (cleanupError) {
            this.diagnostics.record('credential-cleanup', cleanupError, `connection=${id}`)
            this.repository.markNeedsReconcile()
          }
        }
        throw error
      }
      let secretCleanupPending = false
      try {
        await this.repository.applyPending(id)
      } catch (error) {
        this.diagnostics.record('credential-cleanup', error, `connection=${id}`)
        this.repository.markNeedsReconcile()
        secretCleanupPending = true
      }
      this.repository.forgetPresence(id)
      return { id, deleted: true, ...(secretCleanupPending ? { secretCleanupPending: true } : {}) }
    })
  }

  async test(input, options = {}) {
    if (!isObject(input)) fail('connection-invalid', '连接参数无效。', 400)
    const id = typeof input.id === 'string' && input.id ? input.id : undefined
    let existing
    if (id) {
      const connections = await this.store.view((state) => state.connections)
      existing = connections.find((connection) => connection.id === id)
      if (!existing) fail('not-found', '要测试的连接不存在，可能已被删除。', 404)
    }
    const connection = this.normalizeDraft(input, existing, { requireName: false })
    const spec = connectionSpec(connection.kind)
    const rawSecret = typeof input[spec.secretField] === 'string' ? input[spec.secretField] : ''
    const requestedSecret = spec.trimSecret ? rawSecret.trim() : rawSecret
    let secret = existing ? await this.repository.readSecret(id) : {}
    const copySourceId = !existing && requestedSecret === '' && input.clearSecret !== true
      && typeof input.copySecretFrom === 'string' ? input.copySecretFrom : ''
    if (copySourceId) {
      const source = await this.store.view((state) => state.connections.find((item) => item.id === copySourceId))
      if (!source) fail('not-found', '要复制的原连接不存在，可能已被删除。', 404)
      if (source.kind !== connection.kind) {
        fail('connection-invalid', '连接类型不同，不能沿用原连接的凭据。', 400)
      }
      secret = await this.repository.readSecret(source.id)
    }
    secret = { ...secret }
    if (requestedSecret !== '') secret[spec.secretField] = requestedSecret
    if (input.clearSecret === true) {
      secret[spec.secretField] = ''
    }
    return probeConnection(connection, secret, { timeoutMs: CONNECTION_TEST_TIMEOUT_MS, signal: options.signal })
  }
}
