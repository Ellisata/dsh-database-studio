import { normalizeDashboardDraft } from './dashboard-model.js'
import { normalizeReportDraft } from './report-model.js'
import {
  buildDashboardTemplate,
  dashboardTemplateErrorMessage,
  readDashboardTemplate,
  templateDashboardDraft,
  templatePlaceholderLabel,
  templateReportDraft,
} from './dashboard-template.js'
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

  /**
   * Export one dashboard as a sanitized, static template JSON: connection
   * placeholders, referenced read-only SQL, layout and theme only. No
   * credentials, connection addresses, usernames or local ids are included.
   */
  async exportTemplate(input) {
    const id = isObject(input) ? input.id : undefined
    if (typeof id !== 'string' || !id) fail('invalid-input', '缺少看板 id。', 400)
    const snapshot = await this.store.read((state) => ({
      dashboard: state.dashboards.find((dashboard) => dashboard.id === id) || null,
      reports: state.reports,
      connections: state.connections,
    }))
    if (!snapshot.dashboard) fail('not-found', '看板不存在，可能已被删除。', 404)
    return buildDashboardTemplate(snapshot)
  }

  /**
   * Import a shared template by binding each connection placeholder to an
   * existing local connection, then creating the referenced reports and the
   * dashboard atomically. Connections are never created or modified here.
   */
  async importTemplate(input) {
    if (!isObject(input)) fail('invalid-input', '导入参数无效。', 400)
    const parsed = readDashboardTemplate(input.template)
    if (!parsed.ok) fail(parsed.code, dashboardTemplateErrorMessage(parsed), 400)
    const { template } = parsed
    const rawMap = isObject(input.connectionMap) ? input.connectionMap : {}
    const connectionMap = new Map()
    for (const [key, value] of Object.entries(rawMap)) {
      if (typeof key === 'string' && key.trim() !== '' && typeof value === 'string' && value.trim() !== '') {
        connectionMap.set(key.trim(), value.trim())
      }
    }
    const nameOverride = typeof input.dashboardName === 'string' ? input.dashboardName.trim() : ''
    return this.store.mutate((draft) => {
      const localByPlaceholder = new Map()
      for (const placeholder of template.connections) {
        const localId = connectionMap.get(placeholder.id)
        if (!localId) {
          fail('template-connection-unmapped', `请为连接占位符选择本机数据连接：${templatePlaceholderLabel(placeholder)}。`, 400)
        }
        const local = draft.connections.find((connection) => connection.id === localId)
        if (!local) {
          fail('not-found', `连接占位符「${templatePlaceholderLabel(placeholder)}」绑定的本机连接不存在，可能已被删除。`, 404)
        }
        if (local.kind !== placeholder.kind) {
          fail(
            'template-connection-kind',
            `连接占位符「${templatePlaceholderLabel(placeholder)}」需要 ${placeholder.kind} 连接，但所选本机连接是 ${local.kind}。`,
            400,
          )
        }
        localByPlaceholder.set(placeholder.id, local)
      }
      const reportIdsByTemplateId = new Map()
      const createdReports = []
      for (const report of template.reports) {
        const connection = localByPlaceholder.get(report.connectionId)
        const normalized = normalizeReportDraft(templateReportDraft(report, connection.id), undefined, draft)
        draft.reports.push(normalized)
        createdReports.push(normalized)
        reportIdsByTemplateId.set(report.id, normalized.id)
      }
      const dashboard = normalizeDashboardDraft(
        templateDashboardDraft(template.dashboard, reportIdsByTemplateId, nameOverride),
        undefined,
        draft,
      )
      draft.dashboards.push(dashboard)
      return { dashboard, reports: createdReports }
    })
  }
}
