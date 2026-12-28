import { access, chmod, mkdir, readFile, rename, unlink } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { homedir } from 'node:os'
import path from 'node:path'
import { randomBytes } from 'node:crypto'
import { DatabaseSync, backup as backupDatabase } from 'node:sqlite'
import Schema from '@deepseek-ai/schemastery'
import { diagnosticsFor } from '../diagnostics.js'

/** Optional plugin configuration shown by DSH's plugin settings. */
export const Config = Schema.object({
  dataDir: Schema.string().default('').description('数据库工作台数据目录的绝对路径（也可用 ~ 开头）。留空使用 $DSH_HOME/dsh-database-studio。'),
})

/** A user-facing error with a stable code and HTTP status. */
export class StudioError extends Error {
  constructor(code, message, status = 400) {
    super(message)
    this.name = 'StudioError'
    this.code = code
    this.status = status
  }
}

/** Current logical state shape. Each entity is stored as one JSON document in SQLite. */
export const CURRENT_STATE_VERSION = 4
/** SQLite table-layout version, tracked with PRAGMA user_version. */
export const STORAGE_SCHEMA_VERSION = 3

/** Ordered shape migrations applied to legacy JSON before its first SQLite import. */
const STATE_MIGRATIONS = new Map([
  [1, (state) => ({
    ...state,
    version: 2,
    // v1 already tolerated these arrays as optional; v2 makes them part of the schema.
    thingSources: Array.isArray(state.thingSources) ? state.thingSources : [],
    dictionaries: Array.isArray(state.dictionaries) ? state.dictionaries : [],
  })],
  [2, (state) => ({
    ...state,
    version: 3,
    // v3 adds AI report suggestions awaiting user confirmation.
    suggestions: Array.isArray(state.suggestions) ? state.suggestions : [],
  })],
  [3, (state) => ({
    ...state,
    version: 4,
    // v4 adds AI dashboard suggestions awaiting user confirmation.
    dashboardSuggestions: Array.isArray(state.dashboardSuggestions) ? state.dashboardSuggestions : [],
  })],
])

/**
 * SQLite tables are one table per aggregate, with UI order preserved by
 * `position`. Entity bodies stay JSON so adding report/chart fields does not
 * require a column migration; relationships and collection shape are enforced
 * by the store rather than by rewriting one global document file.
 */
const TABLES = Object.freeze([
  Object.freeze({ stateKey: 'connections', table: 'connections', key: 'id' }),
  Object.freeze({ stateKey: 'reports', table: 'reports', key: 'id' }),
  Object.freeze({ stateKey: 'dashboards', table: 'dashboards', key: 'id' }),
  Object.freeze({ stateKey: 'thingSources', table: 'thing_sources', key: 'id' }),
  Object.freeze({ stateKey: 'dictionaries', table: 'dictionaries', key: 'connectionId' }),
  Object.freeze({ stateKey: 'suggestions', table: 'report_suggestions', key: 'id' }),
  Object.freeze({ stateKey: 'dashboardSuggestions', table: 'dashboard_suggestions', key: 'id' }),
])

/** Return the empty persisted state in the current schema. */
export function emptyState() {
  return {
    version: CURRENT_STATE_VERSION,
    connections: [],
    reports: [],
    dashboards: [],
    thingSources: [],
    dictionaries: [],
    suggestions: [],
    dashboardSuggestions: [],
  }
}

/** Upgrade an older parsed document to the current schema without mutating it. */
export function migrateState(value) {
  if (!isRecord(value) || !Number.isInteger(value.version)) return value
  let state = value
  while (state.version < CURRENT_STATE_VERSION) {
    const migrate = STATE_MIGRATIONS.get(state.version)
    if (!migrate) return value
    state = migrate(state)
  }
  return state
}

/** Generate a lowercase, hyphenated id that is also a valid credential-key segment. */
export function makeId(prefix) {
  return `${prefix}-${randomBytes(6).toString('hex')}`
}

function stateDatabaseFile() {
  return path.join(defaultDataDirectory(), 'store.sqlite')
}

