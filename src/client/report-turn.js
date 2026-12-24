/**
 * Conversation-side detection of report recommendations proposed by the
 * db_propose_report tool, and the turn-tail card that navigates to Studio →
 * Reports → AI suggestions when the turn closes. Shared mechanics live in
 * proposal-turn.js.
 */

import { PROPOSE_REPORT_TOOL_NAME } from '../../shared/tool-names.js'
import { NS, PANEL_ID } from './constants.js'
import { requestReportSuggestionsView } from './studio-navigation.js'
import {
  PROPOSAL_AUTO_OPEN_WINDOW_MS,
  createProposalDefinition,
  createProposalTurnTail,
  proposalCountForTurn,
} from './proposal-turn.js'

export {
  isFreshClosedProposalTurn,
  isProposalTurnHandled,
  markProposalTurnHandled,
  proposalTurnKey,
  resetProposalTurnHandling,
} from './proposal-turn.js'

// The assembler requires Location data to publish under the definition's own
// kind, so the key and the Definition kind are the same string.
export const REPORT_PROPOSAL_KIND = 'db-report-proposals'
export const REPORT_PROPOSAL_DATA_KEY = REPORT_PROPOSAL_KIND
export const REPORT_AUTO_OPEN_WINDOW_MS = PROPOSAL_AUTO_OPEN_WINDOW_MS

/** Turn-scoped count of successful db_propose_report results. */
export const reportProposalDefinition = createProposalDefinition({
  kind: REPORT_PROPOSAL_KIND,
  toolName: PROPOSE_REPORT_TOOL_NAME,
})

/** Read the published report-proposal count from one turn location. */
export function reportProposalCountForTurn(turn) {
  return proposalCountForTurn(turn, REPORT_PROPOSAL_DATA_KEY)
}

/** Turn-tail card for turns that proposed report recommendations. */
export const ReportTurnTail = createProposalTurnTail({
  kind: REPORT_PROPOSAL_DATA_KEY,
  scope: REPORT_PROPOSAL_KIND,
  copy: {
    title: 'reports.turnTail.title',
    hint: 'reports.turnTail.hint',
    action: 'reports.turnTail.action',
  },
  openView: requestReportSuggestionsView,
})

/** Child plugin registering the definition and turn-tail entry on full chat hosts. */
export function registerReportTurnPlugin() {
  return {
    name: `${PANEL_ID}:report-turn`,
    inject: ['slots', 'uiConversation'],
    apply(subCtx) {
      subCtx.uiConversation.events.register(reportProposalDefinition)
      subCtx.slots.inject('conversation.chat.turnTail', () => subCtx.slots.register({
        name: 'conversation.chat.turnTail',
        id: `${PANEL_ID}:report-proposals`,
        locale: NS,
      }, ReportTurnTail))
    },
  }
}
