/**
 * Shared conversation-side detection for AI proposal tools.
 *
 * A turn-scoped Conversation Definition counts successful proposal results
 * (report or dashboard, by tool name) and publishes the count as turn location
 * data. A turn-tail card renders the count with a manual "view" action; when a
 * turn that produced proposals has just closed and the user is looking at it,
 * the card asks the host to switch to the matching Studio page and focus that
 * section. Historical turns only show the card, so opening old sessions never
 * moves the user away.
 */

import { h, useState, useEffect, useRef } from './runtime.js'
import { T } from './utils.js'
import { requestFrame } from './host-adapter.js'

export const PROPOSAL_AUTO_OPEN_WINDOW_MS = 20000

const HANDLED_TURN_LIMIT = 200
const handledTurns = new Map()

function isAppendToolResult(event) {
  return Boolean(event) && event.type === 'tool/result' && event.surfaceOp === 'append'
}

function resultCallId(event) {
  const message = event && event.data && event.data.message
  if (!message) return ''
  const source = message.source
  if (source && source.callId !== undefined && source.callId !== null) return String(source.callId)
  if (message.toolCallId !== undefined && message.toolCallId !== null) return String(message.toolCallId)
  return ''
}

function normalizeProposalCount(value) {
  const count = value && typeof value === 'object' ? value.count : 0
  return Number.isFinite(count) && count > 0 ? Math.floor(count) : 0
}

/**
 * Build a turn-scoped count of successful `toolName` results for one proposal
 * kind. State-only: no view target; `buildLocationData` publishes `{ count }`
 * on the turn while it is non-zero. The data key must equal the Definition
 * kind (the Conversation assembler rejects any other key).
 */
export function createProposalDefinition({ kind, toolName }) {
  return {
    kind,
    match: (event) => {
      if (!event || typeof event !== 'object') return null
      if (event.type === 'turn/start') return { id: String(event.data.turn), role: 'start' }
      if (event.type === 'tool/call') return { id: String(event.data.turn), role: 'update' }
      if (isAppendToolResult(event)) return { id: String(event.data.turn), role: 'update' }
      return null
    },
    start: (_context, match) => ({
      turn: match.event.data.turn,
      calls: new Map(),
      count: 0,
    }),
    update: (context, match) => {
      const event = match.event
      const state = context.state ?? { turn: event?.data?.turn ?? 0, calls: new Map(), count: 0 }
      if (!event) return state
      if (event.type === 'tool/call') {
        const calls = new Map(state.calls)
        calls.set(String(event.data.callId), String(event.data.name || ''))
        return { ...state, calls }
      }
      if (!isAppendToolResult(event)) return state
      const message = event.data.message
      if (!message || message.isError === true || event.data.error !== undefined) return state
      if (state.calls.get(resultCallId(event)) !== toolName) return state
      return { ...state, count: state.count + 1 }
    },
    buildLocationData: (context, scope, previous) => {
      const state = context.state
      if (scope !== 'turn' || !state || state.count === 0) return null
      if (previous
        && previous.kind === 'turn'
        && previous.turn === state.turn
        && previous.key === kind
        && previous.value
        && previous.value.count === state.count) return previous
      return {
        kind: 'turn',
        turn: state.turn,
        key: kind,
        value: { count: state.count },
      }
    },
  }
}

/** Read a published proposal count from one turn location. */
export function proposalCountForTurn(turn, key) {
  const data = turn && turn.data && typeof turn.data.get === 'function'
    ? turn.data.get(key)
    : undefined
  return normalizeProposalCount(data)
}

/**
 * Whether a closed turn with recommendations just ended (wall-clock freshness
 * prevents history replay from auto-opening the page).
 */
export function isFreshClosedProposalTurn(
  turn,
  count,
  now = Date.now(),
  windowMs = PROPOSAL_AUTO_OPEN_WINDOW_MS,
) {
  if (!(count > 0)) return false
  if (!turn || turn.status !== 'closed') return false
  const endTime = turn.end && turn.end.time
  if (!Number.isFinite(endTime)) return false
  const age = now - endTime
  return age >= -5000 && age <= windowMs
}

/** Stable per-turn identity for auto-open deduplication across session ids. */
export function proposalTurnKey(turn, scope = '') {
  if (!turn) return ''
  const end = turn.end
  let base = ''
  if (end && (end.seq !== undefined || end.time !== undefined)) {
    base = `end:${String(end.seq ?? '')}:${String(end.time ?? '')}`
  } else {
    const start = turn.start
    if (start && (start.seq !== undefined || start.time !== undefined)) {
      base = `start:${String(start.seq ?? '')}:${String(start.time ?? '')}`
    }
  }
  if (!base) return ''
  return scope ? `${scope}|${base}` : base
}

function scopeHandledTurns(scope, create) {
  let set = handledTurns.get(scope)
  if (set === undefined && create) {
    set = new Set()
    handledTurns.set(scope, set)
  }
  return set
}

export function isProposalTurnHandled(turn, scope = '') {
  const key = proposalTurnKey(turn, scope)
  const set = scopeHandledTurns(scope, false)
  return key !== '' && set !== undefined && set.has(key)
}