/** Default directory for plugin-owned data: `$DSH_HOME/dsh-database-studio`. */
export function defaultDataDirectory(env = process.env, userHome = homedir()) {
  const home = env.DSH_HOME || path.join(userHome, '.dsh')
  return path.join(home, 'dsh-database-studio')
}

/**
 * Resolve the optional `dataDir` plugin setting. Empty means the historical
 * DSH_HOME location. A configured directory must be absolute (or `~` based)
 * so it never depends on the host's current working directory.
 */
export function resolveDataDirectory(dataDir, userHome = homedir()) {
  if (dataDir === undefined || dataDir === null || String(dataDir).trim() === '') {
    return path.resolve(defaultDataDirectory())
  }
  if (typeof dataDir !== 'string') {
    throw new StudioError('config-invalid', 'dataDir 必须是目录路径字符串。', 500)
  }
  let text = dataDir.trim()
  if (text === '~' || text.startsWith('~/') || text.startsWith('~\\')) {
    text = path.join(userHome, text.slice(1))
  }
  if (/[\u0000-\u001f\u007f]/.test(text)) {
    throw new StudioError('config-invalid', 'dataDir 不能包含控制字符。', 500)
  }
  if (!path.isAbsolute(text)) {
    throw new StudioError('config-invalid', 'dataDir 必须是绝对路径（或使用 ~ 表示用户主目录），不能依赖进程工作目录。', 500)
  }
  return path.resolve(text)
}

/**
 * Build StudioStore options for the configured data directory.
 *
 * When a custom directory is selected for the first time, existing default
 * SQLite data (or the legacy default store.json) is used as a one-time seed.
 * An already existing database in the configured directory always wins; it is
 * never merged with or overwritten by the default location.
 */
export function storageOptions({ dataDir } = {}, { env = process.env, userHome = homedir() } = {}) {
  const defaultDirectory = path.resolve(defaultDataDirectory(env, userHome))
  const custom = dataDir !== undefined && dataDir !== null && String(dataDir).trim() !== ''
  const target = custom
    ? resolveDataDirectory(dataDir, userHome)
    : defaultDirectory
  const sameDirectory = process.platform === 'win32'
    ? target.toLowerCase() === defaultDirectory.toLowerCase()
    : target === defaultDirectory
  const options = {
    dataDir: target,
    file: path.join(target, 'store.sqlite'),
    legacyFile: path.join(target, 'store.json'),
  }
  if (!sameDirectory) {
    options.seedDatabaseFile = path.join(defaultDirectory, 'store.sqlite')
    options.seedLegacyFile = path.join(defaultDirectory, 'store.json')
  }
  return options
}

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

/** Freeze an entity tree so loaded state can be shared safely between reads and drafts. */
function deepFreeze(value) {
  if (value === null || typeof value !== 'object') return value
  if (Object.isFrozen(value)) return value
  if (Array.isArray(value)) {
    for (const item of value) deepFreeze(item)
  } else {
    for (const key of Object.keys(value)) deepFreeze(value[key])
  }
  return Object.freeze(value)
}

/** Copy-on-write draft: new top-level collections that share frozen entities. */
function mutableDraft(state) {
  const draft = { version: state.version }
  for (const layout of TABLES) {
    // Dictionaries carry the largest payloads (models/properties). They are
    // frozen and shared by reference; changes replace the dictionary entity.
    // Other tables are small and stay deep-cloned so callers can mutate drafts.
    draft[layout.stateKey] = layout.stateKey === 'dictionaries'
      ? [...state[layout.stateKey]]
      : structuredClone(state[layout.stateKey])
  }
  return draft
}

/**
 * Validate a complete state document or a legacy JSON migration source.
 * Throws StudioError rather than silently repairing corrupt data.
 */
