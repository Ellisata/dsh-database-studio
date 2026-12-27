import test from 'node:test'
import assert from 'node:assert/strict'
import { en, zh } from '../src/client/locales.js'
import { advisorPrompt, advisorTableScope } from '../src/client/report-logic.js'
import { dashboardAdvisorPrompt, advisorReportScope } from '../src/client/dashboard-logic.js'
import { REPORT_ADVISOR_SKILL_NAME, REPORT_ADVISOR_MAX_TABLES } from '../shared/report-advisor.js'
import { DASHBOARD_ADVISOR_SKILL_NAME, DASHBOARD_ADVISOR_MAX_REPORTS } from '../shared/dashboard-advisor.js'
import {
  bindConnectionRpc,
  bindConversationBridge,
  sendPromptToCurrentSession,
} from '../src/client/host-adapter.js'
import { createSkills } from '../skills/index.js'

const zhT = (key) => zh[key]
const enT = (key) => en[key]
const connection = { id: 'conn-1', name: '测试电表', kind: 'tdengine', database: 'demo', superTable: 'meters' }

test('advisor prompt leads with the registered skill name and describes the connection', () => {
  const skill = createSkills()[0]
  assert.equal(skill.name, REPORT_ADVISOR_SKILL_NAME)
  const prompt = advisorPrompt(connection, [], '', zhT)
  assert.ok(prompt.startsWith(`/${skill.name} `))
  assert.match(prompt, /测试电表/)
  assert.match(prompt, /conn-1/)
  assert.match(prompt, /TDengine 3\.x/)
  assert.match(prompt, /demo/)
  assert.ok(prompt.endsWith('。'))

  const noted = advisorPrompt(connection, [], '  重点看电压  ', zhT)
  assert.ok(noted.endsWith('补充要求：重点看电压'))
  assert.equal(advisorPrompt(connection, undefined, '   ', zhT), prompt)
  assert.equal(advisorPrompt(connection, ['  '], undefined, zhT), prompt)
  assert.equal(advisorPrompt(connection, [], '', zhT), prompt)

  const english = advisorPrompt({ ...connection, kind: 'influxdb3', superTable: '' }, [], 'alarms only', enT)
  assert.ok(english.startsWith(`/${skill.name} `))
  assert.match(english, /InfluxDB 3/)
  assert.match(english, /Extra requirements: alarms only/)
})

test('advisor prompt scopes the request to the tables picked in the form', () => {
  const influx = { ...connection, kind: 'influxdb3', superTable: '' }
  const prompt = advisorPrompt(influx, [' cpu ', 'memory', 'cpu', '', 42], '  重点看告警  ', zhT)
  assert.match(prompt, /只在以下表范围内分析和推荐：cpu、memory。/)
  assert.ok(prompt.endsWith('补充要求：重点看告警'))

  const english = advisorPrompt(influx, ['cpu', 'memory'], '', enT)
  assert.match(english, /Scope the analysis and recommendations to these tables: cpu, memory\./)

  const many = Array.from({ length: REPORT_ADVISOR_MAX_TABLES + 4 }, (_, index) => `t${index}`)
  assert.equal(advisorTableScope(many).length, REPORT_ADVISOR_MAX_TABLES)
  const capped = advisorPrompt(influx, many, '', zhT)
  assert.match(capped, new RegExp(`t${REPORT_ADVISOR_MAX_TABLES - 1}`))
  assert.doesNotMatch(capped, new RegExp(`t${REPORT_ADVISOR_MAX_TABLES}(?!\\d)`))
})

