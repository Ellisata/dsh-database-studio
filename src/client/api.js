/**
 * Browser-to-host RPC client. Wire names come from shared/rpc-actions.js and
 * the transport binding lives in host-adapter.js; this module only normalizes
 * envelopes and transport failures into Error instances.
 */

import { RPC_ACTIONS } from '../../shared/rpc-actions.js'
import { callConnectionRpc, hasConnectionRpc } from './host-adapter.js'
import { errorMessage } from './utils.js'

export async function callRpc(payload, options = {}) {
  if (!hasConnectionRpc()) {
    throw new Error('数据库工作台尚未连接到宿主服务，请稍后重试。')
  }
  const signal = options.signal
  let result
  try {
    result = await callConnectionRpc(payload, signal)
  } catch (error) {
    if ((error && error.name === 'AbortError') || (signal && signal.aborted)) throw error
    const detail = errorMessage(error)
    if (/\b(?:401|403)\b/.test(detail)) {
      throw new Error('当前页面的访问凭据已失效，请刷新或重新连接 DSH。')
    }
    throw new Error(`无法连接到数据库工作台宿主服务：${detail}`)
  }
  if (!result || result.ok !== true) {
    const failure = result && result.error ? result.error : {}
    const error = new Error(failure.message || '数据库工作台宿主服务请求失败。')
    error.code = failure.code || 'request-failed'
    throw error
  }
  return result.value
}

export async function fetchState(options) {
  return callRpc({ action: RPC_ACTIONS.STATE, payload: {} }, options)
}

export async function callApi(action, payload, options) {
  return callRpc({ action, payload: payload || {} }, options)
}