export function normalizeLoadedState(value) {
  const migrated = migrateState(value)
  if (!isRecord(migrated) || migrated.version !== CURRENT_STATE_VERSION
    || !Array.isArray(migrated.connections)
    || !Array.isArray(migrated.reports)
    || !Array.isArray(migrated.dashboards)
    || !Array.isArray(migrated.thingSources)
    || !Array.isArray(migrated.dictionaries)
    || !Array.isArray(migrated.suggestions)
    || !Array.isArray(migrated.dashboardSuggestions)) {
    throw new StudioError('store-invalid', '数据库工作台的本地数据格式无效；为避免覆盖已有数据，未作自动修复。', 500)
  }
  for (const layout of TABLES) {
    const seen = new Set()
    for (const item of migrated[layout.stateKey]) {
      const key = isRecord(item) ? item[layout.key] : undefined
      const valid = layout.key === 'connectionId'
        ? typeof key === 'string' && key.length > 0
          && Array.isArray(item.models) && Array.isArray(item.properties)
        : isRecord(item) && typeof item.id === 'string' && item.id.length > 0
      if (!valid) {
        throw new StudioError('store-invalid', `数据库工作台的本地数据在 ${layout.stateKey} 中有无效记录。`, 500)
      }
      if (seen.has(key)) {
        throw new StudioError('store-invalid', `数据库工作台的本地数据在 ${layout.stateKey} 中有重复记录。`, 500)
      }
      seen.add(key)
    }
  }
  return migrated
}

function removeIfExists(file) {
  return unlink(file).catch((error) => {
    if (error?.code !== 'ENOENT') throw error
  })
}

/**
 * Durable plugin state stored in SQLite through Node's built-in driver.
 * Reads keep an in-memory snapshot; writes diff the changed draft against it
 * and upsert/delete only affected entity rows inside one IMMEDIATE transaction.
 */
export class StudioStore {
  constructor(options = {}) {
    this.file = options.file || stateDatabaseFile()
    this.legacyFile = options.legacyFile || path.join(path.dirname(this.file), 'store.json')
    this.seedDatabaseFile = options.seedDatabaseFile
      && path.resolve(options.seedDatabaseFile) !== path.resolve(this.file)
      ? options.seedDatabaseFile : null
    this.seedLegacyFile = options.seedLegacyFile
      && path.resolve(options.seedLegacyFile) !== path.resolve(this.legacyFile)
      ? options.seedLegacyFile : null
    if (path.resolve(this.file) === path.resolve(this.legacyFile)) {
      throw new StudioError('store-invalid', 'SQLite 状态文件不能与旧 JSON 文件使用同一路径。', 500)
    }
    this.loaded = false
    this.state = emptyState()
    this.readyPromise = null
    this.queue = Promise.resolve()
    this.diagnostics = options.diagnostics ?? diagnosticsFor(this)
  }

  _openDatabase({ wal = false } = {}) {
    let db
    try {
      db = new DatabaseSync(this.file)
      db.exec('PRAGMA busy_timeout = 5000')
      if (wal) db.exec('PRAGMA journal_mode = WAL')
      // synchronous defaults to FULL (2) on every new SQLite connection, so
      // re-asserting it (which forces a sync and costs milliseconds) is
      // unnecessary; WAL mode is persisted in the database file itself and
      // only needs to be ensured during initialization.
      return db
    } catch (error) {
      try { db?.close() } catch { /* ignore close failure after open error */ }
      throw new StudioError('store-invalid', `无法打开数据库工作台的 SQLite 数据文件：${error?.message || String(error)}`, 500)
    }
  }

  _createSchema(db) {
    db.exec(`
      CREATE TABLE IF NOT EXISTS connections (
        id TEXT PRIMARY KEY, position INTEGER NOT NULL, data TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS reports (
        id TEXT PRIMARY KEY, position INTEGER NOT NULL, data TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS dashboards (
        id TEXT PRIMARY KEY, position INTEGER NOT NULL, data TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS thing_sources (
        id TEXT PRIMARY KEY, position INTEGER NOT NULL, data TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS dictionaries (
        id TEXT PRIMARY KEY, position INTEGER NOT NULL, data TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS report_suggestions (
        id TEXT PRIMARY KEY, position INTEGER NOT NULL, data TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS dashboard_suggestions (
        id TEXT PRIMARY KEY, position INTEGER NOT NULL, data TEXT NOT NULL
      );
      PRAGMA user_version = ${STORAGE_SCHEMA_VERSION};
    `)
  }

