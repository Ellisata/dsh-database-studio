/**
 * Pure client helpers: locale lookup with fallback, interpolation, class-name
 * joining, and copy-name generation. No React, DOM, or host access here.
 */

import { zh, en } from './locales.js'

export function fill(text, vars) {
  if (!vars) return text
  return String(text).replace(/\{(\w+)\}/g, (match, key) => (vars[key] === undefined || vars[key] === null ? match : String(vars[key])))
}

export function T(t, key, vars) {
  let text
  try { text = t(key) } catch { text = undefined }
  if (text === undefined || text === null || text === '' || text === key) text = en[key] || zh[key] || key
  return fill(text, vars)
}

export function cx(...parts) {
  return parts.filter(Boolean).join(' ')
}

export function errorMessage(error) {
  return error && error.message ? error.message : String(error)
}

export function nextCopyName(name, names, t) {
  const base = String(name ?? '').trim().slice(0, 100)
  const used = new Set((Array.isArray(names) ? names : [])
    .map((item) => String(item ?? '').trim().toLowerCase()))
  let fallback = base
  for (let index = 1; index <= 9999; index += 1) {
    const suffix = T(t, index === 1 ? 'copy.suffix' : 'copy.suffixNumbered', { n: index })
    const candidate = `${base.slice(0, Math.max(0, 100 - suffix.length)).trimEnd()}${suffix}`
    fallback = candidate
    if (!used.has(candidate.toLowerCase())) return candidate
  }
  return fallback
}
