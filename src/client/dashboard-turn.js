/**
 * Conversation-side detection of dashboard recommendations proposed by the
 * db_propose_dashboard tool, and the turn-tail card that navigates to Studio →
 * Dashboards → AI dashboard suggestions when the turn closes.
 */

import { PROPOSE_DASHBOARD_TOOL_NAME } from '../../shared/tool-names.js'
import { NS, PANEL_ID } from './constants.js'
import { requestDashboardSuggestionsView } from './studio-navigation.js'
import {
  createProposalDefinition,
  createProposalTurnTail,
  proposalCountForTurn,
} from './proposal-turn.js'

// The Conversation assembler requires the Location data key to equal the
// Definition kind.
export const DASHBOARD_PROPOSAL_KIND = 'db-dashboard-proposals'
export const DASHBOARD_PROPOSAL_DATA_KEY = DASHBOARD_PROPOSAL_KIND

/** Turn-scoped count of successful db_propose_dashboard results. */
export const dashboardProposalDefinition = createProposalDefinition({
  kind: DASHBOARD_PROPOSAL_KIND,
  toolName: PROPOSE_DASHBOARD_TOOL_NAME,
})

/** Read the published dashboard-proposal count from one turn location. */
export function dashboardProposalCountForTurn(turn) {
  return proposalCountForTurn(turn, DASHBOARD_PROPOSAL_DATA_KEY)
}

/** Turn-tail card for turns that proposed dashboard recommendations. */
export const DashboardTurnTail = createProposalTurnTail({
  kind: DASHBOARD_PROPOSAL_DATA_KEY,
  scope: DASHBOARD_PROPOSAL_KIND,
  copy: {
    title: 'dash.turnTail.title',
    hint: 'dash.turnTail.hint',
    action: 'dash.turnTail.action',
  },
  openView: requestDashboardSuggestionsView,
})

/** Child plugin registering the definition and turn-tail entry on full chat hosts. */
export function registerDashboardTurnPlugin() {
  return {
    name: `${PANEL_ID}:dashboard-turn`,
    inject: ['slots', 'uiConversation'],
    apply(subCtx) {
      subCtx.uiConversation.events.register(dashboardProposalDefinition)
      subCtx.slots.inject('conversation.chat.turnTail', () => subCtx.slots.register({
        name: 'conversation.chat.turnTail',
        id: `${PANEL_ID}:dashboard-proposals`,
        locale: NS,
      }, DashboardTurnTail))
    },
  }
}