  _migrateSchema(db) {
    let version
    try {
      version = Number(db.prepare('PRAGMA user_version').get().user_version)
    } catch (error) {
      throw new StudioError('store-invalid', `数据库工作台的 SQLite 数据文件无法读取：${error?.message || String(error)}`, 500)
    }
    if (version > STORAGE_SCHEMA_VERSION) {
      throw new StudioError('store-invalid', `数据库工作台的 SQLite 存储版本 ${version} 高于当前支持的版本 ${STORAGE_SCHEMA_VERSION}；为避免覆盖已有数据，未作自动修复。`, 500)
    }
    if (version === STORAGE_SCHEMA_VERSION) return
    if (version !== 1 && version !== 2) {
      throw new StudioError('store-invalid', `数据库工作台的 SQLite 存储版本 ${version} 不受支持。`, 500)
    }
    // v1 -> v2 adds report_suggestions, v2 -> v3 adds dashboard_suggestions;
    // IF NOT EXISTS keeps each upgrade idempotent.
    db.exec('BEGIN IMMEDIATE')
    try {
      this._createSchema(db)
      db.exec('COMMIT')
    } catch (error) {
      try { db.exec('ROLLBACK') } catch { /* transaction may already be closed */ }
      if (error instanceof StudioError) throw error
      throw new StudioError('store-invalid', `数据库工作台的 SQLite 存储迁移失败：${error?.message || String(error)}`, 500)
    }
  }

  _readState(db) {
    const state = emptyState()
    const encoded = new Map()
    for (const layout of TABLES) {
      let rows
      try {
        rows = db.prepare(`SELECT data FROM ${layout.table} ORDER BY position ASC`).all()
      } catch (error) {
        throw new StudioError('store-invalid', `数据库工作台的 SQLite 表 ${layout.table} 无法读取：${error?.message || String(error)}`, 500)
      }
      const tableEncoded = new Map()
      state[layout.stateKey] = rows.map((row) => {
        let item
        try {
          item = JSON.parse(row.data)
        } catch {
          throw new StudioError('store-invalid', `数据库工作台的 SQLite 表 ${layout.table} 含无效 JSON。`, 500)
        }
        if (item && typeof item === 'object' && typeof item[layout.key] === 'string') {
          tableEncoded.set(item[layout.key], row.data)
        }
        return item
      })
      encoded.set(layout.stateKey, tableEncoded)
    }
    const normalized = normalizeLoadedState(state)
    // Freeze state entities so the shared dictionary references used by drafts
    // can never be mutated in place and surface mistakes immediately.
    for (const layout of TABLES) {
      for (const item of normalized[layout.stateKey]) deepFreeze(item)
    }
    this.encoded = encoded
    return normalized
  }

  async _readLegacyState(file) {
    let text
    try {
      text = await readFile(file, 'utf8')
    } catch (error) {
      if (error?.code === 'ENOENT') return null
      throw error
    }
    let parsed
    try {
      parsed = JSON.parse(text)
    } catch {
      throw new StudioError('store-invalid', '数据库工作台的本地数据文件不是有效的 JSON；为避免覆盖已有数据，未作自动修复。', 500)
    }
    return normalizeLoadedState(parsed)
  }

