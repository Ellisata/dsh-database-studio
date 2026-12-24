import { DatabaseSync } from 'node:sqlite'

/** Read persisted entity documents in UI order for persistence assertions. */
export function readEntityRows(file, table) {
  const allowed = new Set(['connections', 'reports', 'dashboards', 'thing_sources', 'dictionaries', 'report_suggestions', 'dashboard_suggestions'])
  if (!allowed.has(table)) throw new Error(`unexpected table: ${table}`)
  const db = new DatabaseSync(file)
  try {
    return db.prepare(`SELECT data FROM ${table} ORDER BY position ASC`).all()
      .map((row) => JSON.parse(row.data))
  } finally {
    db.close()
  }
}