test('dashboard advisor prompt leads with the registered skill name and scopes picked reports', () => {
  const skill = createSkills().find(entry => entry.name === DASHBOARD_ADVISOR_SKILL_NAME)
  assert.ok(skill)
  const reports = [
    { id: 'r1', name: '电压趋势', chartType: 'line' },
    { id: 'r2', name: '告警统计', chartType: 'bar' },
  ]
  const prompt = dashboardAdvisorPrompt(reports, [], '', zhT)
  assert.ok(prompt.startsWith(`/${skill.name} `))
  assert.doesNotMatch(prompt, /只使用以下报表/)
  const scoped = dashboardAdvisorPrompt(reports, [' r1 ', 'r2', 'r1', '', 42], '  做成车间大屏  ', zhT)
  assert.match(scoped, /只使用以下报表：「电压趋势」\(id r1\)、「告警统计」\(id r2\)。/)
  assert.ok(scoped.endsWith('补充要求：做成车间大屏'))
  const english = dashboardAdvisorPrompt(reports, ['r1'], 'focus on alarms', enT)
  assert.ok(english.startsWith(`/${skill.name} `))
  assert.match(english, /Use only these reports: 「电压趋势」\(id r1\)\./)
  assert.match(english, /Extra requirements: focus on alarms/)

  const many = Array.from({ length: DASHBOARD_ADVISOR_MAX_REPORTS + 3 }, (_, index) => `r${index}`)
  assert.equal(advisorReportScope(many).length, DASHBOARD_ADVISOR_MAX_REPORTS)
  const capped = dashboardAdvisorPrompt(reports, many, '', zhT)
  assert.match(capped, new RegExp(`r${DASHBOARD_ADVISOR_MAX_REPORTS - 1}(?!\\d)`))
  assert.doesNotMatch(capped, new RegExp(`r${DASHBOARD_ADVISOR_MAX_REPORTS}(?!\\d)`))
})

test('sendPromptToCurrentSession reuses the current session when the host cannot create a new conversation', async () => {
  const sent = []
  const sessions = {
    list: { getSnapshot: () => ({ current: 'sess-1' }) },
    scope(id) {
      assert.equal(id, 'sess-1')
      return { conversation: { async send(text) { sent.push(text) } } }
    },
  }
  const result = await sendPromptToCurrentSession(
    '/db-report-advisor 推荐报表',
    { get: (name) => (name === 'sessions' ? sessions : undefined) },
  )
  assert.deepEqual(result, { ok: true })
  assert.deepEqual(sent, ['/db-report-advisor 推荐报表'])
})

test('sendPromptToCurrentSession opens a fresh conversation in the current session workspace on every click', async () => {
  const sent = []
  const opened = []
  const connected = []
  const sessions = {
    list: {
      getSnapshot: () => ({
        current: 'existing',
        ids: ['existing'],
        byId: { existing: { updatedAt: 5, cwd: 'D:/proj' } },
      }),
    },
    open(id) { opened.push(id) },
    scope(id) { return { conversation: { async send(text) { sent.push([id, text]) } } } },
    async create() { throw new Error('workspace connect should be preferred') },
  }
  const workspaces = {
    list: {
      getSnapshot: () => ({
        items: [
          { workspaceId: 'ws-a', path: 'D:/other', sessionIds: [] },
          { workspaceId: 'ws-b', path: 'D:/proj', sessionIds: ['existing'] },
        ],
        recentWorkspaceId: 'ws-a',
      }),
    },
    async connectWorkspace(id) { connected.push(id); return 'blank-or-new' },
  }
  const ctx = { get: (name) => (name === 'sessions' ? sessions : name === 'workspaces' ? workspaces : undefined) }
  assert.deepEqual(await sendPromptToCurrentSession('hello', ctx), { ok: true })
  assert.deepEqual(connected, ['ws-b'])
  assert.deepEqual(opened, ['blank-or-new'])
  assert.deepEqual(sent, [['blank-or-new', 'hello']])
})

