import test from 'node:test'
import assert from 'node:assert/strict'
import {
  REPORT_AUTO_OPEN_WINDOW_MS,
  REPORT_PROPOSAL_DATA_KEY,
  ReportTurnTail,
  isFreshClosedProposalTurn,
  isProposalTurnHandled,
  markProposalTurnHandled,
  proposalTurnKey,
  reportProposalCountForTurn,
  reportProposalDefinition,
  registerReportTurnPlugin,
  resetProposalTurnHandling,
} from '../src/client/report-turn.js'
import {
  DASHBOARD_SUGGESTIONS_FOCUS,
  REPORT_SUGGESTIONS_FOCUS,
  STUDIO_INTENT_TAB_DASHBOARDS,
  STUDIO_INTENT_TAB_REPORTS,
  STUDIO_INTENT_TTL_MS,
  consumeStudioIntent,
  requestDashboardSuggestionsView,
  requestReportSuggestionsView,
  resetStudioNavigation,
  subscribeStudioIntents,
  takePendingStudioIntent,
} from '../src/client/studio-navigation.js'
import {
  DASHBOARD_PROPOSAL_DATA_KEY,
  DASHBOARD_PROPOSAL_KIND,
  DashboardTurnTail,
  dashboardProposalCountForTurn,
  dashboardProposalDefinition,
  registerDashboardTurnPlugin,
} from '../src/client/dashboard-turn.js'
import { bindConversationBridge, selectMainPanel } from '../src/client/host-adapter.js'
import { PANEL_ID } from '../src/client/constants.js'
import { en, zh } from '../src/client/locales.js'
import { PROPOSE_DASHBOARD_TOOL_NAME, PROPOSE_REPORT_TOOL_NAME } from '../shared/tool-names.js'

let seq = 0
function ev(type, data, extra = {}) {
  seq += 1
  return { type, seq, time: 1000 + seq, data, ...extra }
}
function turnStart(turn = 1) {
  return ev('turn/start', { turn })
}
function toolCall(callId, name, turn = 1) {
  return ev('tool/call', { callId, name, arguments: '{}', turn })
}
function toolResult(callId, turn = 1, { isError = false, surfaceOp = 'append' } = {}) {
  return ev('tool/result', { turn, message: { source: { callId }, isError, content: [] } }, { surfaceOp })
}

test('reportProposalDefinition counts only successful db_propose_report results per turn', () => {
  const def = reportProposalDefinition
  assert.equal(def.kind, 'db-report-proposals')
  // The assembler rejects Location data published under any key but the kind.
  assert.equal(REPORT_PROPOSAL_DATA_KEY, def.kind)
  assert.equal(def.target, undefined)

  const startEvent = turnStart(1)
  assert.deepEqual(def.match(startEvent), { id: '1', role: 'start' })
  const callMatch = def.match(toolCall('c1', PROPOSE_REPORT_TOOL_NAME))
  assert.deepEqual(callMatch, { id: '1', role: 'update' })
  assert.deepEqual(def.match(toolResult('c1')), { id: '1', role: 'update' })
  assert.equal(def.match(toolResult('c1', 1, { surfaceOp: 'replace' })), null)
  assert.equal(def.match(ev('turn/end', { turn: 1 })), null)

  let state = def.start(undefined, { event: startEvent })
  assert.equal(def.buildLocationData({ state }, 'turn', null), null)

  const apply = (event) => {
    const match = def.match(event)
    assert.ok(match, `expected match for ${event.type}`)
    assert.equal(match.role, 'update')
    state = def.update({ state }, { event })
  }

  apply(toolCall('c1', PROPOSE_REPORT_TOOL_NAME))
  apply(toolResult('c1'))
  assert.equal(state.count, 1)

  // Another tool's successful result does not count.
  apply(toolCall('c2', 'db_query'))
  apply(toolResult('c2'))
  // Failed db_propose_report result does not count.
  apply(toolCall('c3', PROPOSE_REPORT_TOOL_NAME))
  apply(toolResult('c3', 1, { isError: true }))
  // Replace-surface results are not appended proposals.
  apply(toolCall('c4', PROPOSE_REPORT_TOOL_NAME))
  assert.equal(def.match(toolResult('c4', 1, { surfaceOp: 'replace' })), null)
  // Unknown call ids do not count.
  apply(toolResult('missing'))
  assert.equal(state.count, 1)

  apply(toolCall('c5', PROPOSE_REPORT_TOOL_NAME))
  apply(toolResult('c5'))
  assert.equal(state.count, 2)

  const published = def.buildLocationData({ state }, 'turn', null)
  assert.deepEqual(published, {
    kind: 'turn',
    turn: 1,
    key: REPORT_PROPOSAL_DATA_KEY,
    value: { count: 2 },
  })
  // Unchanged data keeps the previous value identity.
  assert.equal(def.buildLocationData({ state }, 'turn', published), published)
  // Step scope publishes nothing.
  assert.equal(def.buildLocationData({ state }, 'step', published), null)

  apply(toolCall('c6', PROPOSE_REPORT_TOOL_NAME))
  apply(toolResult('c6'))
  assert.equal(state.count, 3)
  const updated = def.buildLocationData({ state }, 'turn', published)
  assert.notEqual(updated, published)
  assert.equal(updated.value.count, 3)
})

