import { normalizeReportDraft } from './report-model.js'
import { fail, isObject } from './validation.js'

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
      return report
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
      for (const dashboard of draft.dashboards) {
        const before = dashboard.widgets.length
        dashboard.widgets = dashboard.widgets.filter((widget) => widget.reportId !== id)
        removedWidgets += before - dashboard.widgets.length
        if (before !== dashboard.widgets.length) dashboard.updatedAt = new Date().toISOString()
      }
      return { id, removedWidgets }
    })
  }
}