test('sendPromptToCurrentSession matches a session cwd in a workspace environment folder (DSH 0.4)', async () => {
  const sent = []
  const opened = []
  const connected = []
  const sessions = {
    list: {
      getSnapshot: () => ({
        ids: ['s1'],
        byId: { s1: { updatedAt: 9, cwd: 'D:/proj-sub' } },
      }),
    },
    open(id) { opened.push(id) },
    scope(id) { return { conversation: { async send(text) { sent.push([id, text]) } } } },
  }
  const workspaces = {
    list: {
      getSnapshot: () => ({
        items: [
          { workspaceId: 'ws-a', defaultEnvironmentId: 'env-a', path: 'D:/main-a', sessionIds: [] },
          { workspaceId: 'ws-b', defaultEnvironmentId: 'env-b', path: 'D:/main-b', sessionIds: [] },
        ],
      }),
    },
    environments: {
      getSnapshot: () => [
        { environmentId: 'env-a', resources: [{ kind: 'dir', path: 'D:/main-a' }] },
        {
          environmentId: 'env-b',
          resources: [{ kind: 'dir', path: 'D:/main-b' }, { kind: 'dir', path: 'D:/proj-sub' }],
        },
      ],
    },
  }
  const uiWorkspace = {
    async connectWorkspace(id) { connected.push(id); return 'blank-b' },
    openSession(id) { opened.push(id) },
  }
  const ctx = {
    get: (name) => (name === 'sessions' ? sessions
      : name === 'workspaces' ? workspaces
        : name === 'uiWorkspace' ? uiWorkspace : undefined),
  }
  assert.deepEqual(await sendPromptToCurrentSession('hello', ctx), { ok: true })
  assert.deepEqual(connected, ['ws-b'])
  assert.deepEqual(opened, ['blank-b'])
  assert.deepEqual(sent, [['blank-b', 'hello']])
})

test('sendPromptToCurrentSession creates a session in the current cwd when no workspace service is available', async () => {
  const sent = []
  const createdWith = []
  const sessions = {
    list: {
      getSnapshot: () => ({
        current: 'c1',
        ids: ['c1'],
        byId: { c1: { updatedAt: 1, cwd: 'D:/proj' } },
      }),
    },
    open() {},
    async create(opts) { createdWith.push(opts); return 'new-2' },
    scope(id) { return { conversation: { async send(text) { sent.push([id, text]) } } } },
  }
  const ctx = { get: (name) => (name === 'sessions' ? sessions : undefined) }
  assert.deepEqual(await sendPromptToCurrentSession('hi', ctx), { ok: true })
  assert.deepEqual(createdWith, [{ cwd: 'D:/proj' }])
  assert.deepEqual(sent, [['new-2', 'hi']])
})

test('sendPromptToCurrentSession resolves sessions lazily from the bound plugin context', async () => {
  const sent = []
  let sessions
  const ctx = { get: (name) => (name === 'sessions' ? sessions : undefined) }
  bindConversationBridge(ctx)
  sessions = {
    list: { getSnapshot: () => ({ current: 'sess-2' }) },
    scope: () => ({ get: (name) => (name === 'conversation' ? { send: async (text) => { sent.push(text) } } : undefined) }),
  }
  assert.deepEqual(await sendPromptToCurrentSession('hello'), { ok: true })
  assert.deepEqual(sent, ['hello'])
  bindConversationBridge(null)
})

test('sendPromptToCurrentSession falls back to the most recently updated listed session', async () => {
  const sent = []
  const opened = []
  const sessions = {
    list: {
      getSnapshot: () => ({
        ids: ['old', 'new'],
        byId: { old: { updatedAt: 10 }, new: { updatedAt: 30 } },
      }),
    },
    open(id) { opened.push(id) },
    scope(id) { return { conversation: { async send(text) { sent.push([id, text]) } } } },
  }
  const result = await sendPromptToCurrentSession(
    'hello',
    { get: (name) => (name === 'sessions' ? sessions : undefined) },
  )
  assert.deepEqual(result, { ok: true })
  assert.deepEqual(opened, ['new'])
  assert.deepEqual(sent, [['new', 'hello']])
})

