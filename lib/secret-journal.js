import { StudioError } from './store.js'
import { diagnosticsFor } from '../diagnostics.js'

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

/**
 * Crash-safe, replayable updates that span the plugin SQLite state and DSH's
 * credential store.
 *
 * The pending credential is an intent. Readers prefer it, so a committed
 * config uses the new credential even when promotion failed. Reconciliation
 * compares the intent's target snapshot with committed state and either
 * promotes or discards it. This class owns only the credential-store side;
 * entities decide how an intent's target is compared with their state.
 */
export class SecretJournal {
  constructor({ credentials, scope, pendingScope = `${scope}-pending`, diagnostics }) {
    this.credentials = credentials
    this.scope = scope
    this.pendingScope = pendingScope
    this.diagnostics = diagnostics ?? diagnosticsFor(this)
  }

  activeKey(id) {
    return `${this.scope}/${id}`
  }

  pendingKey(id) {
    return `${this.pendingScope}/${id}`
  }

  /** Fail with a clear StudioError when DSH's credential service is absent. */
  requireCredentials(label) {
    if (this.credentials === undefined || this.credentials === null
      || typeof this.credentials.readRecord !== 'function') {
      throw new StudioError('credentials-failed', `DSH 凭据服务不可用，无法${label}。`, 500)
    }
    return this.credentials
  }

  async write(label, task) {
    try {
      return await task()
    } catch (error) {
      if (error instanceof StudioError) throw error
      throw new StudioError('credentials-failed', `凭据未能${label}：${error?.message || String(error)}`, 500)
    }
  }

  /** Return the raw active payload, or undefined for a missing/invalid record. */
  async readActive(id) {
    const credentials = this.requireCredentials('读取凭据')
    const record = await credentials.readRecord(this.activeKey(id))
    if (!record || record.kind !== 'grant' || !isObject(record.payload)) return undefined
    return record.payload
  }

  /** Return a pending intent payload, or undefined for a missing/invalid record. */
  async readPending(id) {
    const credentials = this.requireCredentials('读取暂存记录')
    const record = await credentials.readRecord(this.pendingKey(id))
    if (!record || record.kind !== 'grant' || !isObject(record.payload)) return undefined
    const op = record.payload.op
    if (op !== 'set' && op !== 'delete') return undefined
    return record.payload
  }

  async stage(id, payload) {
    const credentials = this.requireCredentials('暂存')
    await this.write('暂存', () => credentials.modifyRecord(this.pendingKey(id), async () => ({
      kind: 'grant',
      payload,
    })))
  }

  async dropPending(id) {
    const credentials = this.requireCredentials('清理暂存记录')
    await this.write('清理暂存记录', () => credentials.deleteRecord(this.pendingKey(id)))
  }

  /**
   * Apply one already-committed intent. `toActivePayload` maps a staged set
   * intent to the payload stored at the active key. Replaying is idempotent.
   */
  async applyPending(id, toActivePayload = (payload) => payload) {
    const credentials = this.requireCredentials('提交')
    return this.write('提交', async () => {
      const pending = await this.readPending(id)
      if (!pending) return false
      if (pending.op === 'delete') {
        await credentials.deleteRecord(this.activeKey(id))
      } else {
        const payload = toActivePayload(pending)
        await credentials.modifyRecord(this.activeKey(id), async () => ({
          kind: 'grant',
          payload,
        }))
      }
      await credentials.deleteRecord(this.pendingKey(id))
      return true
    })
  }
}
