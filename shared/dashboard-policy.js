/** Dashboard presentation policy shared by host validation and client previews. */
export const DASHBOARD_THEME_PRESETS = Object.freeze({
  sea: Object.freeze({ accent: '#0e7490', palette: 'cool' }),
  forest: Object.freeze({ accent: '#0f766e', palette: 'balanced' }),
  amber: Object.freeze({ accent: '#b45309', palette: 'warm' }),
  violet: Object.freeze({ accent: '#7c3aed', palette: 'contrast' }),
})
export const DASHBOARD_COCKPIT_THEMES = Object.freeze([
  'cockpit', 'cockpit-frost', 'cockpit-deep', 'cockpit-mist', 'cockpit-galaxy',
])
// Withdrawn palette ids stay readable; they reopen as the original cockpit theme.
export const DASHBOARD_RETIRED_COCKPIT_THEMES = Object.freeze([
  'cockpit-jade', 'cockpit-ember', 'cockpit-violet',
])
const dashboardThemes = new Set([
  'classic', 'custom', ...Object.keys(DASHBOARD_THEME_PRESETS), ...DASHBOARD_COCKPIT_THEMES,
])
export const DASHBOARD_DEFAULT_ACCENT = '#2563eb'
// Zero explicitly means "off" and is also the default for legacy dashboards.
export const DASHBOARD_REFRESH_INTERVAL_OPTIONS = Object.freeze([0, 5, 10, 30, 60, 300, 900, 1800, 3600])
export const DASHBOARD_SERIES_PALETTES = Object.freeze({
  balanced: Object.freeze(['#2563eb', '#c2410c', '#0f766e', '#7c3aed', '#4d7c0f', '#be123c', '#0e7490', '#a21caf']),
  cool: Object.freeze(['#1d4ed8', '#0e7490', '#0f766e', '#4338ca', '#7e22ce', '#0369a1', '#155e75', '#3730a3']),
  warm: Object.freeze(['#b91c1c', '#c2410c', '#92400e', '#be123c', '#a16207', '#9a3412', '#9f1239', '#7c2d12']),
  contrast: Object.freeze(['#004488', '#b45309', '#007f5f', '#7e1e9c', '#8a4b00', '#005f8a', '#b00040', '#222222']),
})
export const DASHBOARD_CUSTOM_SURFACE = '#f4f7fb'
export const DASHBOARD_MIN_ACCENT_CONTRAST = 4.5

export function normalizeDashboardTheme(value) {
  if (dashboardThemes.has(value)) return value
  if (DASHBOARD_RETIRED_COCKPIT_THEMES.includes(value)) return 'cockpit'
  return 'classic'
}

export function normalizeHexColorInput(value) {
  if (typeof value !== 'string') return ''
  let text = value.trim().toLowerCase()
  if (/^#[0-9a-f]{3}$/.test(text)) {
    text = `#${text[1]}${text[1]}${text[2]}${text[2]}${text[3]}${text[3]}`
  }
  return /^#[0-9a-f]{6}$/.test(text) ? text : ''
}

export function relativeLuminance(hex) {
  const channels = [1, 3, 5].map((offset) => parseInt(hex.slice(offset, offset + 2), 16) / 255).map((channel) => (
    channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
  ))
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2]
}

export function contrastRatio(left, right) {
  const a = relativeLuminance(left)
  const b = relativeLuminance(right)
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
}

export function dashboardAccentInfo(raw, fallback = DASHBOARD_DEFAULT_ACCENT) {
  const input = typeof raw === 'string' ? raw.trim() : ''
  const hex = normalizeHexColorInput(input)
  if (!hex) {
    return { raw: input, hex: '', formatOk: false, accepted: false, color: fallback, contrast: null }
  }
  const contrast = Math.min(
    contrastRatio(hex, '#ffffff'),
    contrastRatio(hex, DASHBOARD_CUSTOM_SURFACE),
  )
  const accepted = contrast >= DASHBOARD_MIN_ACCENT_CONTRAST
  return { raw: input, hex, formatOk: true, accepted, color: accepted ? hex : fallback, contrast }
}

export function normalizeDashboardAccent(value, fallback = DASHBOARD_DEFAULT_ACCENT) {
  return dashboardAccentInfo(value, fallback).color
}

export function normalizeDashboardPalette(value) {
  return Object.prototype.hasOwnProperty.call(DASHBOARD_SERIES_PALETTES, value) ? value : 'balanced'
}

/** Accept only the interval choices offered by the dashboard editor. */
export function normalizeDashboardRefreshInterval(value, fallback = 0) {
  if (value === undefined || value === null || value === '') return fallback
  const seconds = Number(value)
  return DASHBOARD_REFRESH_INTERVAL_OPTIONS.includes(seconds) ? seconds : fallback
}
