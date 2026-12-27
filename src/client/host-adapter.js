/**
 * Adapter for DSH web client host internals.
 *
 * Everything this plugin assumes about the DSH client beyond its own code lives
 * here. Each contract below was observed on DSH ^0.3.0-rc.4 and re-verified on
 * DSH 0.4.0-rc.1 (where workspaces carry an environment with folders but the
 * wire `WorkspaceView.path` and the UI services keep their shape), and may
 * change in a future release; if it does, adjust this file instead of the
 * plugin logic.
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
 * - Conversation bridge (optional, read through `ctx.get` without `inject`):
 *   DSH desktop 0.3/0.4 exposes the Session Controller at `sessions`
 *   (`list.getSnapshot()` -> `{ ids, byId }`; `create({ workspaceId? | cwd? })`;
 *   `using(id, { source }, ref => ...)` retaining a Session reference whose
 *   `binding.session.prompt([{ type: 'text', text }], 'queue')` sends exactly
 *   like the composer; `scope(id)` only resolves already-retained Sessions).
 *   `uiWorkspace` provides `connectWorkspace(workspaceId)` (reuses the
 *   workspace's blank Session or creates one) and `openSession(id)` (selects
 *   the Session and shows its Conversation). `workspaces.list.getSnapshot()`
 *   lists Workspace rows; DSH 0.4 adds `workspaces.environments.getSnapshot()`
 *   whose resources list every folder of a workspace's default environment,
 *   which `pickWorkspaceId` also matches against a session's cwd. Older hosts
 *   expose `connection.api.sessions.create/prompt`,
 *   `workspaces.connectWorkspace`, `sessions.open`, and a lazy
 *   `sessions.scope(id).conversation.send(text)`.
 *   Each advisory request prefers a fresh conversation and sends through the
 *   Session face first, then the wire API, then the scoped conversation
 *   controller. A host lacking these services still keeps the page working and
 *   the advisor button reports the capability as unavailable.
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
// The wire API client (`connection.api.sessions.*`) captured from the same
// connection handle at bind time, so the advisor bridge keeps working even if
// re-reading the service from the plugin context later yields no `api`.
let connectionApi = null

/** Bind the host Connection RPC client from the plugin context. */
export function bindConnectionRpc(ctx) {
  const connection = readClientService(ctx, 'connection')
  const rpc = connection?.rpc
  if (rpc === undefined || rpc === null || typeof rpc.call !== 'function') return false
  connectionRpc = rpc
  connectionApi = connection?.api ?? null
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

// The conversation bridge keeps the plugin root context and resolves the
// optional `sessions` / `conversation` services on each call: they may mount
// after this plugin applies, and hosts may not provide them at all.
let conversationCtx = null

/** Bind the plugin root context used to resolve the optional conversation services. */
export function bindConversationBridge(ctx) {
  conversationCtx = ctx ?? null
}

function pickRecentSessionSummary(snapshot) {
  const ids = Array.isArray(snapshot?.ids) ? snapshot.ids : Object.keys(snapshot?.byId || {})
  let best
  let bestUpdated = -Infinity
  for (const id of ids) {
    if (typeof id !== 'string' || id === '') continue
    const summary = snapshot?.byId ? snapshot.byId[id] : undefined
    const updated = Number.isFinite(summary?.updatedAt) ? summary.updatedAt : 0
    if (best === undefined || updated > bestUpdated) {
      best = { id, summary }
      bestUpdated = updated
    }
  }
  return best
}

function pickRecentSessionId(snapshot) {
  return pickRecentSessionSummary(snapshot)?.id
}

/** Current session on older hosts; most recently updated listed session otherwise. */
function preferredSessionId(snapshot) {
  if (nonEmptyString(snapshot?.current)) return snapshot.current
  return pickRecentSessionId(snapshot)
}

function selectSession(sessions, id) {
  try {
    if (typeof sessions.open === 'function') sessions.open(id)
  } catch {
    // Selection is best-effort; the prompt still targets the resolved id.
  }
}

/** Reveal a conversation: `uiWorkspace.openSession` on DSH desktop, else `sessions.open`. */
function revealSession(uiWorkspace, sessions, id) {
  if (uiWorkspace !== undefined && uiWorkspace !== null && typeof uiWorkspace.openSession === 'function') {
    try {
      uiWorkspace.openSession(id)
      return
    } catch {
      // Fall through to the older sessions.open selection.
    }
  }
  selectSession(sessions, id)
}

/** Resolve the scope-addressed conversation controller from a scoped context. */
function conversationOf(scope) {
  if (scope === undefined || scope === null) return undefined
  let conversation
  try {
    conversation = scope.conversation
  } catch {
    conversation = undefined
  }
  if ((conversation === undefined || conversation === null) && typeof scope.get === 'function') {
    try { conversation = scope.get('conversation') } catch { conversation = undefined }
  }
  return conversation !== undefined && conversation !== null && typeof conversation.send === 'function'
    ? conversation : undefined
}

function nonEmptyString(value) {
  return typeof value === 'string' && value !== ''
}

function shortError(error) {
  const text = error && error.message ? String(error.message) : String(error)
  return text.slice(0, 120)
}

function browserTimeZone() {
  try {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone
    return nonEmptyString(zone) ? zone : undefined
  } catch {
    return undefined
  }
}

/**
 * Directories of one workspace's default environment on hosts that expose
 * environments (DSH 0.4+). `WorkspaceView.path` is only the main directory
 * there, while a session may run in any listed folder.
 */
function workspaceDirectories(item, environments) {
  if (!Array.isArray(environments) || !nonEmptyString(item?.defaultEnvironmentId)) return []
  const environment = environments.find((entry) => entry?.environmentId === item.defaultEnvironmentId)
  if (!Array.isArray(environment?.resources)) return []
  return environment.resources
    .filter((resource) => resource?.kind === 'dir' && nonEmptyString(resource.path))
    .map((resource) => resource.path)
}

/**
 * Pick the workspace a fresh advisory conversation should land in: the
 * preferred session's workspace (by membership, then by cwd matching the
 * workspace path or one of its environment folders), else the most recently
 * active workspace, else the first listed workspace.
 */
function pickWorkspaceId(workspaceSnapshot, snapshot, environments) {
  const items = Array.isArray(workspaceSnapshot?.items) ? workspaceSnapshot.items : []
  const preferred = preferredSessionId(snapshot)
  if (nonEmptyString(preferred)) {
    const bySession = items.find((item) => Array.isArray(item.sessionIds) && item.sessionIds.includes(preferred))
    if (nonEmptyString(bySession?.workspaceId)) return bySession.workspaceId
    const cwd = snapshot?.byId?.[preferred]?.cwd
    if (nonEmptyString(cwd)) {
      const byCwd = items.find((item) =>
        item.path === cwd || workspaceDirectories(item, environments).includes(cwd))
      if (nonEmptyString(byCwd?.workspaceId)) return byCwd.workspaceId
    }
  }
  const recentWorkspace = workspaceSnapshot?.recentWorkspaceId
  if (nonEmptyString(recentWorkspace)) return recentWorkspace
  const first = items[0]?.workspaceId
  return nonEmptyString(first) ? first : undefined
}

function currentSessionCwd(snapshot) {
  const preferred = preferredSessionId(snapshot)
  if (!nonEmptyString(preferred)) return undefined
  const cwd = snapshot?.byId?.[preferred]?.cwd
  return nonEmptyString(cwd) ? cwd : undefined
}

/**
 * Resolve the session to prompt. Each advisory request prefers a fresh
 * conversation: the target workspace's blank session is reused or a new one
 * is created through `uiWorkspace.connectWorkspace` (DSH desktop), then
 * `workspaces.connectWorkspace` / `sessions.create` / the wire
 * `api.sessions.create`. Only when no fresh session can be created does it
 * reuse the current or most recently updated listed session.
 */
async function resolveSessionId({
  sessions, workspaces, uiWorkspace, workspaceSnapshot, environments, api, snapshot, trace,
}) {
  const targetWorkspace = pickWorkspaceId(workspaceSnapshot, snapshot, environments)
  trace.push(`workspace=${targetWorkspace ?? 'none'}`)
  if (typeof uiWorkspace?.connectWorkspace === 'function' && targetWorkspace !== undefined) {
    try {
      const created = await uiWorkspace.connectWorkspace(targetWorkspace)
      if (nonEmptyString(created)) {
        trace.push('created=uiWorkspace.connectWorkspace')
        return created
      }
      trace.push('uiWorkspace.connectWorkspace=empty')
    } catch (error) {
      trace.push(`uiWorkspace.connectWorkspace=error:${shortError(error)}`)
    }
  }
  if (typeof workspaces?.connectWorkspace === 'function' && targetWorkspace !== undefined) {
    try {
      const created = await workspaces.connectWorkspace(targetWorkspace)
      if (nonEmptyString(created)) {
        trace.push('created=connectWorkspace')
        return created
      }
      trace.push('connectWorkspace=empty')
    } catch (error) {
      trace.push(`connectWorkspace=error:${shortError(error)}`)
    }
  }
  const cwd = currentSessionCwd(snapshot)
  const createPayload = targetWorkspace !== undefined ? { workspaceId: targetWorkspace } : (cwd !== undefined ? { cwd } : {})
  if (typeof sessions?.create === 'function') {
    try {
      const created = await sessions.create(createPayload)
      if (nonEmptyString(created)) {
        trace.push('created=sessions.create')
        return created
      }
      trace.push('sessions.create=empty')
    } catch (error) {
      trace.push(`sessions.create=error:${shortError(error)}`)
    }
  }
  if (typeof api?.sessions?.create === 'function') {
    try {
      const response = await api.sessions.create(createPayload)
      const result = response && typeof response === 'object' && 'result' in response ? response.result : response
      const created = result?.ok === true ? result.value?.sessionId : undefined
      if (nonEmptyString(created)) {
        trace.push('created=api.create')
        return created
      }
      const message = result?.error?.message || result?.error?.code || ''
      trace.push(`api.create=failed${message ? `:${shortError(message)}` : ''}`)
    } catch (error) {
      trace.push(`api.create=error:${shortError(error)}`)
    }
  }
  if (nonEmptyString(snapshot?.current)) {
    trace.push('reuse=current')
    return snapshot.current
  }
  const recent = pickRecentSessionId(snapshot)
  if (recent !== undefined) {
    trace.push('reuse=recent')
    return recent
  }
  return undefined
}

/** Queue one text prompt through the wire `session.prompt` RPC. */
async function promptViaApi(api, sessionId, text) {
  const timeZone = browserTimeZone()
  let response
  try {
    response = await api.sessions.prompt({
      sessionId,
      mode: 'queue',
      content: [{ type: 'text', text }],
      ...(timeZone === undefined ? {} : { clientTimeZone: timeZone }),
    })
  } catch (error) {
    return { ok: false, reason: 'failed', message: shortError(error) }
  }
  const result = response && typeof response === 'object' && 'result' in response ? response.result : response
  if (result?.ok === true) return { ok: true }
  const message = result?.error?.message || result?.error?.code || ''
  return { ok: false, reason: 'failed', message: typeof message === 'string' ? message : '' }
}

const ADVICE_REFERENCE_SOURCE = 'dsh-database-studio'

/**
 * Send through the DSH desktop Session Controller: retain the session for the
 * send, then prompt through its outward Session face (`session.prompt`, the
 * same path the composer uses). Falls back to the retained scope's
 * conversation controller when the face exposes no `prompt`.
 */
async function promptViaSessionFace(sessions, sessionId, text, trace) {
  if (typeof sessions?.using !== 'function') {
    trace.push('using=missing')
    return { ok: false, reason: 'unavailable' }
  }
  try {
    return await sessions.using(sessionId, { source: ADVICE_REFERENCE_SOURCE }, async (reference) => {
      const binding = reference?.binding
      const session = binding?.session
      if (session !== undefined && session !== null && typeof session.prompt === 'function') {
        trace.push('prompt=session.prompt')
        const result = await session.prompt([{ type: 'text', text }], 'queue')
        if (result?.ok === true) return { ok: true }
        const message = result?.error?.message || result?.error?.code || ''
        return { ok: false, reason: 'failed', message: typeof message === 'string' ? message : '' }
      }
      const conversation = conversationOf(binding?.ctx)
      if (conversation === undefined) {
        trace.push('controller=missing')
        return { ok: false, reason: 'unavailable' }
      }
      trace.push('prompt=conversation')
      try {
        await conversation.send(text)
        return { ok: true }
      } catch (error) {
        return { ok: false, reason: 'failed', message: shortError(error) }
      }
    })
  } catch (error) {
    trace.push(`using=error:${shortError(error)}`)
    return { ok: false, reason: 'failed', message: shortError(error) }
  }
}

/** Queue one text prompt through the scope-addressed conversation controller. */
async function promptViaConversation(sessions, sessionId, text, trace) {
  if (sessions === undefined || sessions === null) {
    trace.push('scope=no-sessions')
    return { ok: false, reason: 'unavailable' }
  }
  let scoped
  try {
    scoped = typeof sessions.scope === 'function' ? sessions.scope(sessionId) : undefined
  } catch (error) {
    trace.push(`scope=error:${shortError(error)}`)
    scoped = undefined
  }
  if (scoped === undefined || scoped === null) {
    if (!trace.some((entry) => entry.startsWith('scope='))) trace.push('scope=missing')
    return { ok: false, reason: 'no-session' }
  }
  trace.push('scope=yes')
  const conversation = conversationOf(scoped)
  if (conversation === undefined) {
    trace.push('controller=missing')
    return { ok: false, reason: 'unavailable' }
  }
  trace.push('controller=yes')
  try {
    await conversation.send(text)
    return { ok: true }
  } catch (error) {
    return { ok: false, reason: 'failed', message: shortError(error) }
  }
}

/**
 * Send one prompt text into a fresh conversation session (blank session
 * reuse or new session), falling back to the current/recent session when the
 * host cannot create one. Prefers the wire `connection.api.sessions.prompt`
 * route and falls back to the scoped conversation controller. Never throws;
 * resolves `{ ok: true }` or `{ ok: false, reason, message?, detail? }` where
 * reason is `'unavailable' | 'no-session' | 'failed'` so the page can
 * localize it; `detail` carries a compact creation trace for no-session.
 */
export async function sendPromptToCurrentSession(text, ctx = conversationCtx) {
  if (!nonEmptyString(text) || text.trim() === '') return { ok: false, reason: 'unavailable' }
  if (ctx === null || ctx === undefined) return { ok: false, reason: 'unavailable' }
  const connection = readClientService(ctx, 'connection')
  const api = connectionApi ?? connection?.api
  const sessions = readClientService(ctx, 'sessions')
  const workspaces = readClientService(ctx, 'workspaces')
  const uiWorkspace = readClientService(ctx, 'uiWorkspace')
  const hasUsing = typeof sessions?.using === 'function'
  const hasApiPrompt = typeof api?.sessions?.prompt === 'function'
  if ((sessions === undefined || sessions === null) && !hasApiPrompt) return { ok: false, reason: 'unavailable' }

  const trace = []
  trace.push(`using=${hasUsing ? 'yes' : 'no'}`)
  trace.push(`api=${hasApiPrompt ? 'yes' : api ? 'partial' : 'no'}`)
  trace.push(`connection=${connection ? 'yes' : 'no'}`)
  trace.push(`uiWorkspace=${uiWorkspace ? 'yes' : 'no'}`)
  let snapshot = {}
  if (sessions !== undefined && sessions !== null) {
    try {
      const value = sessions.list?.getSnapshot?.()
      if (value !== undefined && value !== null) snapshot = value
    } catch {
      snapshot = {}
    }
  }
  trace.push(`current=${nonEmptyString(snapshot.current) ? 'yes' : 'no'}`)
  trace.push(`listed=${Array.isArray(snapshot.ids) ? snapshot.ids.length : 0}`)
  let workspaceSnapshot
  try {
    workspaceSnapshot = workspaces?.list?.getSnapshot?.()
  } catch {
    workspaceSnapshot = undefined
  }
  let environments
  try {
    environments = workspaces?.environments?.getSnapshot?.()
  } catch {
    environments = undefined
  }
  trace.push(`workspaces=${Array.isArray(workspaceSnapshot?.items) ? workspaceSnapshot.items.length : 0}`)

  let sessionId
  try {
    sessionId = await resolveSessionId({ sessions, workspaces, uiWorkspace, workspaceSnapshot, environments, api, snapshot, trace })
  } catch (error) {
    trace.push(`resolve=error:${shortError(error)}`)
    sessionId = undefined
  }
  if (!nonEmptyString(sessionId)) return { ok: false, reason: 'no-session', detail: trace.join(', ') }

  const succeed = (result) => {
    revealSession(uiWorkspace, sessions, sessionId)
    return result
  }

  if (hasUsing) {
    const viaFace = await promptViaSessionFace(sessions, sessionId, text, trace)
    if (viaFace.ok) return succeed(viaFace)
    if (viaFace.reason === 'failed') return viaFace
  }
  if (hasApiPrompt) {
    const viaApi = await promptViaApi(api, sessionId, text)
    if (viaApi.ok) return succeed(viaApi)
    if (viaApi.reason === 'failed' && viaApi.message) return viaApi
    trace.push(`api.prompt=${viaApi.reason}`)
  }
  const viaConversation = await promptViaConversation(sessions, sessionId, text, trace)
  if (viaConversation.ok) return succeed(viaConversation)
  if (viaConversation.reason === 'failed') return viaConversation
  trace.push(`conversation=${viaConversation.reason}`)
  const reason = !hasUsing && viaConversation.reason === 'unavailable' ? 'unavailable' : 'no-session'
  return { ok: false, reason, detail: trace.join(', ') }
}

/**
 * Select one registered global main panel (`ctx.layout.selectPanel`) without
 * changing the current Session. Resolves the optional `layout` service lazily
 * from the bound plugin context and returns false when the host cannot select
 * the panel; never throws.
 */
export function selectMainPanel(panelId) {
  if (!nonEmptyString(panelId)) return false
  const layout = readClientService(conversationCtx, 'layout')
  if (layout === undefined || layout === null || typeof layout.selectPanel !== 'function') return false
  try {
    layout.selectPanel(panelId)
    return true
  } catch {
    return false
  }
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

/**
 * Trigger a browser download for static text (used to share a dashboard
 * template JSON). Returns false without a DOM or download support.
 */
export function downloadTextFile(filename, text, mime = 'application/json;charset=utf-8') {
  if (typeof document === 'undefined' || typeof document.createElement !== 'function') return false
  const BlobCtor = globalThis.Blob
  const UrlCtor = globalThis.URL
  if (!BlobCtor || !UrlCtor || typeof UrlCtor.createObjectURL !== 'function') return false
  let url
  try {
    url = UrlCtor.createObjectURL(new BlobCtor([text], { type: mime }))
    const link = document.createElement('a')
    link.href = url
    link.download = filename
    link.style.display = 'none'
    const parent = document.body || document.documentElement
    if (parent && typeof parent.appendChild === 'function') parent.appendChild(link)
    if (typeof link.click === 'function') link.click()
    if (parent && typeof parent.removeChild === 'function') parent.removeChild(link)
    return true
  } catch {
    return false
  } finally {
    if (url && typeof UrlCtor.revokeObjectURL === 'function') {
      setTimeout(() => UrlCtor.revokeObjectURL(url), 0)
    }
  }
}
