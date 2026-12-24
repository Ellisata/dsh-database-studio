import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import {
  CHART_TYPES,
  DASHBOARD_ADVISOR_SKILL_NAME,
  REPORT_ADVISOR_SKILL_NAME,
  apply,
  createSkills,
} from '../index.js'
import { diagnosticsFor } from '../diagnostics.js'
import { registerAgentSkill } from '../host-adapter.js'

const REPORT_AGENT_TOOL_NAMES = [
  'db_list_connections', 'db_describe', 'db_query',
  'db_list_reports', 'db_get_report', 'db_save_report', 'db_propose_report',
]

const DASHBOARD_AGENT_TOOL_NAMES = [
  'db_list_connections', 'db_query', 'db_list_reports', 'db_get_report',
  'db_list_dashboards', 'db_get_dashboard', 'db_propose_dashboard', 'db_save_dashboard',
]

const tempDirs = []
async function freshDataDir() {
  const dir = await mkdtemp(path.join(tmpdir(), 'database-studio-skill-test-'))
  tempDirs.push(dir)
  return dir
}

test.after(async () => {
  for (const dir of tempDirs) await rm(dir, { recursive: true, force: true })
})

test('the report advisor skill instructs on every agent tool and chart type', () => {
  const skill = createSkills().find(entry => entry.name === REPORT_ADVISOR_SKILL_NAME)
  assert.ok(skill, 'createSkills should include the report-advisor skill')
  assert.match(skill.name, /^[a-z0-9]+(?:-[a-z0-9]+)*$/)
  assert.ok(skill.description.length >= 20)
  // The host truncates catalog descriptions at 500 characters; keep the trigger text inside that budget.
  assert.ok(skill.description.length <= 500)
  // The host validates loaded definitions and requires a string `source`.
  assert.equal(skill.source, 'runtime')
  assert.equal(typeof skill.content, 'string')

  for (const toolName of REPORT_AGENT_TOOL_NAMES) {
    assert.ok(skill.content.includes(toolName), `skill instructions should mention ${toolName}`)
  }
  for (const chartType of CHART_TYPES) {
    const pattern = new RegExp(`(^|[^A-Za-z])${chartType}([^A-Za-z]|$)`)
    assert.match(skill.content, pattern, `chart selection rules should mention ${chartType}`)
  }
  assert.match(skill.content, /未经用户明确确认/)
  assert.match(skill.content, /db_save_report/)
  assert.match(skill.content, /展示给用户的字段名必须可读/)
  assert.match(skill.content, /可读的中文别名/)
  assert.match(skill.content, /不要直接暴露/)
  assert.match(skill.content, /可读别名逐个完全一致/)
})

test('the dashboard advisor skill instructs on reports, dashboards, grid rules and themes', () => {
  const skill = createSkills().find(entry => entry.name === DASHBOARD_ADVISOR_SKILL_NAME)
  assert.ok(skill, 'createSkills should include the dashboard-advisor skill')
  assert.match(skill.name, /^[a-z0-9]+(?:-[a-z0-9]+)*$/)
  assert.ok(skill.description.length >= 20)
  assert.ok(skill.description.length <= 500)
  assert.equal(skill.source, 'runtime')
  assert.equal(typeof skill.content, 'string')

  for (const toolName of DASHBOARD_AGENT_TOOL_NAMES) {
    assert.ok(skill.content.includes(toolName), `skill instructions should mention ${toolName}`)
  }
  for (const chartType of CHART_TYPES) {
    const pattern = new RegExp(`(^|[^A-Za-z])${chartType}([^A-Za-z]|$)`)
    assert.match(skill.content, pattern, `dashboard layout rules should mention ${chartType}`)
  }
  assert.match(skill.content, /未经用户明确确认/)
  assert.match(skill.content, /db_propose_dashboard/)
  assert.match(skill.content, /db_save_dashboard/)
  assert.match(skill.content, /reportId/)
  assert.match(skill.content, /refreshIntervalSec/)
  assert.match(skill.content, /12 列网格/)
  assert.match(skill.content, /classic/)
  assert.match(skill.content, /cockpit/)
})

test('apply registers the runtime skill through ctx.get without requiring inject', async () => {
  const registeredViaGet = []
  const ctxWithGet = {
    effect(run) { return run() || (() => {}) },
    get(service) {
      if (service === 'skills') {
        return {
          register(skill) {
            registeredViaGet.push(skill)
            return () => {}
          },
        }
      }
      return undefined
    },
  }
  apply(ctxWithGet, { dataDir: await freshDataDir() })
  const expected = createSkills()
  assert.deepEqual(registeredViaGet.map(skill => skill.name), expected.map(skill => skill.name))
  const expectedAdvisor = expected.find(skill => skill.name === REPORT_ADVISOR_SKILL_NAME)
  const registeredAdvisor = registeredViaGet.find(skill => skill.name === REPORT_ADVISOR_SKILL_NAME)
  assert.equal(registeredAdvisor.description, expectedAdvisor.description)

  // Fake contexts without `get` expose the service as a direct property.
  const registeredDirect = []
  const plainCtx = {
    effect(run) { return run() || (() => {}) },
    skills: {
      register(skill) {
        registeredDirect.push(skill)
        return () => {}
      },
    },
  }
  apply(plainCtx, { dataDir: await freshDataDir() })
  assert.deepEqual(registeredDirect.map(skill => skill.name), expected.map(skill => skill.name))
})

test('missing or failing skills service degrades gracefully and is recorded in diagnostics', async () => {
  const missing = { effect(run) { return run() || (() => {}) } }
  const missingDir = await freshDataDir()
  assert.doesNotThrow(() => apply(missing, { dataDir: missingDir }))
  const missingSnapshot = diagnosticsFor(missing).snapshot()
  assert.ok(missingSnapshot.errors.some(
    entry => entry.stage === 'skills.register' && /^skill=/.test(entry.details),
  ))

  const failing = {
    effect(run) { return run() || (() => {}) },
    get(service) {
      if (service === 'skills') {
        return { register() { throw new Error('registry unavailable') } }
      }
      return undefined
    },
  }
  const failingDir = await freshDataDir()
  assert.doesNotThrow(() => apply(failing, { dataDir: failingDir }))
  assert.ok(diagnosticsFor(failing).snapshot().errors.some(
    entry => entry.stage === 'skills.register' && /registry unavailable/.test(entry.message),
  ))
  assert.equal(registerAgentSkill(failing, { name: 'demo' }), false)
})
