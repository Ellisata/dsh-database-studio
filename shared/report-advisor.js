/**
 * Shared identifiers for the report-advisor skill.
 *
 * The host registers the embedded runtime skill under this name
 * (skills/report-advisor.js)
 * and the browser composes the `/name` prompt from the same constant, so the
 * page button can never drift from the registered skill.
 */

export const REPORT_ADVISOR_SKILL_NAME = 'db-report-advisor'

/** Upper bound on the tables the advisor form may scope one request to. */
export const REPORT_ADVISOR_MAX_TABLES = 8
