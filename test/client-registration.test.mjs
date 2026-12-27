import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import vm from 'node:vm'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const bundle = await fs.readFile(path.join(here, '..', 'client.js'), 'utf8')
const clientModules = [
  'runtime', 'constants', 'locales', 'utils', 'host-adapter', 'api', 'chart-model', 'ui', 'charts',
  'use-leave-guard', 'connection-logic', 'connections',
  'thing-model-logic', 'thing-models',
  'report-logic', 'report-glyph', 'reports', 'report-suggestions', 'studio-navigation', 'proposal-turn', 'report-turn', 'dashboard-turn',
  'dashboard-logic', 'dashboard-template-logic', 'dashboard-widget', 'dashboard', 'dashboard-suggestions', 'style', 'page', 'app', 'index',
]
// Static checks read the authored modules; runtime registration still exercises
// the generated artifact that DSH actually loads.
const source = (await Promise.all(clientModules.map((name) => (
  fs.readFile(path.join(here, '..', 'src', 'client', `${name}.js`), 'utf8')
)))).join('\n')

const noop = () => {}
const fakeReact = {
  createElement: noop,
  useState: (value) => [typeof value === 'function' ? value() : value, noop],
  useEffect: noop,
  useRef: (value) => ({ current: value }),
  useMemo: (fn) => fn(),
  useCallback: (fn) => fn,
}

let loaded
let registeredLocale = null
const sandbox = {
  window: { __ModuleLoader__: { load(def) { loaded = def } }, confirm: () => true, crypto: { randomUUID: () => '00000000-0000-0000-0000-000000000000' } },
  document: { getElementById: () => null },
  console,
  fetch: async () => { throw new Error('not called in this test') },
  setTimeout,
  clearTimeout,
  Intl,
  Date,
  Math,
  JSON,
  Map,
  Set,
  Promise,
  Number,
  String,
  Array,
  Object,
  Error,
  RegExp,
  isFinite,
}
vm.runInNewContext(bundle, sandbox, { filename: 'client.js' })