test('sendPromptToCurrentSession reuses or creates a session through workspaces when none exists', async () => {
  const sent = []
  const opened = []
  const connected = []
  const sessions = {
    list: { getSnapshot: () => ({ ids: [], byId: {} }) },
    open(id) { opened.push(id) },
    scope(id) { return { conversation: { async send(text) { sent.push([id, text]) } } } },
  }
  const workspaces = {
    list: {
      getSnapshot: () => ({
        items: [{ workspaceId: 'ws-1' }, { workspaceId: 'ws-2' }],
        recentWorkspaceId: 'ws-2',
      }),
    },
    async connectWorkspace(id) { connected.push(id); return 'fresh' },
  }
  const ctx = { get: (name) => (name === 'sessions' ? sessions : name === 'workspaces' ? workspaces : undefined) }
  assert.deepEqual(await sendPromptToCurrentSession('hello', ctx), { ok: true })
  assert.deepEqual(connected, ['ws-2'])
  assert.deepEqual(opened, ['fresh'])
  assert.deepEqual(sent, [['fresh', 'hello']])
})

test('sendPromptToCurrentSession falls back to sessions.create and reports no-session when creation fails', async () => {
  const createdWith = []
  const sessions = {
    list: { getSnapshot: () => ({ ids: [], byId: {} }) },
    async create(opts) { createdWith.push(opts); return 'created-1' },
    scope: () => ({ conversation: { async send() {} } }),
  }
  const ctx = { get: (name) => (name === 'sessions' ? sessions : undefined) }
  assert.deepEqual(await sendPromptToCurrentSession('hi', ctx), { ok: true })
  assert.deepEqual(createdWith, [{}])

  const failing = {
    list: { getSnapshot: () => ({ ids: [], byId: {} }) },
    async create() { throw new Error('no workspace') },
  }
  const failingCtx = { get: (name) => (name === 'sessions' ? failing : undefined) }
  const failedResult = await sendPromptToCurrentSession('hi', failingCtx)
  assert.equal(failedResult.ok, false)
  assert.equal(failedResult.reason, 'no-session')
  assert.match(failedResult.detail, /sessions\.create=error:no workspace/)

  // A workspace connect failure falls through to the direct session create.
  const created = []
  const fallbackSessions = {
    list: { getSnapshot: () => ({ ids: [], byId: {} }) },
    async create(opts) { created.push(opts); return 'created-2' },
    scope: () => ({ conversation: { async send() {} } }),
  }
  const brokenWorkspaces = {
    list: { getSnapshot: () => ({ items: [{ workspaceId: 'ws-1' }], recentWorkspaceId: 'ws-1' }) },
    async connectWorkspace() { throw new Error('workspace unavailable') },
  }
  const fallbackCtx = {
    get: (name) => (name === 'sessions' ? fallbackSessions : name === 'workspaces' ? brokenWorkspaces : undefined),
  }
  assert.deepEqual(await sendPromptToCurrentSession('hi', fallbackCtx), { ok: true })
  assert.deepEqual(created, [{ workspaceId: 'ws-1' }])
})

test('sendPromptToCurrentSession reports unavailable, no-session and failed outcomes without throwing', async () => {
  assert.deepEqual(await sendPromptToCurrentSession('hi', undefined), { ok: false, reason: 'unavailable' })
  assert.deepEqual(await sendPromptToCurrentSession('   ', { get: () => undefined }), { ok: false, reason: 'unavailable' })

  const sessionsFor = (sessions) => ({ get: (name) => (name === 'sessions' ? sessions : undefined) })
  const noSession = sessionsFor({ list: { getSnapshot: () => ({}) } })
  const noSessionResult = await sendPromptToCurrentSession('hi', noSession)
  assert.equal(noSessionResult.ok, false)
  assert.equal(noSessionResult.reason, 'no-session')
  assert.match(noSessionResult.detail, /current=no/)
  assert.match(noSessionResult.detail, /listed=0/)

  const noScope = sessionsFor({ list: { getSnapshot: () => ({ current: 's1' }) }, scope: () => undefined })
  const noScopeResult = await sendPromptToCurrentSession('hi', noScope)
  assert.equal(noScopeResult.ok, false)
  assert.equal(noScopeResult.reason, 'no-session')
  assert.match(noScopeResult.detail, /reuse=current/)
  assert.match(noScopeResult.detail, /conversation=no-session/)

  const noConversation = sessionsFor({ list: { getSnapshot: () => ({ current: 's1' }) }, scope: () => ({}) })
  const noConversationResult = await sendPromptToCurrentSession('hi', noConversation)
  assert.equal(noConversationResult.ok, false)
  assert.equal(noConversationResult.reason, 'unavailable')
  assert.match(noConversationResult.detail, /conversation=unavailable/)

  const failing = sessionsFor({
    list: { getSnapshot: () => ({ current: 's1' }) },
    scope: () => ({ conversation: { send: async () => { throw new Error('host refused') } } }),
  })
  assert.deepEqual(await sendPromptToCurrentSession('hi', failing), {
    ok: false, reason: 'failed', message: 'host refused',
  })
})

