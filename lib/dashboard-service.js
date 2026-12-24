import { normalizeDashboardDraft } from './dashboard-model.js'
import { makeId } from './store.js'
import { fail, isObject } from './validation.js'

/** Upper bound on pending AI dashboard suggestions so abandoned runs cannot grow without limit. */
const MAX_DASHBOARD_SUGGESTIONS = 24

/** Layout identity of a suggestion, independent of generated widget ids. */
function suggestionSignature(widgets) {
  if (!Array.isArray(widgets)) return '[]'
  return JSON.stringify(widgets.map((widget) => [
    widget.reportId, widget.x ?? null, widget.y ?? null, widget.w, widget.h,
  ]))
}

/** Persistence and lifecycle operations for dashboards. */
export class DashboardService {
  constructor({ store }) {
    this.store = store
  }

  normalizeDashboardDraft(input, existing, state) {
    return normalizeDashboardDraft(input, existing, state)
  }

  async save(input) {
    if (!isObject(input)) fail('dashboard-invalid', '看板参数无效。', 400)
    return this.store.mutate((draft) => {
      const existing = typeof input.id === 'string' && input.id
        ? draft.dashboards.find((dashboard) => dashboard.id === input.id)
        : undefined
      if (input.id && !existing) fail('not-found', '要编辑的看板不存在，可能已被删除。', 404)
      const dashboard = normalizeDashboardDraft(input, existing, draft)
      if (existing) {
        draft.dashboards[draft.dashboards.findIndex((item) => item.id === existing.id)] = dashboard
      } else {
        draft.dashboards.push(dashboard)
      }
      // Saving a dashboard that matches a pending AI suggestion resolves it.
      const signature = suggestionSignature(dashboard.widgets)
      draft.dashboardSuggestions = draft.dashboardSuggestions.filter((item) => !(
        item.name === dashboard.name && suggestionSignature(item.widgets) === signature
      ))
      return dashboard
    })
  }

  /** Store one AI-suggested dashboard awaiting user confirmation (never a saved dashboard). */
  async propose(input) {
    if (!isObject(input)) fail('dashboard-invalid', '看板参数无效。', 400)
    return this.store.mutate((draft) => {
      const normalized = normalizeDashboardDraft(input, undefined, draft)
      const now = new Date().toISOString()
      const { id: _dashboardId, createdAt: _createdAt, updatedAt: _updatedAt, ...fields } = normalized
      const signature = suggestionSignature(fields.widgets)
      const index = draft.dashboardSuggestions.findIndex((item) => (
        item.name === fields.name && suggestionSignature(item.widgets) === signature
      ))
      const existing = index >= 0 ? draft.dashboardSuggestions[index] : undefined
      const suggestion = {
        ...fields,
        id: existing ? existing.id : makeId('dashboard-suggestion'),
        createdAt: existing ? existing.createdAt : now,
        updatedAt: now,
      }
      if (existing) {
        draft.dashboardSuggestions[index] = suggestion
      } else {
        draft.dashboardSuggestions.push(suggestion)
        while (draft.dashboardSuggestions.length > MAX_DASHBOARD_SUGGESTIONS) draft.dashboardSuggestions.shift()
      }
      return suggestion
    })
  }

  /** Confirm one dashboard suggestion and turn it into a saved dashboard. */
  async acceptSuggestion(input) {
    const id = input && typeof input === 'object' ? input.id : undefined
    if (typeof id !== 'string' || !id) fail('invalid-input', '缺少推荐 id。', 400)
    return this.store.mutate((draft) => {
      const index = draft.dashboardSuggestions.findIndex((item) => item.id === id)
      if (index < 0) fail('not-found', '看板推荐不存在，可能已被处理。', 404)
      const suggestion = draft.dashboardSuggestions[index]
      const dashboard = normalizeDashboardDraft(suggestion, undefined, draft)
      draft.dashboardSuggestions.splice(index, 1)
      draft.dashboards.push(dashboard)
      return dashboard
    })
  }

  /** Discard one dashboard suggestion without saving it. */
  async dismissSuggestion(input) {
    const id = input && typeof input === 'object' ? input.id : undefined
    if (typeof id !== 'string' || !id) fail('invalid-input', '缺少推荐 id。', 400)
    return this.store.mutate((draft) => {
      const index = draft.dashboardSuggestions.findIndex((item) => item.id === id)
      if (index < 0) fail('not-found', '看板推荐不存在，可能已被处理。', 404)
      draft.dashboardSuggestions.splice(index, 1)
      return { id }
    })
  }

  /** Discard every pending dashboard suggestion. */
  async clearSuggestions() {
    return this.store.mutate((draft) => {
      const removed = draft.dashboardSuggestions.length
      draft.dashboardSuggestions = []
      return { removed }
    })
  }

  async delete(input) {
    const id = input && typeof input === 'object' ? input.id : undefined
    if (typeof id !== 'string' || !id) fail('invalid-input', '缺少看板 id。', 400)
    return this.store.mutate((draft) => {
      const index = draft.dashboards.findIndex((dashboard) => dashboard.id === id)
      if (index < 0) fail('not-found', '看板不存在，可能已被删除。', 404)
      draft.dashboards.splice(index, 1)
      return { id, deleted: true }
    })
  }
}
