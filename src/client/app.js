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
    if (!canBindLocale(locale)) return
    const t = localeTranslator(locale)
    injectSlot(slots, SLOT_SIDEBAR_PANELLIST, () => registerSlot(slots, {
      name: SLOT_SIDEBAR_PANELLIST,
      id: PANEL_ID,
      order: 25,
      locale: NS,
      label: () => t('panel'),
    }, StudioIcon))
  },
}
