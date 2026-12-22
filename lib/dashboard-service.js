import { normalizeDashboardDraft } from './dashboard-model.js'
import { fail, isObject } from './validation.js'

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
      return dashboard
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
