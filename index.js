/**
 * Database Studio for DeepSeek Harness.
 *
 * Entry point and public API: wires one shared StudioService into the agent
 * tools (tools.js), the embedded report/dashboard advisor skills (skills/)
 * and the Connection RPC routes (routes.js) through the host adapter
 * (host-adapter.js).
 * Domain services and persistence live in lib/; rules shared with the browser
 * bundle live in shared/.
 */

import { StudioStore, storageOptions } from './lib/store.js'
import { StudioService } from './lib/studio.js'
import { diagnosticsFor } from './diagnostics.js'
import { readCredentials, registerAgentSkill, registerAgentTool } from './host-adapter.js'
import { registerRpcRoutes } from './routes.js'
import { createSkills } from './skills/index.js'
import { createTools } from './tools.js'

export { Config, StudioError, StudioStore, storageOptions } from './lib/store.js'
export { StudioService } from './lib/studio.js'
export { REPORT_MUTABLE_FIELDS } from './lib/report-model.js'
export { DASHBOARD_MUTABLE_FIELDS } from './lib/dashboard-model.js'
export { CHART_TYPES } from './shared/chart-types.js'
export { RPC_CHANNEL, RPC_ENDPOINT, RPC_ERROR_CODES, isRpcEnvelope, rpcError, rpcOk } from './contracts.js'
export { createTools } from './tools.js'
export { REPORT_ADVISOR_SKILL_NAME, DASHBOARD_ADVISOR_SKILL_NAME, createSkills } from './skills/index.js'
export { createRpcHandler, registerRpcRoutes } from './routes.js'

/** Stable plugin name. */
export const name = 'dsh-database-studio'

/**
 * The Host services this bundle needs before it can activate. The skills
 * registry is optional and read through `ctx.get('skills')` instead, so the
 * plugin still activates when the host lacks skill support.
 */
export const inject = ['tools', 'credentials', 'connection']

/**
 * Register the agent tools, the report-advisor skill and the Connection RPC
 * bridge over one shared service. Registrations follow the plugin effect scope
 * and degrade gracefully (recording diagnostics) when a host service is
 * reshaped.
 * @param ctx - Host plugin context.
 */
export function apply(ctx, config = {}) {
  const diagnostics = diagnosticsFor(ctx)
  const store = new StudioStore({ ...storageOptions(config), diagnostics })
  const service = new StudioService({
    store,
    credentials: readCredentials(ctx),
    diagnostics,
  })

  for (const tool of createTools(service)) registerAgentTool(ctx, tool)
  for (const skill of createSkills()) registerAgentSkill(ctx, skill)
  registerRpcRoutes(ctx, service, { diagnostics })
}
