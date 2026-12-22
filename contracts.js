/**
 * Pure host-interface contracts shared by the RPC bridge (routes.js), the
 * client transport (src/client/host-adapter.js) and tests.
 *
 * RPC envelopes are plain data, so both sides can agree on their shape without
 * either importing the other module. No host APIs, Node APIs, or side effects.
 */

export { RPC_CHANNEL, RPC_ENDPOINT } from './shared/rpc-actions.js'

export const RPC_ERROR_CODES = Object.freeze({
  NOT_FOUND: 'not-found',
  INVALID_INPUT: 'invalid-input',
  INTERNAL: 'internal-error',
})

/** Successful RPC envelope. Debug diagnostics are attached beside `value`. */
export function rpcOk(value) {
  return { ok: true, value }
}

/** Failed RPC envelope. `details` stays a plain object. */
export function rpcError(code, message, details = {}) {
  return { ok: false, error: { code, message, details } }
}

/** Whether a value has the shape produced by rpcOk/rpcError. */
export function isRpcEnvelope(value) {
  if (value === null || typeof value !== 'object') return false
  if (value.ok === true) return 'value' in value
  if (value.ok === false) {
    const error = value.error
    return error !== null && typeof error === 'object' && typeof error.code === 'string'
  }
  return false
}
