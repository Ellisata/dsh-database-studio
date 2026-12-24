/**
 * Agent-facing skill catalog: one module per embedded runtime skill, all
 * aggregated here. Each skill orchestrates the tools registered in tools.js;
 * skills add no host capability.
 */

import { createReportAdvisorSkill } from './report-advisor.js'
import { createDashboardAdvisorSkill } from './dashboard-advisor.js'

export { REPORT_ADVISOR_SKILL_NAME } from './report-advisor.js'
export { DASHBOARD_ADVISOR_SKILL_NAME } from './dashboard-advisor.js'

/** Return the embedded runtime skills contributed by this plugin. */
export function createSkills() {
  return [
    createReportAdvisorSkill(),
    createDashboardAdvisorSkill(),
  ]
}
