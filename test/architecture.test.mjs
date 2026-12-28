import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { CHART_TYPES, CHART_DEFINITIONS } from '../shared/chart-types.js'
import { findFreeSlot } from '../shared/dashboard-grid.js'
import { resolveLayout, defaultWidgetDimensions } from '../lib/dashboard-layout.js'
import { CURRENT_STATE_VERSION, STORAGE_SCHEMA_VERSION, StudioStore } from '../lib/store.js'
import { connectionSpec, engineDefinitions, ENGINE_KINDS } from '../lib/adapters.js'
import { engineSpec } from '../shared/engines.js'
import { initRuntime } from '../src/client/runtime.js'
import { registerChartView, STANDARD_CHART_VIEW, DataView } from '../src/client/charts.js'

test('chart metadata is the single source for host and browser registration', () => {
  assert.ok(CHART_TYPES.includes('dualCombo'))
  assert.equal(defaultWidgetDimensions('gauge').w, CHART_DEFINITIONS.gauge.defaultSize.w)
  assert.equal(CHART_DEFINITIONS.stat.minHeight, 2)
})

test('an engine has one descriptor shared by validation and runtime adapters', () => {
  assert.deepEqual(ENGINE_KINDS, ['tdengine', 'influxdb3'])
  for (const kind of ENGINE_KINDS) {
    assert.equal(engineDefinitions()[kind].spec, engineSpec(kind))
    assert.equal(engineSpec(kind), connectionSpec(kind))
    assert.equal(typeof engineDefinitions()[kind].adapter.prepareQuery, 'function')
  }
})

test('every declared chart type has a renderer or the standard family resolver', () => {
  initRuntime({
    createElement: (type, props, ...children) => ({ type, props, children }),
    useState: (value) => [value, () => {}],
    useEffect: () => {},
    useRef: (value) => ({ current: value }),
    useMemo: (fn) => fn(),
    useCallback: (fn) => fn,
  })
  const props = {
    result: {
      columns: [
        { name: 'time', type: 'TIMESTAMP' }, { name: 'value', type: 'DOUBLE' },
        { name: 'device', type: 'VARCHAR' }, { name: 'state', type: 'VARCHAR' },
      ],
      rows: [['2026-01-01T00:00:00Z', 1.5, 'M1', 'running']],
    },
    xField: '', yFields: ['value'], t: (key) => key,
  }
  for (const chartType of CHART_TYPES) {
    const view = DataView({ ...props, chartType })
    assert.ok(view && view.type, `${chartType} should resolve to a component`)
  }
  // The extension seam is public: a newly declared chart can supply its own resolver.
  const Radar = () => null
  registerChartView('radar-test', () => ({ component: Radar, props: { series: ['a'] } }))
  const custom = DataView({ ...props, chartType: 'radar-test' })
  assert.equal(custom.type, Radar)
  assert.deepEqual(custom.props, { series: ['a'] })
  assert.equal(typeof STANDARD_CHART_VIEW, 'function')
})

test('browser and host use the same bounded grid placement policy', () => {
  const spot = findFreeSlot([], 3, 4, { x: 0, y: 1200 })
  assert.deepEqual(spot, { x: 0, y: 0 })
  const placed = resolveLayout([{ id: 'w', reportId: 'r', w: 3, h: 4, x: 0, y: 1200 }])
  assert.deepEqual([placed[0].x, placed[0].y], [spot.x, spot.y])
})

