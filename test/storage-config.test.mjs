import test from 'node:test'
import assert from 'node:assert/strict'
import { access, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { Config } from '../index.js'
import {
  StudioStore,
  defaultDataDirectory,
  resolveDataDirectory,
  storageOptions,
} from '../lib/store.js'

// Native absolute paths keep these checks meaningful on Windows and POSIX CI runners.
const FAKE_HOME = path.join(path.parse(process.cwd()).root, 'Users', 'tester')
const FAKE_DSH_HOME = path.join(path.parse(process.cwd()).root, 'dsh-home')

async function missing(file) {
  await assert.rejects(() => access(file), { code: 'ENOENT' })
}

test('dataDir is an optional Config string whose empty default keeps the DSH_HOME location', () => {
  assert.equal(Config({}).dataDir, '')
  assert.equal(Config({ dataDir: 'D:\\database-studio-data' }).dataDir, 'D:\\database-studio-data')
  assert.throws(() => Config({ dataDir: 42 }))
  const env = { DSH_HOME: FAKE_DSH_HOME }
  const defaultOptions = storageOptions({}, { env, userHome: FAKE_HOME })
  assert.equal(defaultDataDirectory(env, FAKE_HOME), path.join(env.DSH_HOME, 'dsh-database-studio'))
  assert.equal(defaultDataDirectory({}, FAKE_HOME), path.join(FAKE_HOME, '.dsh', 'dsh-database-studio'))
  assert.equal(defaultOptions.file, path.join(env.DSH_HOME, 'dsh-database-studio', 'store.sqlite'))
  assert.equal(defaultOptions.seedDatabaseFile, undefined)
  assert.equal(storageOptions({ dataDir: '   ' }, { env, userHome: FAKE_HOME }).file, defaultOptions.file)
})

test('configured data directories must be absolute or home-relative and may not be files', async () => {
  assert.throws(() => resolveDataDirectory(path.join('relative', 'data'), FAKE_HOME), (error) => (
    error.code === 'config-invalid' && /绝对路径/.test(error.message)
  ))
  assert.equal(resolveDataDirectory('~/data', FAKE_HOME), path.join(FAKE_HOME, 'data'))
  const dir = await mkdtemp(path.join(tmpdir(), 'database-studio-config-invalid-'))
  try {
    const occupied = path.join(dir, 'plain-file')
    await writeFile(occupied, 'not a directory', 'utf8')
    const store = new StudioStore(storageOptions({ dataDir: occupied }))
    await assert.rejects(() => store.snapshot(), (error) => (
      error.code === 'store-path-invalid' && /数据目录/.test(error.message)
    ))
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('first use of a custom directory seeds a copy from the default SQLite DB and retires the old active DB', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'database-studio-config-seed-db-'))
  try {
    const env = { DSH_HOME: path.join(root, 'dsh-home') }
    const userHome = path.join(root, 'user-home')
    const defaults = storageOptions({}, { env, userHome })
    const original = new StudioStore(defaults)
    await original.mutate((draft) => {
      draft.reports.push({ id: 'report-default', name: '默认目录报表' })
      draft.dashboards.push({ id: 'dash-default', name: '默认目录看板', widgets: [] })
    })

    const customDir = path.join(root, 'custom-data')
    const custom = storageOptions({ dataDir: customDir }, { env, userHome })
    const migrated = await new StudioStore(custom).snapshot()
    assert.deepEqual(migrated.reports, [{ id: 'report-default', name: '默认目录报表' }])
    assert.deepEqual(migrated.dashboards, [{ id: 'dash-default', name: '默认目录看板', widgets: [] }])
    assert.equal(custom.file, path.join(customDir, 'store.sqlite'))

    await missing(defaults.file)
    const backup = `${defaults.file}.moved.bak`
    const db = new DatabaseSync(backup)
    try {
      assert.equal(JSON.parse(db.prepare('SELECT data FROM reports').get().data).id, 'report-default')
    } finally {
      db.close()
    }
    // Removing the config later cannot silently reopen the old snapshot.
    assert.deepEqual((await new StudioStore(defaults).snapshot()).reports, [])
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test('an existing configured SQLite DB wins and is never merged with or overwritten by the default DB', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'database-studio-config-existing-db-'))
  try {
    const env = { DSH_HOME: path.join(root, 'dsh-home') }
    const userHome = path.join(root, 'user-home')
    const defaults = storageOptions({}, { env, userHome })
    await new StudioStore(defaults).mutate((draft) => {
      draft.reports.push({ id: 'only-in-default', name: '默认' })
    })
    const customDir = path.join(root, 'custom-data')
    await mkdir(customDir, { recursive: true })
    const custom = storageOptions({ dataDir: customDir }, { env, userHome })
    await new StudioStore({ file: custom.file, legacyFile: custom.legacyFile }).mutate((draft) => {
      draft.reports.push({ id: 'only-in-custom', name: '自定义' })
    })

    const state = await new StudioStore(custom).snapshot()
    assert.deepEqual(state.reports.map((report) => report.id), ['only-in-custom'])
    await access(defaults.file)
    const db = new DatabaseSync(custom.file)
    try {
      assert.equal(db.prepare('SELECT count(*) AS count FROM reports').get().count, 1)
    } finally {
      db.close()
    }
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test('a legacy JSON file in the configured directory takes precedence over the default SQLite DB', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'database-studio-config-target-legacy-'))
  try {
    const env = { DSH_HOME: path.join(root, 'dsh-home') }
    const userHome = path.join(root, 'user-home')
    const defaults = storageOptions({}, { env, userHome })
    await new StudioStore(defaults).mutate((draft) => {
      draft.reports.push({ id: 'default-db-report', name: '默认库' })
    })
    const customDir = path.join(root, 'custom-data')
    await mkdir(customDir, { recursive: true })
    const custom = storageOptions({ dataDir: customDir }, { env, userHome })
    await writeFile(custom.legacyFile, JSON.stringify({
      version: 1, connections: [], reports: [{ id: 'target-json-report', name: '目标目录旧数据' }], dashboards: [],
    }), 'utf8')

    const state = await new StudioStore(custom).snapshot()
    assert.deepEqual(state.reports.map((report) => report.id), ['target-json-report'])
    await access(`${custom.legacyFile}.migrated.bak`)
    await access(defaults.file)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test('a default legacy JSON is used as a fallback seed when configuring a custom directory', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'database-studio-config-seed-legacy-'))
  try {
    const env = { DSH_HOME: path.join(root, 'dsh-home') }
    const userHome = path.join(root, 'user-home')
    const defaults = storageOptions({}, { env, userHome })
    await mkdir(path.dirname(defaults.legacyFile), { recursive: true })
    await writeFile(defaults.legacyFile, JSON.stringify({
      version: 1, connections: [], reports: [{ id: 'legacy-default-report', name: '旧默认数据' }], dashboards: [],
    }), 'utf8')
    const customDir = path.join(root, 'custom-data')
    const custom = storageOptions({ dataDir: customDir }, { env, userHome })
    const state = await new StudioStore(custom).snapshot()
    assert.deepEqual(state.reports.map((report) => report.id), ['legacy-default-report'])
    await missing(defaults.legacyFile)
    await access(`${defaults.legacyFile}.migrated.bak`)
    await access(custom.file)
    await missing(defaults.file)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})
