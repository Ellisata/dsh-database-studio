import { connectionSpec } from './adapters.js'
import { SecretJournal } from './secret-journal.js'
import { diagnosticsFor } from '../diagnostics.js'

/** Credential-record scopes. Keys are lowercase and hyphenated. */
export const CREDENTIAL_SCOPE = 'dsh-database-studio'
export const PENDING_SCOPE = 'dsh-database-studio-pending'

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function activeKey(id) {
  return `${CREDENTIAL_SCOPE}/${id}`
}

function pendingKey(id) {
  return `${PENDING_SCOPE}/${id}`
}

function normalizeSecret(value) {
  if (!isObject(value)) return undefined
  return {
    password: typeof value.password === 'string' ? value.password : '',
    token: typeof value.token === 'string' ? value.token : '',
  }
}

function readPendingPayload(payload) {
  if (!isObject(payload)) return undefined
  const op = payload.op
  if (op === 'delete') return { op: 'delete' }
  if (op !== 'set') return undefined
  const secret = normalizeSecret(payload.secret)
  if (!secret) return undefined
  return { op: 'set', secret, target: isObject(payload.target) ? payload.target : null }
}

function connectionTarget(connection) {
  return {
    id: connection.id,
    name: connection.name,
    kind: connection.kind,
    url: connection.url,
    database: connection.database,
    superTable: connection.superTable || '',
    username: connection.username || '',
    updatedAt: connection.updatedAt,
  }
}

function targetMatches(connection, target) {
  if (!isObject(target)) return false
  const current = connectionTarget(connection)
  return Object.keys(current).every((key) => current[key] === target[key])
}

/**
 * Owns the invariant between a connection draft and its credential record.
 * A pending record in the credential store is an intent: it is written before
 * the SQLite state commit and replayed/ignored on reconciliation depending on
 * whether that commit actually happened.
 */
export class ConnectionRepository {
  constructor({ store, credentials, diagnostics }) {
    this.store = store
    this.credentials = credentials
    this.diagnostics = diagnostics ?? diagnosticsFor(this)
    this.queue = Promise.resolve()
    this.reconcilePromise = null
    this.reconciled = false
    this.needsReconcile = false
    // Tracks pending credential intents this process knows about, so reads
    // can skip the pending record once a full reconcile proved none remain.
    this.scannedClean = false
    this.pendingIds = new Set()
    // Cached hasSecret flags for list views; invalidated on any mutation or
    // reconcile so state() does not read the credential store on every call.
    this.presenceCache = new Map()
    this.journal = new SecretJournal({
      credentials,
      scope: CREDENTIAL_SCOPE,
      pendingScope: PENDING_SCOPE,
      diagnostics: this.diagnostics,
    })
  }

  /** Serialize connection mutations so a staged intent cannot race cleanup. */
  exclusive(task) {
    const run = async () => task()
    const result = this.queue.catch(() => {}).then(run)
    this.queue = result.catch(() => {})
    return result
  }

  async readPending(id) {
    return readPendingPayload(await this.journal.readPending(id))
  }

  async readActiveSecret(id) {
    return normalizeSecret(await this.journal.readActive(id))
  }

  /** Resolve the secret that is effective now, including a staged update. */
  async readSecret(id) {
    // After a full reconcile with no pending intents left, reading the pending
    // record is pure overhead (state() calls this for every connection).
    if (!this.scannedClean || this.needsReconcile || this.pendingIds.has(id)) {
      const pending = await this.readPending(id)
      if (pending) return pending.op === 'set' ? pending.secret : {}
    }
    return this.readActiveSecret(id)
  }

  hasStoredSecret(connection, secret) {
    if (!secret) return false
    const field = connectionSpec(connection.kind).secretField
    return typeof secret[field] === 'string' && secret[field].length > 0
  }

  async publicConnection(connection) {
    let hasSecret = this.presenceCache.get(connection.id)
    if (hasSecret === undefined) {
      const secret = await this.readSecret(connection.id)
      hasSecret = this.hasStoredSecret(connection, secret)
      this.presenceCache.set(connection.id, hasSecret)
    }
    return this.publicConnectionWith(connection, hasSecret)
  }

  /** Record a credential-presence flag known from a save/delete result. */
  rememberPresence(id, hasSecret) {
    this.presenceCache.set(id, Boolean(hasSecret))
  }

  forgetPresence(id) {
    this.presenceCache.delete(id)
  }