test('sendPromptToCurrentSession creates and prompts through the wire session API without a session scope', async () => {
  const createdPayloads = []
  const prompts = []
  const api = {
    sessions: {
      async create(payload) {
        createdPayloads.push(payload)
        return { result: { ok: true, value: { sessionId: 'api-new' } } }
      },
      async prompt(payload) {
        prompts.push(payload)
        return { result: { ok: true, value: { accepted: true } } }
      },
    },
  }
  const ctx = { get: (name) => (name === 'connection' ? { api } : undefined) }
  assert.deepEqual(await sendPromptToCurrentSession('/db-report-advisor hi', ctx), { ok: true })
  assert.deepEqual(createdPayloads, [{}])
  assert.equal(prompts.length, 1)
  assert.equal(prompts[0].sessionId, 'api-new')
  assert.equal(prompts[0].mode, 'queue')
  assert.deepEqual(prompts[0].content, [{ type: 'text', text: '/db-report-advisor hi' }])
  if (prompts[0].clientTimeZone !== undefined) assert.equal(typeof prompts[0].clientTimeZone, 'string')
})

test('sendPromptToCurrentSession prefers the wire session API and surfaces its prompt failures', async () => {
  const createdPayloads = []
  const sentViaConversation = []
  const sessions = {
    list: { getSnapshot: () => ({ current: 's1', ids: ['s1'], byId: { s1: { updatedAt: 1, cwd: 'D:/proj' } } }) },
    scope: () => ({ conversation: { async send(text) { sentViaConversation.push(text) } } }),
  }
  const failingApi = {
    sessions: {
      async create(payload) {
        createdPayloads.push(payload)
        return { result: { ok: false, error: { code: 'workspace-not-found', message: 'workspace missing' } } }
      },
      async prompt() {
        return { result: { ok: false, error: { code: 'route-missing', message: 'model route missing' } } }
      },
    },
  }
  const ctx = {
    get: (name) => (name === 'sessions' ? sessions : name === 'connection' ? { api: failingApi } : undefined),
  }
  assert.deepEqual(await sendPromptToCurrentSession('hi', ctx), {
    ok: false, reason: 'failed', message: 'model route missing',
  })
  assert.deepEqual(createdPayloads, [{ cwd: 'D:/proj' }])
  assert.deepEqual(sentViaConversation, [])

  const okApi = {
    sessions: {
      async create() {
        return { result: { ok: true, value: { sessionId: 'fresh-3' } } }
      },
      async prompt(payload) {
        assert.equal(payload.sessionId, 'fresh-3')
        return { result: { ok: true, value: { accepted: true } } }
      },
    },
  }
  const okCtx = {
    get: (name) => (name === 'sessions' ? sessions : name === 'connection' ? { api: okApi } : undefined),
  }
  assert.deepEqual(await sendPromptToCurrentSession('hi', okCtx), { ok: true })
  assert.deepEqual(sentViaConversation, [])
})

