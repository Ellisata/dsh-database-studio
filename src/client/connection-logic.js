/**
 * Pure connection-form rules: draft construction, address warnings, validation
 * messages, and the RPC payload builder. Kept free of React so the rules are
 * testable in Node and shared by the view without state coupling.
 */

import { T } from './utils.js'

export function isInsecureSqlAddress(raw) {
  let text = String(raw || '').trim()
  if (text === '') return false
  if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(text)) text = `http://${text}`
  let url
  try { url = new URL(text) } catch { return false }
  if (url.protocol !== 'http:') return false
  const host = url.hostname.toLowerCase().replace(/^\[|\]$/g, '')
  return !(host === 'localhost' || host === '::1' || host.startsWith('127.'))
}

export function newConnectionDraft(kind = 'tdengine') {
  return {
    name: '', kind, url: '', database: '', superTable: '',
    username: '', password: '', token: '', clearSecret: false,
  }
}

export function connectionDraftFrom(connection) {
  return {
    name: connection.name,
    kind: connection.kind,
    url: connection.url,
    database: connection.database,
    superTable: connection.superTable || '',
    username: connection.username || '',
    password: '',
    token: '',
    clearSecret: false,
  }
}

/** Reset engine-specific fields when the database kind changes on a new draft. */
export function connectionKindDraft(previous, kind) {
  return {
    ...previous,
    kind,
    username: kind === 'tdengine' ? (previous.username || '') : '',
    superTable: kind === 'tdengine' ? previous.superTable : '',
    password: '',
    token: '',
    clearSecret: false,
  }
}

/** First validation message for the form, or '' when the draft may be saved. */
export function connectionValidationError(draft, t) {
  if (!draft.name.trim()) return T(t, 'conn.validation.name')
  if (!draft.url.trim()) return T(t, 'conn.validation.url')
  if (!draft.database.trim()) return T(t, 'conn.validation.database')
  if (draft.kind === 'tdengine' && !draft.superTable.trim()) return T(t, 'conn.validation.superTable')
  if (draft.kind === 'tdengine' && !draft.username.trim()) return T(t, 'conn.validation.username')
  return ''
}

/** Build the save/test payload; copies keep referencing their secret host-side. */
export function connectionPayload(draft, editingId, copyingFrom) {
  const payload = { ...draft }
  if (editingId) payload.id = editingId
  else {
    delete payload.id
    if (copyingFrom) payload.copySecretFrom = copyingFrom.id
  }
  return payload
}
