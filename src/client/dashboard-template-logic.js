import { CHART_TYPES } from '../../shared/chart-types.js'
import { T } from './utils.js'

const TEMPLATE_ERROR_KEYS = Object.freeze({
  'template-json': 'dash.template.errors.templateJson',
  'template-shape': 'dash.template.errors.templateShape',
  'template-format': 'dash.template.errors.templateFormat',
  'template-version': 'dash.template.errors.templateVersion',
  'template-too-large': 'dash.template.errors.templateTooLarge',
  'template-connection-missing': 'dash.template.errors.templateConnectionMissing',
  'template-report-missing': 'dash.template.errors.templateReportMissing',
})

const THEME_KEYS = Object.freeze({
  classic: 'dash.themeClassic',
  custom: 'dash.themeCustom',
  cockpit: 'dash.themeCockpit',
  'cockpit-frost': 'dash.themeCockpitFrost',
  'cockpit-deep': 'dash.themeCockpitDeep',
  'cockpit-mist': 'dash.themeCockpitMist',
  'cockpit-galaxy': 'dash.themeCockpitGalaxy',
  sea: 'dash.themePreset.sea',
  forest: 'dash.themePreset.forest',
  amber: 'dash.themePreset.amber',
  violet: 'dash.themePreset.violet',
})

const ILLEGAL_FILENAME_CHARS = new Set([
  '/', ':', '*', '?', '"', '<', '>', '|', String.fromCharCode(92),
])

/** Download name for a static dashboard template file. */
export function templateFileName(name) {
  const raw = typeof name === 'string' ? name.trim() : ''
  let safe = ''
  for (const char of raw) {
    const code = char.charCodeAt(0)
    safe += code < 32 || code === 127 || ILLEGAL_FILENAME_CHARS.has(char) ? '-' : char
  }
  safe = safe.replace(/-+/g, '-').replace(/^[\s.-]+|[\s.-]+$/g, '').slice(0, 80)
  return `${safe || 'dashboard'}.dashboard-template.json`
}

/** Localized chart label that still shows unknown template values readably. */
export function templateChartLabel(t, chartType) {
  return CHART_TYPES.includes(chartType) ? T(t, `chart.${chartType}`) : String(chartType || '')
}

/** Localized dashboard theme label for a template preview. */
export function templateThemeLabel(t, theme) {
  const key = THEME_KEYS[theme]
  return key ? T(t, key) : String(theme || '')
}

/** Localized message for a template structure parse failure. */
export function templateErrorMessage(t, code) {
  return T(t, TEMPLATE_ERROR_KEYS[code] || 'dash.template.errors.templateShape')
}

/** Whether every connection placeholder has a selected local connection. */
export function templateMappingReady(template, mapping) {
  if (!template || !Array.isArray(template.connections)) return false
  const values = mapping && typeof mapping === 'object' ? mapping : {}
  return template.connections.every((placeholder) => (
    typeof placeholder?.id === 'string'
    && typeof values[placeholder.id] === 'string'
    && values[placeholder.id] !== ''
  ))
}