  async _initialize() {
    try {
      await mkdir(path.dirname(this.file), { recursive: true })
    } catch (error) {
      throw new StudioError('store-path-invalid', `无法使用数据库工作台数据目录：${error?.message || String(error)}`, 500)
    }
    let justSeeded = false
    if (!existsSync(this.file)) {
      // A configured directory owns its own legacy file. Only when it is new
      // and empty do we seed from the historical default location.
      let legacyState = await this._readLegacyState(this.legacyFile)
      let legacySource = legacyState ? this.legacyFile : null
      if (!legacyState && this.seedDatabaseFile && existsSync(this.seedDatabaseFile)) {
        try {
          const source = new DatabaseSync(this.seedDatabaseFile, { readOnly: true })
          try {
            await backupDatabase(source, this.file)
          } finally {
            source.close()
          }
          justSeeded = true
        } catch (error) {
          await this._removeNewDatabaseFiles()
          throw new StudioError('store-invalid', `无法把默认 SQLite 数据库复制到配置的数据目录：${error?.message || String(error)}`, 500)
        }
      } else if (!legacyState && this.seedLegacyFile) {
        legacyState = await this._readLegacyState(this.seedLegacyFile)
        if (legacyState) legacySource = this.seedLegacyFile
      }

      if (!justSeeded) {
        try {
          const db = this._openDatabase({ wal: true })
          try {
            this._createSchema(db)
            if (legacyState) {
              db.exec('BEGIN IMMEDIATE')
              try {
                for (const layout of TABLES) this._upsertAll(db, layout, legacyState[layout.stateKey])
                db.exec('COMMIT')
              } catch (error) {
                try { db.exec('ROLLBACK') } catch { /* transaction may already be closed */ }
                throw error
              }
              const imported = this._readState(db)
              if (JSON.stringify(imported) !== JSON.stringify(legacyState)) {
                throw new StudioError('store-invalid', '旧 JSON 状态导入 SQLite 后校验不一致，已中止迁移。', 500)
              }
            }
          } finally {
            db.close()
          }
        } catch (error) {
          // We only enter this branch for a brand-new DB path. Remove a partial
          // database so the source remains authoritative and a retry is clean.
          await this._removeNewDatabaseFiles()
          throw error
        }
        await chmod(this.file, 0o600).catch((error) => {
          this.diagnostics.record('store-permissions', error, `file=${path.basename(this.file)}`)
        })
        if (legacyState) await this._preserveLegacyFile(legacySource)
      }
    }

    let initialized
    const db = this._openDatabase({ wal: true })
    try {
      this._migrateSchema(db)
      initialized = this._readState(db)
    } finally {
      db.close()
    }
    if (justSeeded) {
      await chmod(this.file, 0o600).catch((error) => {
        this.diagnostics.record('store-permissions', error, `file=${path.basename(this.file)}`)
      })
      await this._retireSeedDatabase()
    }
    this.state = initialized
    this.loaded = true
    return this
  }

  async _removeNewDatabaseFiles() {
    await removeIfExists(this.file).catch(() => {})
    await removeIfExists(`${this.file}-wal`).catch(() => {})
    await removeIfExists(`${this.file}-shm`).catch(() => {})
  }

  async _moveToBackup(source, suffix) {
    let backup = `${source}${suffix}`
    try {
      await access(backup)
      backup = `${source}.${Date.now()}${suffix}`
    } catch (error) {
      if (error?.code !== 'ENOENT') return null
    }
    try {
      await rename(source, backup)
      return backup
    } catch (error) {
      // Keeping the original in place is safe: once the target DB exists it is
      // never imported again. A failed backup rename must not undo migration.
      this.diagnostics.record('store-backup', error, `file=${path.basename(source)}`)
      return null
    }
  }

  async _preserveLegacyFile(source = this.legacyFile) {
    if (!source) return null
    return this._moveToBackup(source, '.migrated.bak')
  }

  async _retireSeedDatabase() {
    if (!this.seedDatabaseFile) return
    const backup = await this._moveToBackup(this.seedDatabaseFile, '.moved.bak')
    if (!backup) return
    for (const suffix of ['-wal', '-shm']) {
      try {
        await access(`${this.seedDatabaseFile}${suffix}`)
        await rename(`${this.seedDatabaseFile}${suffix}`, `${backup}${suffix}`)
      } catch (error) {
        if (error?.code !== 'ENOENT') {
          // A sidecar left in place is harmless; keep the failure visible in diagnostics.
          this.diagnostics.record('store-backup', error, `file=${path.basename(this.seedDatabaseFile)}${suffix}`)
        }
      }
    }
  }

  _upsertAll(db, layout, items) {
    const statement = db.prepare(`
      INSERT INTO ${layout.table} (id, position, data) VALUES (?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET position = excluded.position, data = excluded.data
    `)
    items.forEach((item, index) => {
      statement.run(item[layout.key], index, JSON.stringify(item))
    })
  }

