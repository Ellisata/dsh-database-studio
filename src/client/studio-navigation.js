/**
 * Cross-surface navigation intents for the Database Studio main panel.
 *
 * The conversation turn-tail card asks the host to select the Studio panel and
 * leaves a short-lived intent so the page opens the Reports tab and focuses the
 * AI suggestions area. Intents are consumed once: a mounted page acknowledges
 * them through its subscription, while a page mounting after `selectPanel`
 * takes the pending intent during its initial load. A stale intent expires so
 * it cannot hijack a later manual open.
 */

import { PANEL_ID } from './constants.js'
import { selectMainPanel } from './host-adapter.js'

/** How long a pending intent stays valid before a manual open may ignore it. */
export const STUDIO_INTENT_TTL_MS = 10000
export const STUDIO_INTENT_TAB_REPORTS = 'reports'
export const STUDIO_INTENT_TAB_DASHBOARDS = 'dashboards'
export const REPORT_SUGGESTIONS_FOCUS = 'reportSuggestions'
export const DASHBOARD_SUGGESTIONS_FOCUS = 'dashboardSuggestions'

let pendingIntent = null
const listeners = new Set()

/**
 * Ask the host to show the Studio panel on one tab and focus a section.
 * Stores the intent before selecting the panel so a page mounting
 * synchronously from `selectPanel` can take it. Returns whether the host
 * selected the panel; no listener is notified on failure.
 */
function requestStudioView(tab, focus, now) {
  const intent = Object.freeze({ tab, focus, at: now })
  pendingIntent = intent
  if (!selectMainPanel(PANEL_ID)) {
    if (pendingIntent === intent) pendingIntent = null
    return false
  }
  for (const listener of [...listeners]) {
    try {
      listener(intent)
    } catch {
      // One listener failing must not prevent the others or the navigation.
    }
  }
  return true
}

/** Show Studio → Reports and focus the AI suggestions section. */
export function requestReportSuggestionsView(now = Date.now()) {
  return requestStudioView(STUDIO_INTENT_TAB_REPORTS, REPORT_SUGGESTIONS_FOCUS, now)
}

/** Show Studio → Dashboards and focus the AI dashboard suggestions section. */
export function requestDashboardSuggestionsView(now = Date.now()) {
  return requestStudioView(STUDIO_INTENT_TAB_DASHBOARDS, DASHBOARD_SUGGESTIONS_FOCUS, now)
}

/** Take the pending intent exactly once; expired intents are discarded. */
export function takePendingStudioIntent(now = Date.now()) {
  const intent = pendingIntent
  pendingIntent = null
  if (!intent || !Number.isFinite(intent.at) || now - intent.at > STUDIO_INTENT_TTL_MS) return null
  return intent
}

/** Acknowledge an intent handled by a live page so a later mount does not replay it. */
export function consumeStudioIntent(intent) {
  if (pendingIntent === intent) pendingIntent = null
}

/** Subscribe to live navigation intents; returns the unsubscribe function. */
export function subscribeStudioIntents(listener) {
  if (typeof listener !== 'function') return () => {}
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

/** Clear pending state and subscribers (test isolation). */
export function resetStudioNavigation() {
  pendingIntent = null
  listeners.clear()
}
