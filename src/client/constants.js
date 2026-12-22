import { DASHBOARD_SERIES_PALETTES } from '../../shared/dashboard-policy.js'

export { RPC_CHANNEL, RPC_ENDPOINT } from '../../shared/rpc-actions.js'
export const NS = 'dsh-database-studio'
export const ENTRY_ID = 'dsh-database-studio'
export const PANEL_ID = 'dsh-database-studio'

export const DASH_ROW_HEIGHT = 54
export const DASH_GAP = 12
export const MAX_SERIES = 8
export const SERIES_COLORS = [
  'var(--ts-series-1, var(--ts-ui-brand-primary))',
  'var(--ts-series-2, var(--ts-ui-state-success-primary))',
  'var(--ts-series-3, var(--ts-ui-state-warn-primary))',
  'var(--ts-series-4, var(--ts-ui-state-error-primary))',
  'var(--ts-series-5, var(--ts-ui-state-idle-primary))',
  'var(--ts-series-6, color-mix(in srgb, var(--ts-ui-brand-primary) 58%, var(--ts-ui-state-success-primary)))',
  'var(--ts-series-7, color-mix(in srgb, var(--ts-ui-brand-primary) 58%, var(--ts-ui-state-warn-primary)))',
  'var(--ts-series-8, color-mix(in srgb, var(--ts-ui-state-success-primary) 58%, var(--ts-ui-state-idle-primary)))',
]
export const DASHBOARD_PALETTE_IDS = Object.keys(DASHBOARD_SERIES_PALETTES)
export const DASHBOARD_COCKPIT_LABEL_KEYS = {
  cockpit: 'dash.themeCockpit',
  'cockpit-frost': 'dash.themeCockpitFrost',
  'cockpit-deep': 'dash.themeCockpitDeep',
  'cockpit-mist': 'dash.themeCockpitMist',
  'cockpit-galaxy': 'dash.themeCockpitGalaxy',
}
