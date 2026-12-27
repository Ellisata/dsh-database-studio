/**
 * Adapter for DSH host internals.
 *
 * Everything this plugin assumes about DSH beyond its public plugin entry
 * points lives here. Each contract below was observed on DSH ^0.3.0-rc.4 and
 * re-verified on DSH 0.4.0-rc.1 (the same host contracts plus Cordis 4.3), and
 * may change in a future release; if it does, adjust this file (or add a
 * compatibility branch keyed on the host version) instead of touching the
 * domain services, tools or RPC routes.
 *
 * Contracts wrapped here:
 * - Effect scope: `ctx.effect(callback, label)` owns registrations for the
 *   lifetime of the plugin instance.
 * - Services: `ctx.tools`, `ctx.connection` and `ctx.credentials` are read as
 *   direct context properties, with `ctx.get(name)` as a fallback.
 * - Agent tools: `ctx.tools.register(tool)` registers one tool.
 * - Skills (optional): the skills registry is read through `ctx.get('skills')`
 *   without being listed in `inject`, so a host without skill support still
 *   activates this plugin; `skills.register(skill)` registers one embedded
 *   runtime skill.
 * - Connection RPC: `ctx.connection.rpc.handle(channel, handler)` attaches the
 *   request handler used by the browser client.
 * - Credential store: `readRecord`, `modifyRecord`, `deleteRecord` and the
 *   optional `listRecords` used for reconciliation.
 *
 * Missing or reshaped internals degrade gracefully: the plugin still
 * activates and records what was unavailable through diagnostics.js instead of
 * throwing during apply.
 */

import { diagnosticsFor } from './diagnostics.js'

export const SERVICE_TOOLS = 'tools'
export const SERVICE_CONNECTION = 'connection'
export const SERVICE_CREDENTIALS = 'credentials'
export const SERVICE_SKILLS = 'skills'

export const TOOL_REGISTER_STAGE = 'tools.register'
export const SKILL_REGISTER_STAGE = 'skills.register'
export const RPC_HANDLE_STAGE = 'connection.rpc'
export const CREDENTIALS_SERVICE_STAGE = 'credentials.service'

/** Read a cordis service without letting a reload/throw break the caller. */
export function readService(ctx, name) {
  if (ctx === null || ctx === undefined) return undefined
  try {
    const value = ctx[name]
    if (value !== undefined && value !== null) return value
  } catch (error) {
    diagnosticsFor(ctx).record('read-service', error, `service=${name}`)
    return undefined
  }
  try {
    return typeof ctx.get === 'function' ? ctx.get(name) : undefined
  } catch (error) {
    diagnosticsFor(ctx).record('read-service', error, `service=${name}`)
    return undefined
  }
}

/** Run a registration inside the plugin effect scope when the host exposes one. */
function scopedEffect(ctx, label, run) {
  if (typeof ctx?.effect === 'function') return ctx.effect(run, label)
  return run()
}

/** Selector expected by the secret journal; missing services degrade to undefined. */
export function readCredentials(ctx) {
  const credentials = readService(ctx, SERVICE_CREDENTIALS)
  const usable = credentials !== undefined && credentials !== null
    && typeof credentials.readRecord === 'function'
    && typeof credentials.modifyRecord === 'function'
    && typeof credentials.deleteRecord === 'function'
  if (!usable) {
    diagnosticsFor(ctx).record(
      CREDENTIALS_SERVICE_STAGE,
      new Error('credentials service is not available'),
    )
    return undefined
  }
  return credentials
}

/** Register one agent tool. Returns false (and records diagnostics) on failure. */
export function registerAgentTool(ctx, tool) {
  const tools = readService(ctx, SERVICE_TOOLS)
  if (tools === undefined || typeof tools.register !== 'function') {
    diagnosticsFor(ctx).record(
      TOOL_REGISTER_STAGE,
      new Error('tools service is not available'),
      `tool=${tool.name}`,
    )
    return false
  }
  try {
    scopedEffect(ctx, `dsh-database-studio: tool ${tool.name}`, () => tools.register(tool))
    return true
  } catch (error) {
    diagnosticsFor(ctx).record(TOOL_REGISTER_STAGE, error, `tool=${tool.name}`)
    return false
  }
}

/**
 * Read a service that is intentionally not declared in `inject`: cordis only
 * exposes injected services as context properties, while `ctx.get(name)` reads
 * the store without the inject requirement. Plain fake contexts without `get`
 * expose services as direct properties instead.
 */
function readOptionalService(ctx, name) {
  if (ctx === null || ctx === undefined) return undefined
  if (typeof ctx.get === 'function') {
    try {
      return ctx.get(name)
    } catch (error) {
      diagnosticsFor(ctx).record('read-service', error, `service=${name}`)
      return undefined
    }
  }
  try {
    return ctx[name]
  } catch (error) {
    diagnosticsFor(ctx).record('read-service', error, `service=${name}`)
    return undefined
  }
}

/** Register one embedded runtime skill. Returns false (and records diagnostics) on failure. */
export function registerAgentSkill(ctx, skill) {
  const skills = readOptionalService(ctx, SERVICE_SKILLS)
  if (skills === undefined || skills === null || typeof skills.register !== 'function') {
    diagnosticsFor(ctx).record(
      SKILL_REGISTER_STAGE,
      new Error('skills service is not available'),
      `skill=${skill.name}`,
    )
    return false
  }
  try {
    scopedEffect(ctx, `dsh-database-studio: skill ${skill.name}`, () => skills.register(skill))
    return true
  } catch (error) {
    diagnosticsFor(ctx).record(SKILL_REGISTER_STAGE, error, `skill=${skill.name}`)
    return false
  }
}

/**
 * Attach the Connection RPC handler for one channel. The handler's lifetime
 * follows the plugin effect scope. Returns false (and records diagnostics)
 * when the host does not expose the connection RPC service.
 */
export function registerRpcChannel(ctx, channel, handler, label) {
  const connection = readService(ctx, SERVICE_CONNECTION)
  const rpc = connection?.rpc
  if (rpc === undefined || rpc === null || typeof rpc.handle !== 'function') {
    diagnosticsFor(ctx).record(
      RPC_HANDLE_STAGE,
      new Error('connection RPC service is not available'),
      `channel=${channel}`,
    )
    return false
  }
  try {
    scopedEffect(ctx, label, () => rpc.handle(channel, handler))
    return true
  } catch (error) {
    diagnosticsFor(ctx).record(RPC_HANDLE_STAGE, error, `channel=${channel}`)
    return false
  }
}