/** Mark a turn handled; returns false when it already was or has no identity. */
export function markProposalTurnHandled(turn, scope = '') {
  const key = proposalTurnKey(turn, scope)
  if (!key) return false
  const set = scopeHandledTurns(scope, true)
  if (set.has(key)) return false
  set.add(key)
  if (set.size > HANDLED_TURN_LIMIT) {
    const oldest = set.values().next().value
    set.delete(oldest)
  }
  return true
}

export function resetProposalTurnHandling(scope) {
  if (scope === undefined) handledTurns.clear()
  else handledTurns.delete(scope)
}

function readTurnProposalData(source, turn, key) {
  if (source && typeof source.getSnapshot === 'function') return source.getSnapshot()
  return turn && turn.data && typeof turn.data.get === 'function'
    ? turn.data.get(key)
    : undefined
}

function useTurnProposalCount(turn, key) {
  const source = turn && turn.data && typeof turn.data.source === 'function'
    ? turn.data.source(key)
    : null
  const [value, setValue] = useState(() => readTurnProposalData(source, turn, key))
  useEffect(() => {
    if (!source || typeof source.subscribe !== 'function') return undefined
    setValue(source.getSnapshot())
    return source.subscribe(() => setValue(source.getSnapshot()))
  }, [source])
  return normalizeProposalCount(value)
}

/** Whether the page can safely take focus away from the conversation right now. */
function canAutoOpenProposalSection(element) {
  if (typeof document === 'undefined' || typeof window === 'undefined') return false
  if (document.visibilityState === 'hidden') return false
  if (typeof document.hasFocus === 'function' && !document.hasFocus()) return false
  const active = document.activeElement
  if (active) {
    const tag = typeof active.tagName === 'string' ? active.tagName.toUpperCase() : ''
    if (active.isContentEditable || tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return false
  }
  const viewHeight = window.innerHeight || 0
  const viewWidth = window.innerWidth || 0
  if (element && typeof element.getBoundingClientRect === 'function' && viewHeight > 0 && viewWidth > 0) {
    const rect = element.getBoundingClientRect()
    if (rect.width === 0 && rect.height === 0) return false
    if (rect.bottom <= 0 || rect.top >= viewHeight || rect.right <= 0 || rect.left >= viewWidth) return false
  }
  return true
}

const TAIL_STYLE = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  flexWrap: 'wrap',
  gap: '8px',
  margin: '6px 0',
  padding: '8px 12px',
  border: '1px solid rgba(127, 127, 127, 0.28)',
  borderRadius: '10px',
  background: 'rgba(127, 127, 127, 0.08)',
  fontSize: '13px',
  lineHeight: 1.5,
}
const TAIL_TEXT_STYLE = { display: 'flex', flexDirection: 'column', gap: '2px', minWidth: 0 }
const TAIL_TITLE_STYLE = { fontWeight: 600 }
const TAIL_HINT_STYLE = { opacity: 0.72, fontSize: '12px' }
const TAIL_BUTTON_STYLE = {
  flex: 'none',
  padding: '3px 10px',
  border: '1px solid rgba(127, 127, 127, 0.35)',
  borderRadius: '6px',
  background: 'transparent',
  color: 'inherit',
  fontSize: '12px',
  lineHeight: 1.5,
  cursor: 'pointer',
}

/**
 * Build the turn-tail card component for one proposal kind. `copy` supplies the
 * locale keys for title, hint, and action; `openView` requests the matching
 * Studio page/tab/focus.
 */
export function createProposalTurnTail({ kind, scope, copy, openView }) {
  return function ProposalTurnTail({ turn, t }) {
    const count = useTurnProposalCount(turn, kind)
    const rootRef = useRef(null)
    const autoAttemptedRef = useRef(false)
    const turnStatus = turn && turn.status
    const turnEndSeq = turn && turn.end ? turn.end.seq : undefined
    const turnEndTime = turn && turn.end ? turn.end.time : undefined

    useEffect(() => {
      if (count <= 0 || autoAttemptedRef.current) return undefined
      if (isProposalTurnHandled(turn, scope)) {
        autoAttemptedRef.current = true
        return undefined
      }
      if (!isFreshClosedProposalTurn(turn, count, Date.now())) return undefined
      let cancelled = false
      requestFrame(() => {
        if (cancelled || autoAttemptedRef.current) return
        autoAttemptedRef.current = true
        if (!canAutoOpenProposalSection(rootRef.current)) return
        if (!markProposalTurnHandled(turn, scope)) return
        openView()
      })
      return () => { cancelled = true }
    }, [count, turnStatus, turnEndSeq, turnEndTime])

    if (count <= 0) return null
    return h('div', { className: 'tsProposalTurnTail', ref: rootRef, style: TAIL_STYLE },
      h('div', { className: 'tsProposalTurnTailText', style: TAIL_TEXT_STYLE },
        h('span', { className: 'tsProposalTurnTailTitle', style: TAIL_TITLE_STYLE },
          T(t, copy.title, { count })),
        h('span', { className: 'tsProposalTurnTailHint', style: TAIL_HINT_STYLE },
          T(t, copy.hint, { count }))),
      h('button', {
        type: 'button',
        className: 'tsProposalTurnTailAction',
        style: TAIL_BUTTON_STYLE,
        onClick: () => {
          markProposalTurnHandled(turn, scope)
          openView()
        },
      }, T(t, copy.action)))
  }
}
