import { NS, PANEL_ID } from './constants.js'
import { zh, en } from './locales.js'
import {
  bindConnectionRpc,
  bindConversationBridge,
  canBindLocale,
  CLIENT_SERVICE_NAMES,
  injectSlot,
  localeTranslator,
  readClientService,
  registerLocale,
  registerSlot,
  SLOT_MAIN,
  SLOT_SIDEBAR_PANELLIST,
} from './host-adapter.js'
import { StudioIcon, StudioPage } from './page.js'
import { registerReportTurnPlugin } from './report-turn.js'
import { registerDashboardTurnPlugin } from './dashboard-turn.js'

export const plugin = {
  inject: [...CLIENT_SERVICE_NAMES],
  apply(ctx) {
    bindConnectionRpc(ctx)
    bindConversationBridge(ctx)
    const slots = readClientService(ctx, 'slots')
    const locale = readClientService(ctx, 'locale')
    if (slots === undefined || locale === undefined) return
    ctx.effect(() => registerLocale(locale, { zh, en }), 'dsh-database-studio: locale dictionaries')
    injectSlot(slots, SLOT_MAIN, () => registerSlot(slots, {
      name: SLOT_MAIN,
      key: PANEL_ID,
      locale: NS,
    }, StudioPage))
    if (canBindLocale(locale)) {
      const t = localeTranslator(locale)
      injectSlot(slots, SLOT_SIDEBAR_PANELLIST, () => registerSlot(slots, {
        name: SLOT_SIDEBAR_PANELLIST,
        id: PANEL_ID,
        order: 25,
        locale: NS,
        label: () => t('panel'),
      }, StudioIcon))
    }
    // The proposal turn-tail cards live in the host chat surface; register
    // them as child plugins so hosts without uiConversation still activate the
    // page (and test contexts without ctx.plugin keep working). A failure
    // here must not stop the Studio page and sidebar from registering.
    if (typeof ctx.plugin === 'function') {
      for (const turnPlugin of [registerReportTurnPlugin(), registerDashboardTurnPlugin()]) {
        try {
          ctx.plugin(turnPlugin)
        } catch {
          // Chat integration is optional; the workspace page stays usable.
        }
      }
    }
  },
}