test('legacy v1 JSON is imported into SQLite, backed up, and removed from the active path', async () => {
  assert.equal(CURRENT_STATE_VERSION, 4)
  const dir = await mkdtemp(path.join(tmpdir(), 'database-studio-store-migrate-'))
  try {
    const file = path.join(dir, 'store.sqlite')
    const legacyFile = path.join(dir, 'store.json')
    await writeFile(legacyFile, JSON.stringify({
      version: 1, connections: [], reports: [], dashboards: [],
    }), 'utf8')
    const store = new StudioStore({ file, legacyFile })
    const state = await store.snapshot()
    assert.equal(state.version, 4)
    assert.deepEqual(state.thingSources, [])
    assert.deepEqual(state.dictionaries, [])
    assert.deepEqual(state.suggestions, [])
    assert.deepEqual(state.dashboardSuggestions, [])

    await assert.rejects(() => readFile(legacyFile, 'utf8'), { code: 'ENOENT' })
    const backup = await readFile(`${legacyFile}.migrated.bak`, 'utf8')
    assert.equal(JSON.parse(backup).version, 1)
    const db = new DatabaseSync(file)
    try {
      assert.equal(Number(db.prepare('PRAGMA user_version').get().user_version), STORAGE_SCHEMA_VERSION)
      assert.equal(db.prepare('SELECT count(*) AS count FROM dashboards').get().count, 0)
      for (const table of ['connections', 'reports', 'dashboards', 'thing_sources', 'dictionaries', 'report_suggestions', 'dashboard_suggestions']) {
        assert.equal(db.prepare(`SELECT count(*) AS count FROM ${table}`).get().count, 0)
      }
    } finally {
      db.close()
    }

    await store.mutate((draft) => { draft.dashboards.push({ id: 'dash-1' }) })
    const reopened = new StudioStore({ file, legacyFile })
    const persisted = await reopened.snapshot()
    assert.equal(persisted.version, 4)
    assert.equal(persisted.dashboards[0].id, 'dash-1')
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('legacy JSON migration preserves every aggregate, entity order, and Unicode content', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'database-studio-store-rich-migrate-'))
  try {
    const file = path.join(dir, 'store.sqlite')
    const legacyFile = path.join(dir, 'store.json')
    const legacy = {
      version: 1,
      connections: [
        { id: 'conn-b', name: '车间电压', kind: 'tdengine', url: 'http://127.0.0.1:6041', database: 'demo', superTable: 'meters', username: 'root', createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z' },
        { id: 'conn-a', name: 'Metrics', kind: 'influxdb3', url: 'http://127.0.0.1:8181', database: 'metrics', superTable: '', username: '', createdAt: '2026-01-02T00:00:00.000Z', updatedAt: '2026-01-02T00:00:00.000Z' },
      ],
      reports: [
        { id: 'report-z', name: '温度趋势', connectionId: 'conn-b', sql: 'SELECT ts, temp FROM meters', chartType: 'line', yFields: ['temp'], createdAt: '2026-01-03T00:00:00.000Z', updatedAt: '2026-01-03T00:00:00.000Z' },
        { id: 'report-a', name: '压力仪表', connectionId: 'conn-a', sql: 'SELECT time, pressure FROM samples', chartType: 'gauge', yFields: ['pressure'], gaugeMin: 0, gaugeMax: 10, createdAt: '2026-01-04T00:00:00.000Z', updatedAt: '2026-01-04T00:00:00.000Z' },
      ],
      dashboards: [
        { id: 'dash-2', name: '夜间看板', widgets: [], updatedAt: '2026-01-05T00:00:00.000Z' },
        { id: 'dash-1', name: '晨间看板', widgets: [], updatedAt: '2026-01-06T00:00:00.000Z' },
      ],
      thingSources: [
        { id: 'thing-1', name: '设备物模型', baseUrl: 'https://iot.example.test', method: 'GET' },
      ],
      dictionaries: [
        { connectionId: 'conn-b', sourceId: 'thing-1', sourceName: '设备物模型', models: [{ code: 'M1', name: '电机' }], properties: [], syncedAt: '2026-01-07T00:00:00.000Z' },
      ],
    }
    const original = JSON.stringify(legacy)
    await writeFile(legacyFile, original, 'utf8')
    const state = await new StudioStore({ file, legacyFile }).snapshot()
    assert.equal(state.version, 4)
    assert.deepEqual(state.suggestions, [])
    assert.deepEqual(state.dashboardSuggestions, [])
    assert.deepEqual(state.connections, legacy.connections)
    assert.deepEqual(state.reports, legacy.reports)
    assert.deepEqual(state.dashboards, legacy.dashboards)
    assert.deepEqual(state.thingSources, legacy.thingSources)
    assert.deepEqual(state.dictionaries, legacy.dictionaries)
    assert.equal(await readFile(`${legacyFile}.migrated.bak`, 'utf8'), original)

    const db = new DatabaseSync(file)
    try {
      assert.deepEqual(db.prepare('SELECT id FROM connections ORDER BY position').all().map((row) => row.id), ['conn-b', 'conn-a'])
      assert.deepEqual(db.prepare('SELECT id FROM reports ORDER BY position').all().map((row) => row.id), ['report-z', 'report-a'])
      assert.deepEqual(db.prepare('SELECT id FROM dashboards ORDER BY position').all().map((row) => row.id), ['dash-2', 'dash-1'])
      assert.equal(db.prepare('SELECT id FROM dictionaries').get().id, 'conn-b')
    } finally {
      db.close()
    }
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('an existing v2 SQLite layout is upgraded in place to add dashboard suggestions', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'database-studio-store-layout-upgrade-v2-'))
  try {
    const file = path.join(dir, 'store.sqlite')
    const db = new DatabaseSync(file)
    try {
      db.exec(`
        CREATE TABLE connections (id TEXT PRIMARY KEY, position INTEGER NOT NULL, data TEXT NOT NULL);
        CREATE TABLE reports (id TEXT PRIMARY KEY, position INTEGER NOT NULL, data TEXT NOT NULL);
        CREATE TABLE dashboards (id TEXT PRIMARY KEY, position INTEGER NOT NULL, data TEXT NOT NULL);
        CREATE TABLE thing_sources (id TEXT PRIMARY KEY, position INTEGER NOT NULL, data TEXT NOT NULL);
        CREATE TABLE dictionaries (id TEXT PRIMARY KEY, position INTEGER NOT NULL, data TEXT NOT NULL);
        CREATE TABLE report_suggestions (id TEXT PRIMARY KEY, position INTEGER NOT NULL, data TEXT NOT NULL);
        PRAGMA user_version = 2;
      `)
      db.prepare('INSERT INTO report_suggestions (id, position, data) VALUES (?, ?, ?)').run(
        'suggestion-1', 0, JSON.stringify({ id: 'suggestion-1', connectionId: 'conn-1', name: '旧推荐' }),
      )
    } finally {
      db.close()
    }
    const store = new StudioStore({ file })
    const state = await store.snapshot()
    assert.equal(state.version, 4)
    assert.equal(state.suggestions[0].id, 'suggestion-1')
    assert.deepEqual(state.dashboardSuggestions, [])
    const verify = new DatabaseSync(file)
    try {
      assert.equal(Number(verify.prepare('PRAGMA user_version').get().user_version), STORAGE_SCHEMA_VERSION)
      assert.equal(verify.prepare('SELECT count(*) AS count FROM dashboard_suggestions').get().count, 0)
    } finally {
      verify.close()
    }
    await store.mutate((draft) => {
      draft.dashboardSuggestions.push({ id: 'dashboard-suggestion-1', name: '推荐', widgets: [] })
    })
    const reopened = await new StudioStore({ file }).snapshot()
    assert.equal(reopened.dashboardSuggestions[0].id, 'dashboard-suggestion-1')
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('an existing v1 SQLite layout is upgraded in place to add report suggestions', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'database-studio-store-layout-upgrade-'))
  try {
    const file = path.join(dir, 'store.sqlite')
    const db = new DatabaseSync(file)
    try {
      db.exec(`
        CREATE TABLE connections (id TEXT PRIMARY KEY, position INTEGER NOT NULL, data TEXT NOT NULL);
        CREATE TABLE reports (id TEXT PRIMARY KEY, position INTEGER NOT NULL, data TEXT NOT NULL);
        CREATE TABLE dashboards (id TEXT PRIMARY KEY, position INTEGER NOT NULL, data TEXT NOT NULL);
        CREATE TABLE thing_sources (id TEXT PRIMARY KEY, position INTEGER NOT NULL, data TEXT NOT NULL);
        CREATE TABLE dictionaries (id TEXT PRIMARY KEY, position INTEGER NOT NULL, data TEXT NOT NULL);
        PRAGMA user_version = 1;
      `)
      db.prepare('INSERT INTO reports (id, position, data) VALUES (?, ?, ?)').run(
        'report-1', 0, JSON.stringify({ id: 'report-1', name: '旧报表' }),
      )
    } finally {
      db.close()
    }
    const store = new StudioStore({ file })
    const state = await store.snapshot()
    assert.equal(state.version, 4)
    assert.deepEqual(state.reports, [{ id: 'report-1', name: '旧报表' }])
    assert.deepEqual(state.suggestions, [])
    assert.deepEqual(state.dashboardSuggestions, [])
    const verify = new DatabaseSync(file)
    try {
      assert.equal(Number(verify.prepare('PRAGMA user_version').get().user_version), STORAGE_SCHEMA_VERSION)
    } finally {
      verify.close()
    }
    await store.mutate((draft) => {
      draft.suggestions.push({ id: 'suggestion-1', connectionId: 'conn-1', name: '推荐' })
    })
    const reopened = await new StudioStore({ file }).snapshot()
    assert.equal(reopened.suggestions[0].id, 'suggestion-1')
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('targeted reads return an isolated projection rather than a full snapshot', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'database-studio-store-read-'))
  try {
    const file = path.join(dir, 'store.sqlite')
    const store = new StudioStore({ file })
    await store.mutate((draft) => {
      draft.reports.push({ id: 'report-1', name: 'original' })
      draft.dashboards.push({ id: 'dash-heavy', widgets: [{ id: 'w1' }] })
    })
    const projection = await store.read((state) => ({ reports: state.reports }))
    projection.reports[0].name = 'changed locally'
    projection.reports.push({ id: 'not-persisted' })
    const snapshot = await store.snapshot()
    assert.equal(snapshot.reports.length, 1)
    assert.equal(snapshot.reports[0].name, 'original')
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('a mutation upserts only changed entity rows instead of rewriting unrelated aggregates', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'database-studio-store-row-diff-'))
  try {
    const file = path.join(dir, 'store.sqlite')
    const store = new StudioStore({ file })
    await store.mutate((draft) => {
      draft.reports.push({ id: 'report-a', name: 'A' }, { id: 'report-b', name: 'B' })
      draft.dashboards.push({ id: 'dashboard-1', name: 'unchanged' })
    })
    const db = new DatabaseSync(file)
    try {
      db.exec(`
        CREATE TABLE write_log (entity TEXT NOT NULL, entity_id TEXT NOT NULL);
        CREATE TRIGGER log_report_update AFTER UPDATE ON reports
        BEGIN INSERT INTO write_log VALUES ('report', NEW.id); END;
        CREATE TRIGGER log_dashboard_update AFTER UPDATE ON dashboards
        BEGIN INSERT INTO write_log VALUES ('dashboard', NEW.id); END;
      `)
    } finally {
      db.close()
    }

    await store.mutate((draft) => {
      draft.reports.find((report) => report.id === 'report-a').name = 'A2'
    })
    const verify = new DatabaseSync(file)
    try {
      const log = verify.prepare('SELECT entity, entity_id FROM write_log ORDER BY rowid').all()
      assert.deepEqual(log.map((row) => ({ ...row })), [{ entity: 'report', entity_id: 'report-a' }])
      assert.equal(JSON.parse(verify.prepare('SELECT data FROM reports WHERE id = ?').get('report-b').data).name, 'B')
    } finally {
      verify.close()
    }
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('mutating a small entity shares the frozen dictionary without rewriting it', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'database-studio-store-shared-dictionary-'))
  try {
    const file = path.join(dir, 'store.sqlite')
    const store = new StudioStore({ file })
    await store.mutate((draft) => {
      draft.reports.push({ id: 'report-a', name: 'A' })
      draft.dictionaries.push({
        connectionId: 'conn-1',
        models: [{ code: 'M1', name: 'Model 1' }],
        properties: Array.from({ length: 1000 }, (_, index) => ({
          modelCode: 'M1', propertyCode: `P${index}`, name: `Prop ${index}`,
        })),
      })
    })
    const before = await store.view((state) => state.dictionaries[0])
    const db = new DatabaseSync(file)
    try {
      db.exec(`
        CREATE TABLE write_log (entity TEXT NOT NULL);
        CREATE TRIGGER log_dictionary_update AFTER UPDATE ON dictionaries
        BEGIN INSERT INTO write_log VALUES ('dictionary'); END;
      `)
    } finally {
      db.close()
    }

    await store.mutate((draft) => {
      draft.reports[0].name = 'A2'
    })
    const after = await store.view((state) => state.dictionaries[0])
    assert.equal(after, before, 'unchanged dictionary keeps its frozen reference')
    assert.throws(() => { after.models.push({ code: 'X', name: 'X' }) }, TypeError)
    const verify = new DatabaseSync(file)
    try {
      const log = verify.prepare('SELECT entity FROM write_log').all()
      assert.deepEqual(log, [])
    } finally {
      verify.close()
    }
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('a failed multi-row SQLite write rolls back all rows and leaves in-memory state unchanged', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'database-studio-store-rollback-'))
  try {
    const file = path.join(dir, 'store.sqlite')
    const store = new StudioStore({ file })
    await store.mutate((draft) => {
      draft.reports.push({ id: 'report-a', name: 'A' }, { id: 'report-b', name: 'B' })
    })
    const db = new DatabaseSync(file)
    try {
      db.exec(`
        CREATE TRIGGER reject_bad_report BEFORE UPDATE ON reports
        WHEN NEW.id = 'report-b'
        BEGIN SELECT RAISE(ABORT, 'forced report failure'); END;
      `)
    } finally {
      db.close()
    }

    await assert.rejects(
      () => store.mutate((draft) => {
        draft.reports.find((report) => report.id === 'report-a').name = 'A-new'
        draft.reports.find((report) => report.id === 'report-b').name = 'B-new'
        draft.reports.push({ id: 'report-c', name: 'C-new' })
      }),
      (error) => error.code === 'store-write-failed',
    )
    const memory = await store.snapshot()
    assert.deepEqual(memory.reports, [{ id: 'report-a', name: 'A' }, { id: 'report-b', name: 'B' }])
    const reopened = await new StudioStore({ file }).snapshot()
    assert.deepEqual(reopened.reports, memory.reports)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('unsupported legacy JSON state versions fail closed without creating a DB or touching the source', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'database-studio-store-version-'))
  try {
    const file = path.join(dir, 'store.sqlite')
    const legacyFile = path.join(dir, 'store.json')
    const original = JSON.stringify({
      version: 99, connections: [], reports: [], dashboards: [], thingSources: [], dictionaries: [],
    })
    await writeFile(legacyFile, original, 'utf8')
    const store = new StudioStore({ file, legacyFile })
    await assert.rejects(() => store.snapshot(), /格式无效/)
    assert.equal(await readFile(legacyFile, 'utf8'), original)
    await assert.rejects(() => readFile(file, 'utf8'), { code: 'ENOENT' })
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('a future SQLite storage layout is rejected without being overwritten', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'database-studio-store-sqlite-version-'))
  try {
    const file = path.join(dir, 'store.sqlite')
    const db = new DatabaseSync(file)
    try {
      db.exec('CREATE TABLE future_data (value TEXT); PRAGMA user_version = 99')
      db.prepare('INSERT INTO future_data (value) VALUES (?)').run('keep-me')
    } finally {
      db.close()
    }
    const store = new StudioStore({ file })
    await assert.rejects(() => store.snapshot(), /存储版本 99/)
    const verify = new DatabaseSync(file)
    try {
      assert.equal(verify.prepare('SELECT value FROM future_data').get().value, 'keep-me')
      assert.equal(Number(verify.prepare('PRAGMA user_version').get().user_version), 99)
    } finally {
      verify.close()
    }
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})
