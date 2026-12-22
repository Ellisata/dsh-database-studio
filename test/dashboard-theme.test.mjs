import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import {
  DASHBOARD_COCKPIT_THEMES,
  DASHBOARD_DEFAULT_ACCENT,
  DASHBOARD_SERIES_PALETTES,
  DASHBOARD_THEME_PRESETS,
  normalizeDashboardAccent,
  StudioService,
} from '../lib/studio.js'
import { StudioStore } from '../lib/store.js'
import { readEntityRows } from './sqlite-inspect.mjs'

class MemoryCredentials {
  async readRecord() { return undefined }
  async modifyRecord() {}
  async deleteRecord() {}
  async listRecords() { return [] }
}

function makeService(dir) {
  return new StudioService({
    store: new StudioStore({ file: path.join(dir, 'store.sqlite') }),
    credentials: new MemoryCredentials(),
  })
}

test('custom dashboard theme persists a validated accent and series palette', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'database-studio-dashboard-theme-'))
  try {
    const service = makeService(dir)
    const saved = await service.saveDashboard({
      name: '自定义看板', theme: 'custom', themeAccent: '#0F766E', themePalette: 'cool',
      widgets: [],
    })
    assert.equal(saved.theme, 'custom')
    assert.equal(saved.themeAccent, '#0f766e')
    assert.equal(saved.themePalette, 'cool')

    const state = await service.state()
    assert.equal(state.themeOptions.defaultAccent, DASHBOARD_DEFAULT_ACCENT)
    assert.deepEqual(state.themeOptions.palettes.balanced, [...DASHBOARD_SERIES_PALETTES.balanced])
    assert.equal(state.dashboards[0].themeAccent, '#0f766e')
    assert.equal(state.dashboards[0].themePalette, 'cool')

    const stored = readEntityRows(path.join(dir, 'store.sqlite'), 'dashboards')
    assert.equal(stored[0].themeAccent, '#0f766e')
    assert.equal(stored[0].themePalette, 'cool')
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('invalid or low-contrast accents and unknown palettes fall back safely', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'database-studio-dashboard-theme-fallback-'))
  try {
    const service = makeService(dir)
    const fallback = await service.saveDashboard({
      name: '回退', theme: 'custom', themeAccent: '#ffff00', themePalette: 'neon', widgets: [],
    })
    assert.equal(fallback.themeAccent, DASHBOARD_DEFAULT_ACCENT)
    assert.equal(fallback.themePalette, 'balanced')

    const invalid = await service.saveDashboard({
      id: fallback.id, name: '回退', theme: 'custom', themeAccent: 'not-a-color', themePalette: 'warm',
      widgets: [],
    })
    assert.equal(invalid.themeAccent, DASHBOARD_DEFAULT_ACCENT)
    assert.equal(invalid.themePalette, 'warm')
    assert.equal(normalizeDashboardAccent('  #0F766E  '), '#0f766e')
    assert.equal(normalizeDashboardAccent('#abc'), DASHBOARD_DEFAULT_ACCENT)
    assert.equal(normalizeDashboardAccent(undefined), DASHBOARD_DEFAULT_ACCENT)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('predefined dashboard themes persist and unknown themes fall back to classic', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'database-studio-dashboard-presets-'))
  try {
    const service = makeService(dir)
    for (const [theme, preset] of Object.entries(DASHBOARD_THEME_PRESETS)) {
      const saved = await service.saveDashboard({ name: `预设 ${theme}`, theme, widgets: [] })
      assert.equal(saved.theme, theme)
      const state = await service.state()
      assert.equal(state.dashboards.find((dashboard) => dashboard.id === saved.id).theme, theme)
      assert.deepEqual(state.themeOptions.presets[theme], preset)
    }
    for (const theme of DASHBOARD_COCKPIT_THEMES) {
      const saved = await service.saveDashboard({ name: `驾驶舱 ${theme}`, theme, widgets: [] })
      assert.equal(saved.theme, theme)
      const state = await service.state()
      assert.equal(state.dashboards.find((dashboard) => dashboard.id === saved.id).theme, theme)
      assert.ok(state.themeOptions.cockpitThemes.includes(theme))
    }
    const unknown = await service.saveDashboard({ name: '未知风格', theme: 'neon', widgets: [] })
    assert.equal(unknown.theme, 'classic')
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('withdrawn cockpit variants reopen as the original midnight aurora', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'database-studio-dashboard-legacy-cockpit-'))
  try {
    const service = makeService(dir)
    for (const legacy of ['cockpit-jade', 'cockpit-ember', 'cockpit-violet']) {
      const saved = await service.saveDashboard({ name: `旧驾驶舱 ${legacy}`, theme: 'cockpit', widgets: [] })
      await service.store.mutate((draft) => {
        const dashboard = draft.dashboards.find((item) => item.id === saved.id)
        dashboard.theme = legacy
      })
      const state = await service.state()
      assert.equal(state.dashboards.find((item) => item.id === saved.id).theme, 'cockpit')
    }

    const resaved = await service.saveDashboard({ name: '旧主题保存', theme: 'cockpit-violet', widgets: [] })
    assert.equal(resaved.theme, 'cockpit')
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('all provided series palette colors clear the accent contrast gate', () => {
  for (const [id, colors] of Object.entries(DASHBOARD_SERIES_PALETTES)) {
    assert.equal(colors.length, 8)
    for (const color of colors) {
      assert.equal(normalizeDashboardAccent(color), color, `${id} color ${color} should pass contrast`)
    }
  }
  for (const [id, preset] of Object.entries(DASHBOARD_THEME_PRESETS)) {
    assert.ok(DASHBOARD_SERIES_PALETTES[preset.palette], `${id} should use a known palette`)
    assert.equal(normalizeDashboardAccent(preset.accent), preset.accent, `${id} accent should pass contrast`)
  }
})
