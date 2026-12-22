/**
 * Adapter for DSH web client host internals.
 *
 * Everything this plugin assumes about the DSH client beyond its own code lives
 * here. Each contract below was observed on DSH ^0.3.0-rc.4 and may change in a
 * future release; if it does, adjust this file instead of the plugin logic.
 *
 * Contracts wrapped here:
 * - Module loading: `window.__ModuleLoader__.load({ id, factory(require) })`
 *   where `require('react')` provides React hooks for runtime.js.
 * - Services read from the plugin context: `slots`, `locale`, and `connection`
 *   (with `ctx.get(name)` as a fallback).
 * - Slots: `slots.inject(name, callback)` plus
 *   `slots.register(registration, component)` for `main` and
 *   `sidebar.panellist`.
 * - Locale: `locale.register(namespace, { zh, en })` and
 *   `locale.bind(namespace)(key)`.
 * - Connection RPC: `connection.rpc.call(channel, 'rpc', payload, signal)`
 *   carries every browser request to the host; the protocol envelope is
 *   defined in contracts.js.
 * - Browser integration used by the page: confirm dialogs, animation-frame
 *   scheduling, focus, page-unload subscription, and random id generation.
 */

import { RPC_CHANNEL, RPC_ENDPOINT } from '../../shared/rpc-actions.js'
import { NS } from './constants.js'

export const SLOT_MAIN = 'main'
export const SLOT_SIDEBAR_PANELLIST = 'sidebar.panellist'
export const CLIENT_SERVICE_NAMES = Object.freeze(['slots', 'locale', 'connection'])

/** Register this module with DSH's client module loader. */
export function defineClientModule({ id, initRuntime, createPlugin }) {
  const loader = globalThis.window?.__ModuleLoader__
  if (loader === undefined || typeof loader.load !== 'function') {
    throw new Error('DSH client module loader is not available')
  }
  loader.load({
    id,
    factory(require) {
      initRuntime(require('react'))
      return createPlugin()
    },
  })
}

/** Read a client service from the plugin context, tolerating older hosts. */
export function readClientService(ctx, name) {
  if (ctx === null || ctx === undefined) return undefined
  try {
    const value = ctx[name]
    if (value !== undefined && value !== null) return value
  } catch {
    // Fall through to ctx.get below.
  }
  try {
    return typeof ctx.get === 'function' ? ctx.get(name) : undefined
  } catch {
    return undefined
  }
}

export function registerLocale(locale, dictionaries) {
  return locale.register(NS, dictionaries)
}

export function canBindLocale(locale) {
  return typeof locale?.bind === 'function'
}

/** A translator bound to this plugin's locale namespace. */
export function localeTranslator(locale) {
  return key => locale.bind(NS)(key)
}

export function injectSlot(slots, name, callback) {
  return slots.inject(name, callback)
}

export function registerSlot(slots, registration, component) {
  return slots.register(registration, component)
}

// The host RPC client is attached once by the plugin's apply(ctx) and read by
// every later request from the page. The transport is the only mutable state.
let connectionRpc = null

/** Bind the host Connection RPC client from the plugin context. */
export function bindConnectionRpc(ctx) {
  const connection = readClientService(ctx, 'connection')
  const rpc = connection?.rpc
  if (rpc === undefined || rpc === null || typeof rpc.call !== 'function') return false
  connectionRpc = rpc
  return true
}

/** Whether the page can currently reach the host RPC service. */
export function hasConnectionRpc() {
  return connectionRpc !== null
}

/**
 * Send one request over the Connection RPC channel. Failures (including a
 * missing binding) reject so callers can surface them in their own UI.
 */
export function callConnectionRpc(payload, signal) {
  if (connectionRpc === null) {
    return Promise.reject(new Error('数据库工作台尚未连接到宿主服务，请稍后重试。'))
  }
  return connectionRpc.call(RPC_CHANNEL, RPC_ENDPOINT, payload, signal)
}

/** Confirm a destructive or unsaved action; defaults to confirming without a DOM. */
export function confirmDialog(message) {
  if (typeof window === 'undefined' || typeof window.confirm !== 'function') return true
  return window.confirm(message)
}

/** Schedule a callback for the next animation frame (or a timer without a DOM). */
export function requestFrame(callback) {
  if (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
    return window.requestAnimationFrame(callback)
  }
  return setTimeout(callback, 0)
}

/** Move keyboard focus to an element by id when the DOM is available. */
export function focusElement(id) {
  if (typeof document === 'undefined' || typeof document.getElementById !== 'function') return
  const element = document.getElementById(id)
  if (element && typeof element.focus === 'function') element.focus()
}

/** Short random token used for client-side widget ids. */
export function randomId(prefix = 'w') {
  const cryptoApi = typeof globalThis.crypto !== 'undefined'
    ? globalThis.crypto
    : (typeof window !== 'undefined' ? window.crypto : null)
  const random = cryptoApi && typeof cryptoApi.randomUUID === 'function'
    ? cryptoApi.randomUUID().slice(0, 8)
    : Math.random().toString(36).slice(2, 10)
  return `${prefix}-${random}`
}

/** Subscribe to page unload; returns a disposer (no-op without a DOM). */
export function onBeforeUnload(listener) {
  if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return () => {}
  const handler = (event) => listener(event)
  window.addEventListener('beforeunload', handler)
  return () => {
    if (typeof window.removeEventListener === 'function') {
      window.removeEventListener('beforeunload', handler)
    }
  }
}