test('sendPromptToCurrentSession starts a workspace conversation, sends via the session face, and reveals it', async () => {
  const prompts = []
  const connected = []
  const opened = []
  const sessions = {
    list: {
      getSnapshot: () => ({
        ids: ['s-old', 's-new'],
        byId: {
          's-old': { updatedAt: 10, cwd: 'D:/other' },
          's-new': { updatedAt: 50, cwd: 'D:/proj' },
        },
      }),
    },
    using(target, options, operation) {
      assert.equal(target, 'conv-new')
      assert.equal(options.source, 'dsh-database-studio')
      return operation({
        binding: {
          session: {
            async prompt(content, mode) {
              prompts.push({ content, mode })
              return { ok: true, value: { accepted: true } }
            },
          },
        },
      })
    },
  }
  const workspaces = {
    list: {
      getSnapshot: () => ({
        items: [
          { workspaceId: 'ws-other', path: 'D:/other', sessionIds: ['s-old'] },
          { workspaceId: 'ws-proj', path: 'D:/proj', sessionIds: ['s-new'] },
        ],
      }),
    },
  }
  const uiWorkspace = {
    async connectWorkspace(workspaceId) { connected.push(workspaceId); return 'conv-new' },
    openSession(id) { opened.push(id) },
  }
  const ctx = {
    get: (name) => (name === 'sessions' ? sessions
      : name === 'workspaces' ? workspaces
        : name === 'uiWorkspace' ? uiWorkspace
          : undefined),
  }
  assert.deepEqual(await sendPromptToCurrentSession('/db-report-advisor hi', ctx), { ok: true })
  assert.deepEqual(connected, ['ws-proj'])
  assert.deepEqual(prompts, [{ content: [{ type: 'text', text: '/db-report-advisor hi' }], mode: 'queue' }])
  assert.deepEqual(opened, ['conv-new'])
})

test('session face prompt failures surface the host message without revealing the conversation', async () => {
  const opened = []
  const sessions = {
    list: { getSnapshot: () => ({ ids: ['only'], byId: { only: { updatedAt: 1, cwd: 'D:/proj' } } }) },
    using(_target, _options, operation) {
      return operation({
        binding: {
          session: {
            async prompt() {
              return { ok: false, error: { code: 'model/route-missing', message: 'no model route' } }
            },
          },
        },
      })
    },
  }
  const workspaces = {
    list: { getSnapshot: () => ({ items: [{ workspaceId: 'ws-proj', path: 'D:/proj', sessionIds: ['only'] }] }) },
  }
  const uiWorkspace = {
    async connectWorkspace() { return 'conv-fail' },
    openSession(id) { opened.push(id) },
  }
  const ctx = {
    get: (name) => (name === 'sessions' ? sessions
      : name === 'workspaces' ? workspaces
        : name === 'uiWorkspace' ? uiWorkspace
          : undefined),
  }
  assert.deepEqual(await sendPromptToCurrentSession('hi', ctx), {
    ok: false, reason: 'failed', message: 'no model route',
  })
  assert.deepEqual(opened, [])
})

test('the session face falls back to the retained conversation controller when prompt is absent', async () => {
  const sent = []
  const sessions = {
    list: { getSnapshot: () => ({ ids: ['only'], byId: { only: { updatedAt: 1, cwd: 'D:/proj' } } }) },
    using(_target, _options, operation) {
      return operation({
        binding: {
          ctx: { conversation: { async send(text) { sent.push(text) } } },
        },
      })
    },
  }
  const ctx = { get: (name) => (name === 'sessions' ? sessions : undefined) }
  assert.deepEqual(await sendPromptToCurrentSession('hi', ctx), { ok: true })
  assert.deepEqual(sent, ['hi'])
})

test('the connection api captured at bind time is used even when a later service read lacks api', async () => {
  const prompts = []
  const api = {
    sessions: {
      async create() { return { result: { ok: true, value: { sessionId: 'captured-1' } } } },
      async prompt(payload) {
        prompts.push(payload)
        return { result: { ok: true, value: { accepted: true } } }
      },
    },
  }
  let exposeApi = true
  const ctx = {
    connection: {
      rpc: { async call() {} },
      get api() { return exposeApi ? api : undefined },
    },
    get: () => undefined,
  }
  bindConnectionRpc(ctx)
  bindConversationBridge(ctx)
  exposeApi = false
  assert.deepEqual(await sendPromptToCurrentSession('hi'), { ok: true })
  assert.equal(prompts.length, 1)
  assert.equal(prompts[0].sessionId, 'captured-1')
  bindConversationBridge(null)
})
