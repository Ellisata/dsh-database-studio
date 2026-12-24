/**
 * Shared identifiers for the dashboard-advisor skill.
 *
 * The host registers the embedded runtime skill under this name
 * (skills/dashboard-advisor.js) and the browser composes the `/name` prompt
 * from the same constant, so the page button can never drift from the
 * registered skill.
 */

export const DASHBOARD_ADVISOR_SKILL_NAME = 'db-dashboard-advisor'

/** Upper bound on the reports the advisor form may scope one request to. */
export const DASHBOARD_ADVISOR_MAX_REPORTS = 12