test('reportProposalCountForTurn reads published turn location data safely', () => {
  const data = new Map([[REPORT_PROPOSAL_DATA_KEY, { count: 4 }]])
  assert.equal(reportProposalCountForTurn({ data: { get: (key) => data.get(key) } }), 4)
  assert.equal(reportProposalCountForTurn({ data: { get: () => ({ count: 0 }) } }), 0)
  assert.equal(reportProposalCountForTurn({ data: { get: () => ({ count: 'x' }) } }), 0)
  assert.equal(reportProposalCountForTurn({}), 0)
  assert.equal(reportProposalCountForTurn(undefined), 0)
})

test('isFreshClosedProposalTurn accepts only recently closed turns with recommendations', () => {
  const closed = { status: 'closed', end: { seq: 9, time: 100000 } }
  assert.equal(isFreshClosedProposalTurn(closed, 2, 105000), true)
  assert.equal(isFreshClosedProposalTurn(closed, 2, 100000 + REPORT_AUTO_OPEN_WINDOW_MS), true)
  assert.equal(isFreshClosedProposalTurn(closed, 2, 100000 + REPORT_AUTO_OPEN_WINDOW_MS + 1), false)
  assert.equal(isFreshClosedProposalTurn({ ...closed, status: 'open' }, 2, 105000), false)
  assert.equal(isFreshClosedProposalTurn({ ...closed, status: 'unknown' }, 2, 105000), false)
  assert.equal(isFreshClosedProposalTurn(closed, 0, 105000), false)
  assert.equal(isFreshClosedProposalTurn({ status: 'closed' }, 2, 105000), false)
  assert.equal(isFreshClosedProposalTurn({ status: 'closed', end: { seq: 1, time: 111000 } }, 2, 105000), false)
})

test('proposal turn dedupe handles each closed turn once', () => {
  resetProposalTurnHandling()
  const closed = { status: 'closed', end: { seq: 9, time: 100000 } }
  const other = { status: 'closed', end: { seq: 9, time: 200000 } }
  assert.equal(proposalTurnKey(closed), 'end:9:100000')
  assert.equal(proposalTurnKey({ status: 'open', start: { seq: 3, time: 500 } }), 'start:3:500')
  assert.equal(proposalTurnKey({}), '')
  assert.equal(isProposalTurnHandled(closed), false)
  assert.equal(markProposalTurnHandled(closed), true)
  assert.equal(markProposalTurnHandled(closed), false)
  assert.equal(isProposalTurnHandled(closed), true)
  assert.equal(isProposalTurnHandled(other), false)
  assert.equal(markProposalTurnHandled({}), false)
  resetProposalTurnHandling()
  assert.equal(isProposalTurnHandled(closed), false)
})

function layoutCtx(layout) {
  return { get: (name) => (name === 'layout' ? layout : undefined) }
}

test('selectMainPanel calls layout.selectPanel lazily and degrades safely', () => {
  const calls = []
  bindConversationBridge(layoutCtx({ selectPanel: (id) => { calls.push(id) } }))
  assert.equal(selectMainPanel(PANEL_ID), true)
  assert.deepEqual(calls, [PANEL_ID])
  assert.equal(selectMainPanel(''), false)

  bindConversationBridge(layoutCtx({ selectPanel: () => { throw new Error('not registered') } }))
  assert.equal(selectMainPanel(PANEL_ID), false)

  bindConversationBridge(layoutCtx(undefined))
  assert.equal(selectMainPanel(PANEL_ID), false)

  bindConversationBridge(undefined)
  assert.equal(selectMainPanel(PANEL_ID), false)
})

