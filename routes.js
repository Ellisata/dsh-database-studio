/**
 * Host RPC routes serving the browser client over DSH's Connection RPC
 * channel. Request envelopes and error shapes are defined in contracts.js;
 * host-specific channel registration lives in host-adapter.js.
 */

import { RPC_CHANNEL, RPC_ENDPOINT, RPC_ERROR_CODES, rpcError, rpcOk } from './contracts.js'
import { diagnosticsFor, isDebugEnabled } from './diagnostics.js'
import { registerRpcChannel } from './host-adapter.js'
import { StudioError } from './lib/store.js'

const RPC_CHANNEL_LABEL = 'dsh-database-studio: rpc channel'

/** Attach the diagnostics snapshot to envelopes only in debug mode. */
function withDiagnostics(store, envelope) {
  return isDebugEnabled() ? { ...envelope, diagnostics: store.snapshot() } : envelope
}

/**
 * Build the Connection RPC handler for one StudioService. Every request is a
 * JSON object `{ action, payload }`; StudioError becomes its stable code and
 * message, while unexpected failures are recorded and reported generically.
 */
export function createRpcHandler(service, options = {}) {
  const diagnostics = options.diagnostics ?? diagnosticsFor(service)
  return async (endpoint, payload, signal) => {
    if (endpoint !== RPC_ENDPOINT) {
      return withDiagnostics(diagnostics, rpcError(RPC_ERROR_CODES.NOT_FOUND, 'Not found', {}))
    }
    if (payload === null || typeof payload !== 'object' || Array.isArray(payload)) {
      return withDiagnostics(diagnostics, rpcError(RPC_ERROR_CODES.INVALID_INPUT, '请求体必须是 JSON 对象。', {}))
    }
    try {
      const value = await service.rpc(payload.action, payload.payload ?? {}, { signal })
      return withDiagnostics(diagnostics, rpcOk(value))
    } catch (error) {
      if (error instanceof StudioError) {
        return withDiagnostics(diagnostics, rpcError(error.code, error.message, { status: error.status || 400 }))
      }
      diagnostics.record('rpc-handler', error, `action=${typeof payload.action === 'string' ? payload.action : ''}`)
      const message = error && error.message ? error.message : String(error)
      return withDiagnostics(diagnostics, rpcError(
        RPC_ERROR_CODES.INTERNAL,
        `数据库工作台服务内部错误：${message}`,
        {},
      ))
    }
  }
}

/** Register the RPC handler on the plugin's shared Connection channel. */
export function registerRpcRoutes(ctx, service, options = {}) {
  const handler = createRpcHandler(service, { diagnostics: options.diagnostics ?? diagnosticsFor(ctx) })
  return registerRpcChannel(ctx, RPC_CHANNEL, handler, RPC_CHANNEL_LABEL)
}