  /** Build the browser-safe record with a known credential-presence flag. */
  publicConnectionWith(connection, hasSecret) {
    return {
      id: connection.id,
      name: connection.name,
      kind: connection.kind,
      url: connection.url,
      database: connection.database,
      superTable: connection.superTable || '',
      username: connection.username || '',
      hasSecret: Boolean(hasSecret),
      createdAt: connection.createdAt,
      updatedAt: connection.updatedAt,
    }
  }

  /** Write an intent before the SQLite state commit. */
  async stageSecretSet(id, secret, targetConnection) {
    await this.journal.stage(id, {
      op: 'set',
      secret: normalizeSecret(secret) || {},
      target: connectionTarget(targetConnection),
    })
    this.pendingIds.add(id)
    this.presenceCache.delete(id)
  }

  /** Write a delete intent before the SQLite state commit. */
  async stageSecretDelete(id, targetConnection) {
    await this.journal.stage(id, {
      op: 'delete',
      target: connectionTarget(targetConnection),
    })
    this.pendingIds.add(id)
    this.presenceCache.delete(id)
  }

  async dropPending(id) {
    await this.journal.dropPending(id)
    this.pendingIds.delete(id)
    this.presenceCache.delete(id)
  }

  /**
   * Replay one pending intent. Replaying is idempotent: the live record is
   * written or deleted first, then the intent marker is removed.
   */
  async applyPending(id) {
    const applied = await this.journal.applyPending(id, (pending) => normalizeSecret(pending.secret) || {})
    this.pendingIds.delete(id)
    this.presenceCache.delete(id)
    return applied
  }

  markNeedsReconcile() {
    this.needsReconcile = true
  }

  /**
   * Before editing an existing connection, resolve an intent left by an
   * earlier save. A matching set intent is promoted so the subsequent config
   * update cannot make it look stale and discard an effective new credential;
   * every other leftover intent belongs to a commit that never happened.
   */
  async prepareForSave(id, connection) {
    const pending = await this.readPending(id)
    if (!pending) return
    if (pending.op === 'set' && targetMatches(connection, pending.target)) {
      await this.applyPending(id)
    } else {
      await this.dropPending(id)
    }
  }

  /**
   * Align credentials with committed connection state. This is also the
   * recovery path for a crash after staging an intent but before the state
   * file was atomically renamed.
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
        // Reconciliation is best effort: keep a later state/read eligible to
        // retry instead of making the whole Studio page fail to load.
        this.diagnostics.record('credential-reconcile', error)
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
    this.presenceCache.clear()
    if (!this.credentials || typeof this.credentials.listRecords !== 'function') {
      // Without listRecords pending records cannot be discovered, so reads
      // must keep inspecting the pending key for every connection.
      this.reconciled = true
      this.scannedClean = false
      return result
    }
    const state = await this.store.view((snapshot) => snapshot)
    const byId = new Map(state.connections.map((connection) => [connection.id, connection]))
    const entries = await this.credentials.listRecords()
    for (const entry of entries) {
      const key = String(entry.key)
      if (!key.startsWith(`${PENDING_SCOPE}/`)) continue
      const id = key.slice(PENDING_SCOPE.length + 1)
      if (!id) continue
      try {
        const pending = await this.readPending(id)
        if (!pending) {
          await this.dropPending(id)
          result.removed += 1
          continue
        }
        const connection = byId.get(id)
        if (!connection) {
          if (pending.op === 'delete') await this.applyPending(id)
          else await this.dropPending(id)
          result.removed += 1
          continue
        }
        if (pending.op === 'set' && targetMatches(connection, pending.target)) {
          await this.applyPending(id)
          result.applied += 1
        } else {
          // The JSON commit never happened (or a newer config won). Discard
          // the stale intent without touching the live credential.
          await this.dropPending(id)
          result.removed += 1
        }
      } catch (error) {
        this.diagnostics.record('credential-reconcile', error, `connection=${id}`)
        result.failed += 1
      }
    }
    for (const entry of entries) {
      const key = String(entry.key)
      if (!key.startsWith(`${CREDENTIAL_SCOPE}/`)) continue
      const id = key.slice(CREDENTIAL_SCOPE.length + 1)
      if (!id || byId.has(id)) continue
      try {
        await this.credentials.deleteRecord(key)
        result.removed += 1
      } catch (error) {
        this.diagnostics.record('credential-cleanup', error, `connection=${id}`)
        result.failed += 1
      }
    }
    this.scannedClean = result.failed === 0
    this.pendingIds.clear()
    return result
  }
}