test('requestReportSuggestionsView stores the intent before selecting and notifies listeners', () => {
  resetStudioNavigation()
  const selected = []
  const notified = []
  let takenDuringSelect
  bindConversationBridge(layoutCtx({
    selectPanel(id) {
      selected.push(id)
      takenDuringSelect = takePendingStudioIntent(5000)
    },
  }))
  const unsubscribe = subscribeStudioIntents((intent) => { notified.push(intent) })
  assert.equal(requestReportSuggestionsView(5000), true)
  assert.deepEqual(selected, [PANEL_ID])
  assert.deepEqual(notified, [{ tab: 'reports', focus: REPORT_SUGGESTIONS_FOCUS, at: 5000 }])
  assert.deepEqual(takenDuringSelect, { tab: 'reports', focus: REPORT_SUGGESTIONS_FOCUS, at: 5000 })
  assert.equal(takePendingStudioIntent(5000), null)
  unsubscribe()
  bindConversationBridge(undefined)
  resetStudioNavigation()
})

test('studio intents are consumed once, expire, and can be acknowledged by a live page', () => {
  resetStudioNavigation()
  bindConversationBridge(layoutCtx({ selectPanel: () => {} }))

  assert.equal(requestReportSuggestionsView(1000), true)
  const intent = takePendingStudioIntent(1000)
  assert.deepEqual(intent, { tab: 'reports', focus: REPORT_SUGGESTIONS_FOCUS, at: 1000 })
  assert.equal(takePendingStudioIntent(1000), null)

  assert.equal(requestReportSuggestionsView(2000), true)
  assert.equal(takePendingStudioIntent(2000 + STUDIO_INTENT_TTL_MS + 1), null)

  let captured
  const unsubscribe = subscribeStudioIntents((value) => { captured = value })
  assert.equal(requestReportSuggestionsView(3000), true)
  consumeStudioIntent(captured)
  assert.equal(takePendingStudioIntent(3000), null)
  unsubscribe()

  bindConversationBridge(undefined)
  resetStudioNavigation()
})

test('requestReportSuggestionsView fails cleanly without layout or when selection throws', () => {
  resetStudioNavigation()
  const notified = []
  const unsubscribe = subscribeStudioIntents((intent) => { notified.push(intent) })

  bindConversationBridge(layoutCtx(undefined))
  assert.equal(requestReportSuggestionsView(1000), false)
  assert.equal(takePendingStudioIntent(1000), null)

  bindConversationBridge(layoutCtx({ selectPanel: () => { throw new Error('missing panel') } }))
  assert.equal(requestReportSuggestionsView(1000), false)
  assert.equal(takePendingStudioIntent(1000), null)
  assert.deepEqual(notified, [])
  unsubscribe()
  bindConversationBridge(undefined)
  resetStudioNavigation()
})

test('report turn plugin registers the definition and a localized turn-tail entry', () => {
  const child = registerReportTurnPlugin()
  assert.deepEqual(child.inject, ['slots', 'uiConversation'])
  const definitions = []
  const registrations = []
  child.apply({
    uiConversation: { events: { register: (definition) => { definitions.push(definition); return () => {} } } },
    slots: {
      inject: (name, callback) => callback(),
      register: (options, component) => {
        registrations.push({ options, component })
        return () => {}
      },
    },
  })
  assert.deepEqual(definitions, [reportProposalDefinition])
  assert.equal(registrations.length, 1)
  assert.equal(registrations[0].options.name, 'conversation.chat.turnTail')
  assert.equal(registrations[0].options.id, 'dsh-database-studio:report-proposals')
  assert.equal(registrations[0].options.locale, 'dsh-database-studio')
  assert.equal(registrations[0].component, ReportTurnTail)
})

test('turn-tail copy exists in both locales', () => {
  for (const key of [
    'reports.turnTail.title', 'reports.turnTail.hint', 'reports.turnTail.action',
    'dash.turnTail.title', 'dash.turnTail.hint', 'dash.turnTail.action',
  ]) {
    assert.ok(zh[key], `zh missing ${key}`)
    assert.ok(en[key], `en missing ${key}`)
  }
  assert.match(zh['reports.turnTail.title'], /\{count\}/)
  assert.match(en['reports.turnTail.title'], /\{count\}/)
  assert.match(zh['dash.turnTail.title'], /\{count\}/)
  assert.match(en['dash.turnTail.title'], /\{count\}/)
})

