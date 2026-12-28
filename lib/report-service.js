import { normalizeReportDraft } from './report-model.js'
import { makeId } from './store.js'
import { fail, isObject } from './validation.js'

/** Upper bound on pending AI suggestions so abandoned runs cannot grow without limit. */
const MAX_SUGGESTIONS = 48

/** Persistence and lifecycle operations for reports. */
export class ReportService {
  constructor({ store }) {
    this.store = store
  }

  normalizeReportDraft(input, existing, state) {
    return normalizeReportDraft(input, existing, state)
  }

  async save(input) {
    if (!isObject(input)) fail('report-invalid', '报表参数无效。', 400)
    return this.store.mutate((draft) => {
      const existing = typeof input.id === 'string' && input.id
        ? draft.reports.find((report) => report.id === input.id)
        : undefined
      if (input.id && !existing) fail('not-found', '要编辑的报表不存在，可能已被删除。', 404)
      const report = normalizeReportDraft(input, existing, draft)
      if (existing) {
        draft.reports[draft.reports.findIndex((item) => item.id === existing.id)] = report
      } else {
        draft.reports.push(report)
      }
      // Saving a report that matches a pending AI suggestion resolves it.
      draft.suggestions = draft.suggestions.filter((item) => !(
        item.connectionId === report.connectionId
        && item.sql === report.sql
        && item.chartType === report.chartType
        && item.name === report.name
      ))
      return report
    })
  }

  /** Store one AI-suggested report awaiting user confirmation (never a saved report). */
  async propose(input) {
    if (!isObject(input)) fail('report-invalid', '报表参数无效。', 400)
    return this.store.mutate((draft) => {
      const normalized = normalizeReportDraft(input, undefined, draft)
      const now = new Date().toISOString()
      const { id: _reportId, createdAt: _createdAt, updatedAt: _updatedAt, ...fields } = normalized
      const index = draft.suggestions.findIndex((item) => (
        item.connectionId === fields.connectionId
        && item.name === fields.name
        && item.sql === fields.sql
        && item.chartType === fields.chartType
      ))
      const existing = index >= 0 ? draft.suggestions[index] : undefined
      const suggestion = {
        ...fields,
        id: existing ? existing.id : makeId('suggestion'),
        createdAt: existing ? existing.createdAt : now,
        updatedAt: now,
      }
      if (existing) {
        draft.suggestions[index] = suggestion
      } else {
        draft.suggestions.push(suggestion)
        while (draft.suggestions.length > MAX_SUGGESTIONS) draft.suggestions.shift()
      }
      return suggestion
    })
  }

  /** Confirm one suggestion and turn it into a saved report. */
  async acceptSuggestion(input) {
    const id = input && typeof input === 'object' ? input.id : undefined
    if (typeof id !== 'string' || !id) fail('invalid-input', '缺少推荐 id。', 400)
    return this.store.mutate((draft) => {
      const index = draft.suggestions.findIndex((item) => item.id === id)
      if (index < 0) fail('not-found', '推荐不存在，可能已被处理。', 404)
      const suggestion = draft.suggestions[index]
      const report = normalizeReportDraft(suggestion, undefined, draft)
      draft.suggestions.splice(index, 1)
      draft.reports.push(report)
      return report
    })
  }

  /** Discard one suggestion without saving it. */
  async dismissSuggestion(input) {
    const id = input && typeof input === 'object' ? input.id : undefined
    if (typeof id !== 'string' || !id) fail('invalid-input', '缺少推荐 id。', 400)
    return this.store.mutate((draft) => {
      const index = draft.suggestions.findIndex((item) => item.id === id)
      if (index < 0) fail('not-found', '推荐不存在，可能已被处理。', 404)
      draft.suggestions.splice(index, 1)
      return { id }
    })
  }

  /** Discard every pending suggestion, optionally only those for one connection. */
  async clearSuggestions(input = {}) {
    const connectionId = isObject(input) && typeof input.connectionId === 'string' ? input.connectionId : ''
    return this.store.mutate((draft) => {
      const before = draft.suggestions.length
      draft.suggestions = connectionId
        ? draft.suggestions.filter((item) => item.connectionId !== connectionId)
        : []
      return { removed: before - draft.suggestions.length }
    })
  }

  async delete(input) {
    const id = input && typeof input === 'object' ? input.id : undefined
    if (typeof id !== 'string' || !id) fail('invalid-input', '缺少报表 id。', 400)
    return this.store.mutate((draft) => {
      const index = draft.reports.findIndex((report) => report.id === id)
      if (index < 0) fail('not-found', '报表不存在，可能已被删除。', 404)
      draft.reports.splice(index, 1)
      let removedWidgets = 0
      for (let index = 0; index < draft.dashboards.length; index += 1) {
        const dashboard = draft.dashboards[index]
        const widgets = Array.isArray(dashboard.widgets) ? dashboard.widgets : []
        const kept = widgets.filter((widget) => widget.reportId !== id)
        const removed = widgets.length - kept.length
        if (removed === 0) continue
        removedWidgets += removed
        // Entities are immutable (copy-on-write): replace the dashboard row.
        draft.dashboards[index] = {
          ...dashboard,
          widgets: kept,
          updatedAt: new Date().toISOString(),
        }
      }
      // Pending AI dashboard suggestions must not reference a deleted report.
      const remainingSuggestions = []
      for (const suggestion of draft.dashboardSuggestions) {
        const widgets = Array.isArray(suggestion.widgets) ? suggestion.widgets : []
        const kept = widgets.filter((widget) => widget.reportId !== id)
        if (kept.length === widgets.length) {
          remainingSuggestions.push(suggestion)
        } else if (kept.length > 0) {
          remainingSuggestions.push({ ...suggestion, widgets: kept, updatedAt: new Date().toISOString() })
        }
      }
      draft.dashboardSuggestions = remainingSuggestions
      return { id, removedWidgets }
    })
  }
}