  _commitDraft(draft) {
    const db = this._openDatabase({})
    const encodedByTable = new Map()
    const createdItems = []
    try {
      db.exec('BEGIN IMMEDIATE')
      try {
        for (const layout of TABLES) {
          const isShared = layout.stateKey === 'dictionaries'
          const before = new Map(this.state[layout.stateKey].map((item, index) => [
            item[layout.key], { item, index },
          ]))
          const after = new Map(draft[layout.stateKey].map((item, index) => [
            item[layout.key], { item, index },
          ]))
          const previousEncoded = this.encoded?.get(layout.stateKey) || new Map()
          const nextEncoded = new Map()
          const remove = db.prepare(`DELETE FROM ${layout.table} WHERE id = ?`)
          for (const id of before.keys()) {
            if (!after.has(id)) remove.run(id)
          }
          const upsert = db.prepare(`
            INSERT INTO ${layout.table} (id, position, data) VALUES (?, ?, ?)
            ON CONFLICT(id) DO UPDATE SET position = excluded.position, data = excluded.data
          `)
          for (const [id, entry] of after) {
            const previous = before.get(id)
            if (isShared && previous && previous.item === entry.item) {
              // Shared frozen dictionary reference: not cloned, so skip the
              // (potentially megabyte) JSON serialization unless moved.
              const cached = previousEncoded.get(id)
              const text = cached === undefined ? JSON.stringify(entry.item) : cached
              nextEncoded.set(id, text)
              if (previous.index !== entry.index) upsert.run(id, entry.index, text)
              continue
            }
            // Small cloned entities: serialize once and compare with the
            // cached text from the previous read/commit.
            const text = JSON.stringify(entry.item)
            nextEncoded.set(id, text)
            if (!previous || previous.index !== entry.index || previousEncoded.get(id) !== text) {
              upsert.run(id, entry.index, text)
            }
            if (!previous || previous.item !== entry.item) createdItems.push(entry.item)
          }
          encodedByTable.set(layout.stateKey, nextEncoded)
        }
        db.exec('COMMIT')
      } catch (error) {
        try { db.exec('ROLLBACK') } catch { /* transaction may already be closed */ }
        throw error
      }
    } catch (error) {
      if (error instanceof StudioError) throw error
      throw new StudioError('store-write-failed', `数据库工作台的 SQLite 写入失败：${error?.message || String(error)}`, 500)
    } finally {
      db.close()
    }
    for (const item of createdItems) deepFreeze(item)
    this.encoded = encodedByTable
  }

  /** Load the state once; transient failures remain retryable. */
  async ready() {
    if (this.loaded) return this
    if (this.readyPromise === null) {
      this.readyPromise = this._initialize().catch((error) => {
        this.readyPromise = null
        throw error
      })
    }
    return this.readyPromise
  }

  /** Return an isolated copy of the current state. */
  async snapshot() {
    await this.ready()
    return structuredClone(this.state)
  }

  /**
   * Clone only a projection of state. Query hot paths should use this instead
   * of snapshot() so unrelated reports, dashboards and dictionaries are not
   * copied for every request. The DB still backs the stored rows; this is an
   * in-memory projection of the loaded snapshot, not a partial disk query.
   */
  async read(selector) {
    await this.ready()
    return structuredClone(selector(this.state))
  }

  /**
   * Return a read-only projection without cloning. State objects are never
   * mutated in place (mutations replace the snapshot), so hot query paths can
   * read reports/connections/dictionaries directly instead of cloning large
   * dictionaries on every request. Callers must not mutate the result.
   */
  async view(selector) {
    await this.ready()
    return selector(this.state)
  }

  /**
   * Apply a change to a draft. Entities in the loaded snapshot are frozen and
   * shared by reference; the draft only gets shallow copies of the top-level
   * collections, so a change replaces entities instead of mutating them and
   * unchanged entities (for example a large dictionary) are neither cloned
   * nor re-serialized. Changed entity rows are written in one SQLite
   * transaction before the draft becomes visible in memory, so a failed DB
   * write or thrown change is a no-op from the application's perspective.
   */
  async mutate(change) {
    await this.ready()
    const run = async () => {
      const draft = mutableDraft(this.state)
      const value = await change(draft)
      this._commitDraft(draft)
      this.state = draft
      return structuredClone(value)
    }
    const result = this.queue.catch(() => {}).then(run)
    this.queue = result.catch(() => {})
    return result
  }
}