test('dashboardProposalDefinition counts only successful db_propose_dashboard results', () => {
  const def = dashboardProposalDefinition
  assert.equal(def.kind, DASHBOARD_PROPOSAL_KIND)
  assert.equal(def.kind, 'db-dashboard-proposals')
  assert.equal(DASHBOARD_PROPOSAL_DATA_KEY, def.kind)
  assert.equal(def.target, undefined)
  assert.notEqual(def.kind, reportProposalDefinition.kind)

  let state = def.start(undefined, { event: turnStart(3) })
  const apply = (event) => {
    const match = def.match(event)
    assert.ok(match, `expected match for ${event.type}`)
    assert.equal(match.role, 'update')
    state = def.update({ state }, { event })
  }

  apply(toolCall('d1', PROPOSE_DASHBOARD_TOOL_NAME, 3))
  apply(toolResult('d1', 3))
  assert.equal(state.count, 1)

  // Report proposals and failed dashboard proposals do not count.
  apply(toolCall('r1', PROPOSE_REPORT_TOOL_NAME, 3))
  apply(toolResult('r1', 3))
  apply(toolCall('d2', PROPOSE_DASHBOARD_TOOL_NAME, 3))
  apply(toolResult('d2', 3, { isError: true }))
  assert.equal(state.count, 1)

  apply(toolCall('d3', PROPOSE_DASHBOARD_TOOL_NAME, 3))
  apply(toolResult('d3', 3))
  assert.equal(state.count, 2)

  const published = def.buildLocationData({ state }, 'turn', null)
  assert.deepEqual(published, {
    kind: 'turn',
    turn: 3,
    key: DASHBOARD_PROPOSAL_KIND,
    value: { count: 2 },
  })
  assert.equal(def.buildLocationData({ state }, 'turn', published), published)
  assert.equal(def.buildLocationData({ state }, 'step', published), null)

  assert.equal(dashboardProposalCountForTurn({ data: { get: (key) => (key === DASHBOARD_PROPOSAL_KIND ? { count: 2 } : undefined) } }), 2)
  assert.equal(dashboardProposalCountForTurn({ data: { get: () => undefined } }), 0)
})

test('proposal dedupe scopes keep reports and dashboards independent', () => {
  resetProposalTurnHandling()
  const closed = { status: 'closed', end: { seq: 9, time: 100000 } }
  assert.equal(markProposalTurnHandled(closed, 'reports'), true)
  assert.equal(markProposalTurnHandled(closed, 'dashboards'), true)
  assert.equal(isProposalTurnHandled(closed, 'reports'), true)
  assert.equal(isProposalTurnHandled(closed, 'dashboards'), true)
  resetProposalTurnHandling('reports')
  assert.equal(isProposalTurnHandled(closed, 'reports'), false)
  assert.equal(isProposalTurnHandled(closed, 'dashboards'), true)
  resetProposalTurnHandling()
})

test('dashboard turn plugin registers the definition and a localized turn-tail entry', () => {
  const child = registerDashboardTurnPlugin()
  assert.deepEqual(child.inject, ['slots', 'uiConversation'])
  const definitions = []
  const registrations = []
  child.apply({
    uiConversation: { events: { register: (definition) => { definitions.push(definition); return () => {} } } },
    slots: {
      inject: (name, callback) => callback(),
      register: (options, component) => {
        registrations.push({ options, component })
        return () => {}
      },
    },
  })
  assert.deepEqual(definitions, [dashboardProposalDefinition])
  assert.equal(registrations.length, 1)
  assert.equal(registrations[0].options.name, 'conversation.chat.turnTail')
  assert.equal(registrations[0].options.id, 'dsh-database-studio:dashboard-proposals')
  assert.equal(registrations[0].options.locale, 'dsh-database-studio')
  assert.equal(registrations[0].component, DashboardTurnTail)
})

test('requestDashboardSuggestionsView opens the dashboards tab and focuses dashboard suggestions', () => {
  resetStudioNavigation()
  const selected = []
  const notified = []
  bindConversationBridge(layoutCtx({ selectPanel: (id) => { selected.push(id) } }))
  const unsubscribe = subscribeStudioIntents((intent) => { notified.push(intent) })
  assert.equal(requestDashboardSuggestionsView(7000), true)
  assert.deepEqual(selected, [PANEL_ID])
  assert.deepEqual(notified, [{
    tab: STUDIO_INTENT_TAB_DASHBOARDS,
    focus: DASHBOARD_SUGGESTIONS_FOCUS,
    at: 7000,
  }])
  assert.deepEqual(takePendingStudioIntent(7000), {
    tab: STUDIO_INTENT_TAB_DASHBOARDS,
    focus: DASHBOARD_SUGGESTIONS_FOCUS,
    at: 7000,
  })
  assert.equal(takePendingStudioIntent(7000), null)
  assert.equal(STUDIO_INTENT_TAB_DASHBOARDS, 'dashboards')
  assert.equal(STUDIO_INTENT_TAB_REPORTS, 'reports')
  unsubscribe()
  bindConversationBridge(undefined)
  resetStudioNavigation()
})