test('client module loads and registers its main panel and sidebar entry', () => {
  assert.ok(loaded)
  assert.equal(loaded.id, 'dsh-database-studio')
  const plugin = loaded.factory((name) => {
    if (name === 'react') return fakeReact
    throw new Error(`unexpected require: ${name}`)
  })
  assert.deepEqual([...plugin.inject], ['slots', 'locale', 'connection'])

  const dictionaries = {}
  const registrations = []
  const ctx = {
    effect(fn) { const dispose = fn(); return dispose || noop },
    locale: {
      register(ns, dicts) { dictionaries[ns] = dicts; return noop },
      bind() { return (key) => key },
    },
    slots: {
      inject(owner, callback) { return callback() },
      register(options, component) { registrations.push({ owner: options.name, options, component }); return noop },
    },
    connection: { rpc: { call: async () => ({ ok: true, value: {} }) } },
  }
  plugin.apply(ctx)
  registeredLocale = dictionaries['dsh-database-studio']
  assert.ok(dictionaries['dsh-database-studio'])
  assert.ok(dictionaries['dsh-database-studio'].zh.title)
  assert.ok(dictionaries['dsh-database-studio'].en.title)
  const main = registrations.find((entry) => entry.owner === 'main')
  assert.ok(main)
  assert.equal(main.options.key, 'dsh-database-studio')
  assert.equal(main.options.locale, 'dsh-database-studio')
  assert.equal(typeof main.component, 'function')
  // A hook dependency array is evaluated during render: referencing a
  // `const` declared later in the component throws before any UI is drawn.
  assert.doesNotThrow(() => main.component({ t: (key) => key }))
  const sidebar = registrations.find((entry) => entry.owner === 'sidebar.panellist')
  assert.ok(sidebar)
  assert.equal(sidebar.options.id, 'dsh-database-studio')
  assert.equal(sidebar.options.label(), 'panel')
  assert.equal(registrations.some((entry) => entry.owner === 'tool.call.toolview'), false)

  const keys = new Set()
  for (const match of source.matchAll(/T\(t,\s*['"]([^'"]+)['"]/g)) keys.add(match[1])
  for (const match of source.matchAll(/\bt\(['"]([^'"]+)['"]\)/g)) keys.add(match[1])
  for (const chart of [
    'line', 'area', 'bar', 'combo', 'stackedBar', 'stackedArea',
    'dualCombo', 'scatter', 'heatmap', 'histogram', 'stat', 'gauge', 'tank', 'sparkline',
    'pie', 'donut', 'alarmList', 'stateTimeline', 'table',
  ])
    keys.add(`chart.${chart}`)
  for (const kind of ['tdengine', 'influxdb3']) keys.add(`conn.kind.${kind}`)
  for (const palette of ['balanced', 'cool', 'warm', 'contrast']) keys.add(`dash.themePalette.${palette}`)
  for (const key of ['conn.field.urlPlaceholderTd', 'conn.field.urlPlaceholderInflux', 'conn.field.databasePlaceholderTd', 'conn.field.databasePlaceholderInflux'])
    keys.add(key)
  const missingZh = [...keys].filter((key) => !(key in dictionaries['dsh-database-studio'].zh))
  const missingEn = [...keys].filter((key) => !(key in dictionaries['dsh-database-studio'].en))
  assert.deepEqual(missingZh, [])
  assert.deepEqual(missingEn, [])
  assert.match(source, /connectionRpc\.call\(RPC_CHANNEL, RPC_ENDPOINT, payload, signal\)/)
  assert.match(source, /callApi\(RPC_ACTIONS\.REPORTS_RUN, \{ id: report\.id, timeRange: activeTimeRange \}, \{ signal: controller\.signal \}\)/)
  assert.match(source, /callApi\(RPC_ACTIONS\.SUGGESTIONS_ACCEPT, \{ id: suggestion\.id \}\)/)
  assert.match(source, /callApi\(RPC_ACTIONS\.SUGGESTIONS_DISMISS, \{ id: suggestion\.id \}\)/)
  assert.match(source, /callApi\(RPC_ACTIONS\.SUGGESTIONS_CLEAR, \{\}\)/)
  assert.match(source, /callApi\(RPC_ACTIONS\.DASHBOARD_SUGGESTIONS_ACCEPT, \{ id: suggestion\.id \}\)/)
  assert.match(source, /callApi\(RPC_ACTIONS\.DASHBOARD_SUGGESTIONS_DISMISS, \{ id: suggestion\.id \}\)/)
  assert.match(source, /callApi\(RPC_ACTIONS\.DASHBOARD_SUGGESTIONS_CLEAR, \{\}\)/)
})

test('dashboard export/import exposes sanitized template sharing controls', () => {
  for (const pattern of [
    /callApi\(RPC_ACTIONS\.DASHBOARDS_EXPORT, \{ id: current\.id \}\)/,
    /callApi\(RPC_ACTIONS\.DASHBOARDS_IMPORT, \{/,
    /readDashboardTemplate\(templateText\)/,
    /suggestConnectionMapping\(result\.template\.connections, connections\)/,
    /downloadTextFile\(filename, JSON\.stringify\(template, null, 2\)\)/,
    /className: 'tsTemplateBar'/,
    /id: 'ts-template-json'/,
    /id: 'ts-template-file'/,
  ]) assert.match(source, pattern)
  for (const key of [
    'dash.template.export', 'dash.template.import', 'dash.template.importTitle',
    'dash.template.previewTitle', 'dash.template.importAction', 'dash.template.importDone',
    'dash.template.errors.templateJson', 'dash.template.errors.templateShape',
    'dash.template.errors.templateFormat', 'dash.template.errors.templateVersion',
    'dash.template.errors.templateTooLarge', 'dash.template.errors.templateConnectionMissing',
    'dash.template.errors.templateReportMissing',
  ]) {
    assert.ok(key in registeredLocale.zh, `zh missing ${key}`)
    assert.ok(key in registeredLocale.en, `en missing ${key}`)
  }
})

test('custom dashboard theme controls expose accent, contrast feedback, palette preview and dashboard scope', () => {
  assert.match(source, /id: 'ts-dash-accent-picker'/)
  assert.match(source, /id: 'ts-dash-accent'/)
  assert.match(source, /id: 'ts-dash-accent-feedback'/)
  assert.match(source, /id: 'ts-dash-palette'/)
  assert.match(source, /tsDashPalettePreview/)
  assert.match(source, /tsDashPalettePreviewWrap/)
  assert.match(registeredLocale.zh['dash.themePalettePreview'], /只读预览/)
  assert.match(registeredLocale.zh['dash.themePalettePreview'], /每个数据系列/)
  assert.match(registeredLocale.zh['dash.themePalettePreview'], /每张图都从第 1 格开始/)
  assert.match(registeredLocale.zh['dash.themePalettePreview'], /不能单独点选/)
  assert.match(registeredLocale.zh['dash.themePaletteExample'], /电流.*第 1 格.*电压.*第 2 格/)
  assert.match(registeredLocale.en['dash.themePalettePreview'], /Each chart restarts at swatch 1/)
  assert.match(registeredLocale.en['dash.themePaletteExample'], /swatch 1 for Current and swatch 2 for Voltage/)
  assert.match(source, /'aria-label': T\(t, 'dash\.themePalettePreviewAria'/)
  assert.equal(source.includes("tsDashPalettePreview', 'aria-hidden': true"), false)
  assert.match(source, /tintedTheme && 'tsThemeCustom'/)
  assert.match(source, /themeOptions\.presets/)
  assert.match(source, /themePresetIds\.map/)
  for (const id of ['sea', 'forest', 'amber', 'violet']) {
    assert.ok(registeredLocale.zh[`dash.themePreset.${id}`], `zh missing preset ${id}`)
    assert.ok(registeredLocale.en[`dash.themePreset.${id}`], `en missing preset ${id}`)
  }
  for (const key of [
    'dash.themeCockpitGroup',
    'dash.themeCockpitFrost', 'dash.themeCockpitDeep', 'dash.themeCockpitMist', 'dash.themeCockpitGalaxy',
  ]) {
    assert.ok(registeredLocale.zh[key], `zh missing cockpit theme key ${key}`)
    assert.ok(registeredLocale.en[key], `en missing cockpit theme key ${key}`)
  }
  assert.match(source, /themeOptions\.cockpitThemes/)
  assert.match(source, /cockpitThemeIds\.includes\(activeTheme\)/)
  assert.match(source, /'data-cockpit-theme': cockpitTheme \? activeTheme : undefined/)
  for (const id of ['cockpit-frost', 'cockpit-deep', 'cockpit-mist', 'cockpit-galaxy']) {
    assert.equal(source.includes(`data-cockpit-theme="${id}"`), true)
  }
  for (const id of ['cockpit-jade', 'cockpit-ember', 'cockpit-violet']) {
    assert.equal(source.includes(id), false, `withdrawn cockpit theme ${id} should not be offered`)
  }
  assert.match(source, /setPageCockpit\(cockpitTheme \? activeTheme : false\)/)
  assert.match(source, /themeAccent: draft\.themeAccent \|\| themeAccentFallback/)
})

test('thing-model settings expose source configuration, mapping/script conversion and dictionary sync', () => {
  for (const pattern of [
    /id: 'ts-tm-base-url'/,
    /id: 'ts-tm-auth-type'/,
    /id: 'ts-tm-api-key'/,
    /id: 'ts-tm-items-path'/,
    /id: 'ts-tm-has-more-path'/,
    /id: 'ts-tm-script'/,
    /key: 'accessMode', labelKey: 'tm\.field\.map\.accessMode'/,
    /callApi\(RPC_ACTIONS\.THING_SOURCES_TEST, payload\)/,
    /callApi\(RPC_ACTIONS\.THING_SOURCES_SAVE, payload\)/,
    /callApi\(RPC_ACTIONS\.THING_SOURCES_SYNC, \{/,
    /callApi\(RPC_ACTIONS\.DICTIONARIES_SAVE, \{/,
    /callApi\(RPC_ACTIONS\.DICTIONARIES_MANUAL_SAVE, \{/,
    /callApi\(RPC_ACTIONS\.DICTIONARIES_MANUAL_DELETE, \{/,
    /callApi\(RPC_ACTIONS\.DICTIONARIES_DELETE, \{ connectionId: connection\.id \}\)/,
    /activeTab === 'thingModels'/,
    /setExpandedDicts/,
    /id: `ts-tm-dict-model-\$\{connection\.id\}`/,
    /id: `ts-tm-dict-property-\$\{connection\.id\}`/,
    /id: `ts-tm-manual-model-code-\$\{connection\.id\}`/,
    /id: `ts-tm-manual-prop-code-\$\{connection\.id\}`/,
    /rawRows/,
    /applyDictionaryLabels\(result\)/,
  ]) assert.match(source, pattern)
  for (const key of [
    'tm.field.auth.none', 'tm.field.auth.bearer', 'tm.field.auth.apiKeyHeader', 'tm.field.auth.apiKeyQuery',
    'tm.field.pagination.none', 'tm.field.pagination.page', 'tm.field.pagination.cursor',
    'tm.field.transform.mapping', 'tm.field.transform.jsonata',
    'tm.field.map.modelCode', 'tm.field.map.modelName', 'tm.field.map.properties',
    'tm.field.map.propertyCode', 'tm.field.map.propertyName', 'tm.field.map.unit',
    'tm.field.map.dataType', 'tm.field.map.accessMode', 'tm.field.map.description',
    'tm.previewAccessMode', 'tm.dict.accessMode', 'tm.dict.syncConfirm', 'tm.dict.syncConfirmNew',
    'tm.dict.modelColumns', 'tm.dict.propertyColumns', 'tm.dict.columnsHelp',
    'tm.dict.saveColumns', 'tm.dict.savingColumns', 'tm.dict.columnsSaved',
    'tm.dict.manualTitle', 'tm.dict.addManualModel', 'tm.dict.addManualProperty',
    'tm.dict.manualModelCode', 'tm.dict.manualModelName', 'tm.dict.manualPropertyCode',
    'tm.dict.manualPropertyName', 'tm.dict.manualSaved', 'tm.dict.manualDeleted',
    'tm.dict.originManual', 'tm.dict.originOverride', 'tm.dict.manualOnly',
  ]) {
    assert.ok(key in registeredLocale.zh, `zh missing ${key}`)
    assert.ok(key in registeredLocale.en, `en missing ${key}`)
  }
  assert.equal(source.includes('fillDocumentDefaults'), false)
  assert.equal(source.includes('tm.documentDefaults'), false)
  assert.equal(source.includes('tm.documentHint'), false)
  assert.match(source, /authHeaderName: 'X-API-Key'/)
  assert.match(source, /paginationMode: 'none', itemsPath: 'data\.items'/)
  for (const key of [
    'tm.field.paginationIntro', 'tm.field.paginationPageExample', 'tm.field.paginationCursorExample',
    'tm.field.pageParamHelp', 'tm.field.pageStartHelp', 'tm.field.pageSizeHelp',
    'tm.field.cursorParamHelp', 'tm.field.cursorPathHelp',
  ]) assert.ok(key in registeredLocale.zh && key in registeredLocale.en, `pagination help missing ${key}`)
  assert.match(registeredLocale.zh['tm.field.maxPagesHelp'], /不会发给接口/)
  assert.match(registeredLocale.zh['tm.field.pageSizeHelp'], /每页条数参数名/)
  assert.match(registeredLocale.zh['tm.field.cursorParamHelp'], /不是游标值/)
  assert.match(registeredLocale.zh['tm.field.pageStartHelp'], /不表示总页数/)
  assert.match(source, /tsPaginationGuide/)
  assert.match(source, /draft\.paginationMode === 'cursor'/)
})

test('connection and thing-model cards duplicate into editable new drafts', () => {
  for (const pattern of [
    /const \[copyingFrom, setCopyingFrom\]/,
    /payload\.copySecretFrom = copyingFrom\.id/,
    /onClick: \(\) => openCopy\(connection\)/,
    /'aria-label': T\(t, 'conn\.copy'\), title: T\(t, 'conn\.copy'\)/,
    /hasSecret: Boolean\(connection\.hasSecret\)/,
    /copyingFrom\.hasSecret \? 'conn\.copyHint' : 'conn\.copyHintPlain'/,
    /apiKey: '',\s+hasApiKey: false,\s+clearApiKey: false/,
    /payload\.copyApiKeyFrom = copyFromId/,
    /onClick: \(\) => openCopy\(source\)/,
    /'aria-label': T\(t, 'tm\.copy'\)/,
    /copyingFrom\.hasApiKey && draft\.authType !== 'none' \? 'tm\.copyHintSecret' : 'tm\.copyHint'/,
    /\.tsCopyNote > span \{ min-width: 0; overflow-wrap: anywhere; \}/,
  ]) assert.match(source, pattern)
  for (const key of [
    'conn.copy', 'conn.copyTitle', 'conn.copyHint', 'conn.copyHintPlain',
    'tm.copy', 'tm.copyTitle', 'tm.copyHint', 'tm.copyHintSecret',
    'copy.suffix', 'copy.suffixNumbered',
  ]) {
    assert.ok(key in registeredLocale.zh, `zh missing ${key}`)
    assert.ok(key in registeredLocale.en, `en missing ${key}`)
  }
})

test('cockpit theme overrides plugin tokens without redefining host theme aliases', () => {
  const aliasNames = [...new Set(source.match(/--dsw-alias-[a-z0-9-]+/g) || [])]
  assert.ok(aliasNames.length >= 13)
  for (const alias of aliasNames) {
    const occurrences = (source.match(new RegExp(`${alias}(?![a-z0-9-])`, 'g')) || []).length
    assert.equal(occurrences, 1, `${alias} must only appear once in the classic mapping`)
    assert.ok(source.includes(`--ts-ui-${alias.slice('--dsw-alias-'.length)}: var(${alias});`))
  }
  const start = source.indexOf('.tsPageCockpit {')
  const end = source.indexOf('}', start)
  assert.ok(start >= 0 && end > start)
  const cockpitBlock = source.slice(start, end)
  assert.equal(cockpitBlock.includes('--dsw-alias-'), false)
  assert.match(cockpitBlock, /--ts-ui-bg-base:\s*#070e1a;/)
  assert.match(cockpitBlock, /--ts-ui-label-primary:\s*#e2eff9;/)
  assert.equal(source.includes('.tsPage:has('), false)
})
