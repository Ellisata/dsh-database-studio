/**
 * Dashboard view: selection, editing, layout drag/resize, theme controls and
 * the report palette. Widget data loading and the widget frame live in
 * dashboard-widget.js; pure polling/refresh helpers live in dashboard-logic.js
 * and grid geometry in shared/dashboard-grid.js.
 */

import { RPC_ACTIONS } from '../../shared/rpc-actions.js'
import { filterReports } from '../../shared/report-search.js'
import { DASH_ROW_HEIGHT, DASH_GAP, DASHBOARD_PALETTE_IDS, DASHBOARD_COCKPIT_LABEL_KEYS } from './constants.js'
import { React, h, useState, useEffect, useRef, useMemo, useCallback } from './runtime.js'
import { T, cx, errorMessage } from './utils.js'
import { callApi } from './api.js'
import { confirmDialog, downloadTextFile, onBeforeUnload, sendPromptToCurrentSession } from './host-adapter.js'
import { Icon, GripIcon, Spinner, Banner, EmptyState, Field } from './ui.js'
import { useLeaveGuard } from './use-leave-guard.js'
import { chartTypeLabel } from './report-logic.js'
import { cloneDashboard, dashboardAdvisorPrompt, dashboardRefreshLabel, dashboardTimeRangeLabel, newWidgetForReport } from './dashboard-logic.js'
import { readDashboardTemplate, suggestConnectionMapping } from '../../shared/dashboard-template.js'
import {
  templateChartLabel,
  templateErrorMessage,
  templateFileName,
  templateMappingReady,
  templateThemeLabel,
} from './dashboard-template-logic.js'
import { DashboardWidgetCard } from './dashboard-widget.js'
import { DashboardSuggestionsSection } from './dashboard-suggestions.js'
import { DASHBOARD_ADVISOR_MAX_REPORTS } from '../../shared/dashboard-advisor.js'
import { clampWidgetDimensions, sortWidgetsByPosition, findFreeSlot, insertWidgetInLayout, widgetPlacementForCell, resizeWidgetInLayout, swapWidgetsInLayout, moveWidgetInLayout, moveWidgetToCellInLayout } from '../../shared/dashboard-grid.js'
import {
  DASHBOARD_DEFAULT_ACCENT as DASHBOARD_ACCENT_FALLBACK,
  DASHBOARD_REFRESH_INTERVAL_OPTIONS as DASHBOARD_REFRESH_INTERVALS,
  dashboardAccentInfo,
  normalizeDashboardRefreshInterval,
} from '../../shared/dashboard-policy.js'
import {
  DASHBOARD_DEFAULT_TIME_RANGE,
  DASHBOARD_TIME_RANGE_OPTIONS as DASHBOARD_TIME_RANGES,
  normalizeDashboardTimeRange,
} from '../../shared/time-range.js'

export function CockpitHero({ name, description, connections, t }) {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])
  const source = connections.find((connection) => connection.kind === 'tdengine') || connections[0]
  const sourceLabel = source
    ? `${source.kind === 'tdengine' ? 'TDengine' : source.kind === 'influxdb3' ? 'InfluxDB 3' : source.kind} · ${source.database || '—'}`
    : ''
  const timeText = now.toLocaleTimeString(undefined, { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' })
  const dateText = now.toLocaleDateString(undefined, { year: 'numeric', month: '2-digit', day: '2-digit', weekday: 'short' })
  return h('section', { className: 'tsCockpitHero' },
    h('div', { className: 'tsCockpitHeroMain' },
      h('div', { className: 'tsCockpitKicker' }, 'IOT · COMMAND CENTER'),
      h('h2', { className: 'tsCockpitTitle' }, name),
      description ? h('p', { className: 'tsCockpitSubtitle' }, description) : null,
    ),
    h('div', { className: 'tsCockpitTelemetry' },
      source ? h('div', { className: 'tsCockpitMeta' },
        h('span', { className: 'tsCockpitMetaLabel' }, T(t, 'cockpit.source')),
        h('strong', { className: 'tsCockpitMetaValue' }, sourceLabel),
      ) : null,
      h('div', { className: 'tsCockpitClockWrap' },
        h('span', { className: 'tsCockpitClock' }, timeText),
        h('span', { className: 'tsCockpitDate' }, dateText),
      ),
      h('div', { className: 'tsCockpitLive' },
        h('span', { className: 'tsCockpitPulse', 'aria-hidden': true }),
        h('span', null, T(t, 'cockpit.live')),
      ),
    ),
  )
}

export function DashboardsView({
  data, onRefresh, t, setLeaveGuard, setActiveTab, setPageCockpit, focusDashboardSuggestionsTick,
}) {
  const dashboards = data.dashboards
  const reports = data.reports
  const connections = data.connections
  const dashboardSuggestions = Array.isArray(data.dashboardSuggestions) ? data.dashboardSuggestions : []
  const reportById = useMemo(() => new Map(reports.map((report) => [report.id, report])), [reports])
  const connectionById = useMemo(() => new Map(connections.map((connection) => [connection.id, connection])), [connections])
  const [paletteQuery, setPaletteQuery] = useState('')
  const paletteReports = useMemo(
    () => filterReports(reports, { query: paletteQuery, connectionById }),
    [reports, paletteQuery, connectionById],
  )
  const [selectedId, setSelectedId] = useState(dashboards.length > 0 ? dashboards[0].id : null)
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(null)
  const baselineRef = useRef('')
  const [error, setError] = useState('')
  const [flash, setFlash] = useState('')
  const [saving, setSaving] = useState(false)
  const [newOpen, setNewOpen] = useState(false)
  const [newName, setNewName] = useState('')
  const [newError, setNewError] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [dragInfo, setDragInfo] = useState(null)
  const [dropActive, setDropActive] = useState(false)
  const [dropPreview, setDropPreview] = useState(null)
  const [dropTargetId, setDropTargetId] = useState(null)
  const [refreshNonce, setRefreshNonce] = useState(0)
  const [refreshing, setRefreshing] = useState(false)
  const [viewTimeRange, setViewTimeRange] = useState(null)
  const [advisorOpen, setAdvisorOpen] = useState(false)
  const [advisorReportIds, setAdvisorReportIds] = useState([])
  const [advisorReportSearch, setAdvisorReportSearch] = useState('')
  const [advisorNote, setAdvisorNote] = useState('')
  const [advisorSending, setAdvisorSending] = useState(false)
  const [advisorError, setAdvisorError] = useState('')
  const [suggestionBusy, setSuggestionBusy] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [templateOpen, setTemplateOpen] = useState(false)
  const [templateText, setTemplateText] = useState('')
  const [templateParsed, setTemplateParsed] = useState(null)
  const [templateMapping, setTemplateMapping] = useState({})
  const [templateName, setTemplateName] = useState('')
  const [templateError, setTemplateError] = useState('')
  const [templateImporting, setTemplateImporting] = useState(false)
  const canvasRef = useRef(null)
  const pointerDragRef = useRef(null)
  const refreshInFlightRef = useRef(false)
  const current = dashboards.find((dashboard) => dashboard.id === selectedId) || null
  const currentRefreshInterval = current
    ? normalizeDashboardRefreshInterval(current.refreshIntervalSec)
    : 0
  const configuredTimeRange = current
    ? normalizeDashboardTimeRange(current.timeRange)
    : DASHBOARD_DEFAULT_TIME_RANGE
  // Editing previews the draft range; viewing starts from the saved range and
  // allows a temporary switch that is never persisted.
  const activeTimeRange = editing && draft
    ? normalizeDashboardTimeRange(draft.timeRange)
    : normalizeDashboardTimeRange(viewTimeRange ?? configuredTimeRange)
  const themeSource = editing && draft ? draft : current
  const activeTheme = themeSource && themeSource.theme ? themeSource.theme : 'classic'
  const customTheme = activeTheme === 'custom'
  const themeOptions = data.themeOptions && typeof data.themeOptions === 'object' ? data.themeOptions : {}
  const cockpitThemeIds = Array.isArray(themeOptions.cockpitThemes) ? themeOptions.cockpitThemes : ['cockpit']
  const cockpitTheme = cockpitThemeIds.includes(activeTheme)
  const themePaletteOptions = themeOptions.palettes && typeof themeOptions.palettes === 'object' ? themeOptions.palettes : {}
  const themePresetOptions = themeOptions.presets && typeof themeOptions.presets === 'object' ? themeOptions.presets : {}
  const themePresetIds = Object.keys(themePresetOptions)
  const presetCandidate = Object.prototype.hasOwnProperty.call(themePresetOptions, activeTheme)
    ? themePresetOptions[activeTheme] : null
  const activeThemePreset = presetCandidate && typeof presetCandidate === 'object' && !Array.isArray(presetCandidate)
    ? presetCandidate : null
  const tintedTheme = customTheme || Boolean(activeThemePreset)
  const themeAccentFallback = typeof themeOptions.defaultAccent === 'string'
    ? themeOptions.defaultAccent
    : DASHBOARD_ACCENT_FALLBACK
  const activePaletteId = DASHBOARD_PALETTE_IDS.includes(themeSource && themeSource.themePalette)
    ? themeSource.themePalette
    : 'balanced'
  const activePaletteColors = Array.isArray(themePaletteOptions[activePaletteId])
    ? themePaletteOptions[activePaletteId]
    : []
  const activeAccentInfo = dashboardAccentInfo(themeSource && themeSource.themeAccent, themeAccentFallback)
  const styledPaletteColors = activeThemePreset && Array.isArray(themePaletteOptions[activeThemePreset.palette])
    ? themePaletteOptions[activeThemePreset.palette] : activePaletteColors
  const styledAccentColor = activeThemePreset && typeof activeThemePreset.accent === 'string'
    ? dashboardAccentInfo(activeThemePreset.accent, themeAccentFallback).color : activeAccentInfo.color
  const themeCanvasStyle = tintedTheme
    ? {
      '--ts-ui-brand-primary': styledAccentColor,
      ...styledPaletteColors.slice(0, 8).reduce((style, color, index) => {
        style[`--ts-series-${index + 1}`] = color
        return style
      }, {}),
    }
    : undefined
  const dirty = useMemo(
    () => editing && draft !== null && JSON.stringify(draft) !== baselineRef.current,
    [editing, draft],
  )
  const renderedWidgets = sortWidgetsByPosition(
    editing ? (draft ? draft.widgets : []) : (current ? current.widgets : []),
  )

  useLeaveGuard(setLeaveGuard, editing && dirty, T(t, 'dash.unsavedConfirm'))
  useEffect(() => {
    setPageCockpit(cockpitTheme ? activeTheme : false)
  }, [activeTheme, cockpitTheme, setPageCockpit])
  useEffect(() => () => { setPageCockpit(false) }, [setPageCockpit])

  useEffect(() => {
    if (selectedId && dashboards.some((dashboard) => dashboard.id === selectedId)) return
    setSelectedId(dashboards.length > 0 ? dashboards[0].id : null)
    setEditing(false)
    setDraft(null)
    setConfirmDelete(false)
    setError('')
  }, [dashboards, selectedId])

  useEffect(() => {
    if (editing) return
    const next = current ? cloneDashboard(current) : null
    baselineRef.current = next ? JSON.stringify(next) : ''
    setDraft(next)
  }, [editing, current ? current.id : '', current ? current.updatedAt : ''])

  useEffect(() => {
    setViewTimeRange(null)
  }, [current ? current.id : '', current ? current.updatedAt : ''])

  useEffect(() => {
    if (!editing || !dirty) return undefined
    return onBeforeUnload((event) => {
      event.preventDefault()
      event.returnValue = ''
    })
  }, [editing, dirty])

  useEffect(() => {
    if (!flash) return undefined
    const timer = setTimeout(() => setFlash(''), 6000)
    return () => clearTimeout(timer)
  }, [flash])

  const clearDrag = useCallback(() => {
    setDragInfo(null)
    setDropActive(false)
    setDropPreview(null)
    setDropTargetId(null)
  }, [])

  const startEdit = () => {
    if (!current) return
    const next = cloneDashboard(current)
    baselineRef.current = JSON.stringify(next)
    setDraft(next)
    setEditing(true)
    setConfirmDelete(false)
    setError('')
    setFlash('')
  }
  const cancelEdit = () => {
    if (dirty && !confirmDialog(T(t, 'dash.unsavedConfirm'))) return
    setEditing(false)
    setError('')
    setConfirmDelete(false)
    clearDrag()
  }
  const selectDashboard = (id) => {
    if (id === selectedId) return
    if (editing && dirty && !confirmDialog(T(t, 'dash.unsavedConfirm'))) return
    clearDrag()
    setEditing(false)
    setError('')
    setConfirmDelete(false)
    setFlash('')
    setSelectedId(id)
  }
  const saveEdit = async () => {
    if (!draft) return
    if (!draft.name.trim()) {
      setError(T(t, 'dash.validation.name'))
      return
    }
    setSaving(true)
    setError('')
    try {
      const saved = await callApi(RPC_ACTIONS.DASHBOARDS_SAVE, {
        id: draft.id,
        name: draft.name.trim(),
        description: draft.description || '',
        theme: draft.theme || 'classic',
        themeAccent: draft.themeAccent || themeAccentFallback,
        themePalette: activePaletteId,
        refreshIntervalSec: normalizeDashboardRefreshInterval(draft.refreshIntervalSec),
        timeRange: normalizeDashboardTimeRange(draft.timeRange),
        widgets: draft.widgets.map(({ id, reportId, x, y, w, h }) => ({ id, reportId, x, y, w, h })),
      })
      await onRefresh()
      setEditing(false)
      setFlash(T(t, 'dash.savedMessage', { name: saved.name }))
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }
  const createDashboard = async (event) => {
    if (event && event.preventDefault) event.preventDefault()
    const name = newName.trim()
    if (!name) {
      setNewError(T(t, 'dash.validation.name'))
      return
    }
    setNewError('')
    try {
      const saved = await callApi(RPC_ACTIONS.DASHBOARDS_SAVE, { name, description: '', widgets: [] })
      await onRefresh()
      setSelectedId(saved.id)
      const next = cloneDashboard(saved)
      baselineRef.current = JSON.stringify(next)
      setDraft(next)
      setEditing(true)
      setNewOpen(false)
      setNewName('')
      setFlash(T(t, 'dash.createdMessage', { name: saved.name }))
    } catch (err) {
      setNewError(errorMessage(err))
    }
  }
  const removeDashboard = async () => {
    if (!current) return
    setError('')
    try {
      await callApi(RPC_ACTIONS.DASHBOARDS_DELETE, { id: current.id })
      setConfirmDelete(false)
      setEditing(false)
      setFlash(T(t, 'dash.deletedMessage'))
      await onRefresh().catch(() => {})
    } catch (err) {
      setConfirmDelete(false)
      setError(errorMessage(err))
    }
  }
  const refreshAll = async () => {
    if (refreshInFlightRef.current) return
    refreshInFlightRef.current = true
    setRefreshing(true)
    setError('')
    try {
      await onRefresh()
      setRefreshNonce((value) => value + 1)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      refreshInFlightRef.current = false
      setRefreshing(false)
    }
  }
  const acceptDashboardSuggestion = async (suggestion) => {
    if (suggestionBusy) return
    setSuggestionBusy(true)
    setError('')
    setFlash('')
    try {
      const saved = await callApi(RPC_ACTIONS.DASHBOARD_SUGGESTIONS_ACCEPT, { id: suggestion.id })
      await onRefresh().catch(() => {})
      if (saved && saved.id) setSelectedId(saved.id)
      setFlash(T(t, 'dash.suggestions.accepted', { name: saved ? saved.name : suggestion.name }))
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSuggestionBusy(false)
    }
  }
  const dismissDashboardSuggestion = async (suggestion) => {
    if (suggestionBusy) return
    setSuggestionBusy(true)
    setError('')
    setFlash('')
    try {
      await callApi(RPC_ACTIONS.DASHBOARD_SUGGESTIONS_DISMISS, { id: suggestion.id })
      await onRefresh().catch(() => {})
      setFlash(T(t, 'dash.suggestions.dismissed'))
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSuggestionBusy(false)
    }
  }
  const clearDashboardSuggestions = async () => {
    if (suggestionBusy) return
    if (!confirmDialog(T(t, 'dash.suggestions.clearConfirm', { count: dashboardSuggestions.length }))) return
    setSuggestionBusy(true)
    setError('')
    setFlash('')
    try {
      const result = await callApi(RPC_ACTIONS.DASHBOARD_SUGGESTIONS_CLEAR, {})
      await onRefresh().catch(() => {})
      setFlash(T(t, 'dash.suggestions.cleared', { count: result ? result.removed : dashboardSuggestions.length }))
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSuggestionBusy(false)
    }
  }
  const openAdvisor = () => {
    setAdvisorOpen(true)
    setAdvisorReportIds([])
    setAdvisorReportSearch('')
    setAdvisorNote('')
    setAdvisorError('')
    setFlash('')
    setError('')
  }
  const closeAdvisor = () => {
    if (advisorSending) return
    setAdvisorOpen(false)
    setAdvisorError('')
  }
  const toggleAdvisorReport = (reportId) => {
    setAdvisorReportIds((previous) => {
      if (previous.includes(reportId)) return previous.filter((item) => item !== reportId)
      if (previous.length >= DASHBOARD_ADVISOR_MAX_REPORTS) return previous
      return [...previous, reportId]
    })
  }
  const submitAdvisor = async (event) => {
    if (event && event.preventDefault) event.preventDefault()
    if (advisorSending) return
    if (reports.length === 0) {
      setAdvisorError(T(t, 'dash.advisor.noReports'))
      return
    }
    setAdvisorSending(true)
    setAdvisorError('')
    try {
      const result = await sendPromptToCurrentSession(
        dashboardAdvisorPrompt(reports, advisorReportIds, advisorNote, t),
      )
      if (result.ok) {
        setAdvisorOpen(false)
        setAdvisorReportIds([])
        setAdvisorNote('')
        setFlash(T(t, 'dash.advisor.sent'))
      } else if (result.reason === 'no-session') {
        const detail = typeof result.detail === 'string' && result.detail !== ''
          ? ` ${T(t, 'dash.advisor.detail', { detail: result.detail })}`
          : ''
        setAdvisorError(`${T(t, 'dash.advisor.noSession')}${detail}`)
      } else if (result.reason === 'failed') {
        setAdvisorError(T(t, 'dash.advisor.failed', { message: result.message || '' }))
      } else {
        setAdvisorError(T(t, 'dash.advisor.unavailable'))
      }
    } finally {
      setAdvisorSending(false)
    }
  }
  const openTemplateImport = () => {
    setTemplateOpen(true)
    setTemplateText('')
    setTemplateParsed(null)
    setTemplateMapping({})
    setTemplateName('')
    setTemplateError('')
    setFlash('')
    setError('')
    setNewOpen(false)
  }
  const closeTemplateImport = () => {
    if (templateImporting) return
    setTemplateOpen(false)
    setTemplateParsed(null)
    setTemplateError('')
  }
  const previewTemplate = () => {
    const result = readDashboardTemplate(templateText)
    if (!result.ok) {
      setTemplateParsed(null)
      setTemplateError(templateErrorMessage(t, result.code))
      return
    }
    setTemplateParsed(result.template)
    setTemplateName(result.template.dashboard.name || '')
    setTemplateMapping(suggestConnectionMapping(result.template.connections, connections))
    setTemplateError('')
  }
  const onTemplateTextChange = (value) => {
    setTemplateText(value)
    setTemplateParsed(null)
    setTemplateError('')
  }
  const readTemplateFile = async (event) => {
    const input = event && event.target ? event.target : null
    const file = input && input.files ? input.files[0] : null
    if (!file) return
    try {
      const text = typeof file.text === 'function' ? await file.text() : ''
      setTemplateText(text)
      setTemplateParsed(null)
      setTemplateError('')
    } catch (err) {
      setTemplateError(errorMessage(err))
    } finally {
      if (input) input.value = ''
    }
  }
  const updateTemplateMapping = (placeholderId, connectionId) => {
    setTemplateMapping((previous) => ({ ...previous, [placeholderId]: connectionId }))
    setTemplateError('')
  }
  const importTemplate = async (event) => {
    if (event && event.preventDefault) event.preventDefault()
    if (!templateParsed || templateImporting) return
    if (!templateMappingReady(templateParsed, templateMapping)) {
      setTemplateError(T(t, 'dash.template.unmapped'))
      return
    }
    setTemplateImporting(true)
    setTemplateError('')
    try {
      const result = await callApi(RPC_ACTIONS.DASHBOARDS_IMPORT, {
        template: templateParsed,
        connectionMap: templateMapping,
        dashboardName: templateName.trim() || undefined,
      })
      await onRefresh().catch(() => {})
      if (result && result.dashboard && result.dashboard.id) setSelectedId(result.dashboard.id)
      setTemplateOpen(false)
      setTemplateParsed(null)
      setTemplateText('')
      setTemplateMapping({})
      setTemplateName('')
      setFlash(T(t, 'dash.template.importDone', {
        name: result && result.dashboard ? result.dashboard.name : templateParsed.dashboard.name,
        reports: result && Array.isArray(result.reports) ? result.reports.length : templateParsed.reports.length,
      }))
    } catch (err) {
      setTemplateError(errorMessage(err))
    } finally {
      setTemplateImporting(false)
    }
  }
  const exportTemplate = async () => {
    if (!current || exporting) return
    setExporting(true)
    setError('')
    setFlash('')
    try {
      const template = await callApi(RPC_ACTIONS.DASHBOARDS_EXPORT, { id: current.id })
      const name = template && template.dashboard ? template.dashboard.name : current.name
      const filename = templateFileName(name)
      if (!downloadTextFile(filename, JSON.stringify(template, null, 2))) {
        setError(T(t, 'dash.template.exportUnavailable'))
        return
      }
      setFlash(T(t, 'dash.template.exported', { name, file: filename }))
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setExporting(false)
    }
  }
  const updateDraft = (mutator) => {
    setDraft((previous) => {
      if (!previous) return previous
      return typeof mutator === 'function' ? mutator(previous) : { ...previous, ...mutator }
    })
    setError('')
  }
  const addReport = (reportId, preferred) => {
    if (!editing) return
    const report = reportById.get(reportId)
    if (!report) return
    const widget = newWidgetForReport(report)
    updateDraft((previous) => {
      const widgets = insertWidgetInLayout(previous.widgets, widget, preferred)
      return widgets === previous.widgets ? previous : { ...previous, widgets }
    })
  }
  const removeWidget = (id) => {
    updateDraft((previous) => ({ ...previous, widgets: previous.widgets.filter((widget) => widget.id !== id) }))
  }
  const resizeWidget = (id, w, h) => {
    updateDraft((previous) => {
      const widget = previous.widgets.find((item) => item.id === id)
      if (!widget) return previous
      const report = reportById.get(widget.reportId)
      const size = clampWidgetDimensions(w, h, report ? report.chartType : 'line')
      const widgets = resizeWidgetInLayout(previous.widgets, id, size.w, size.h)
      return widgets === previous.widgets ? previous : { ...previous, widgets }
    })
  }
  const swapWidgets = (sourceId, targetId) => {
    if (!sourceId || !targetId || sourceId === targetId) return
    updateDraft((previous) => {
      const widgets = swapWidgetsInLayout(previous.widgets, sourceId, targetId)
      return widgets === previous.widgets ? previous : { ...previous, widgets }
    })
  }
  const moveWidget = (id, delta) => {
    updateDraft((previous) => {
      const widgets = moveWidgetInLayout(previous.widgets, id, delta)
      return widgets === previous.widgets ? previous : { ...previous, widgets }
    })
  }
  const moveWidgetToCell = (id, cell) => {
    if (!id || !cell) return
    updateDraft((previous) => {
      const widgets = moveWidgetToCellInLayout(previous.widgets, id, cell)
      return widgets === previous.widgets ? previous : { ...previous, widgets }
    })
  }
  const beginDrag = (info) => {
    setDragInfo(info)
    setDropPreview(null)
    setDropTargetId(null)
    setDropActive(false)
    setError('')
  }
  const measureGrid = () => {
    const grid = canvasRef.current ? canvasRef.current.querySelector('.tsDashGrid') : null
    if (!grid) return null
    const rect = grid.getBoundingClientRect()
    // The editing canvas stretches to the palette height; a drop far below the
    // existing widgets snaps to the row just after them instead of spawning a
    // widget at an arbitrary deep grid row.
    const contentRows = renderedWidgets.reduce(
      (max, widget) => Math.max(max, (Number(widget.y) || 0) + (Number(widget.h) || 0)), 0)
    return { rect, contentRows }
  }
  const computeGridCell = (clientX, clientY, measured = null) => {
    const geometry = measured || measureGrid()
    if (!geometry) return { x: 0, y: 0 }
    const { rect, contentRows } = geometry
    const columnStep = Math.max(1, (rect.width + DASH_GAP) / 12)
    const rowStep = DASH_ROW_HEIGHT + DASH_GAP
    const rawY = Math.max(0, Math.floor((clientY - rect.top) / rowStep))
    return {
      x: Math.max(0, Math.min(11, Math.floor((clientX - rect.left) / columnStep))),
      y: Math.min(rawY, contentRows),
    }
  }
  const pointInGrid = (clientX, clientY, measured = null) => {
    const geometry = measured || measureGrid()
    if (!geometry) return false
    const rect = geometry.rect
    return clientX >= rect.left && clientX <= rect.right && clientY >= rect.top && clientY <= rect.bottom
  }
  const snapshotWidgetRects = () => {
    const canvas = canvasRef.current
    if (!canvas) return []
    return Array.from(canvas.querySelectorAll('[data-widget-id]')).map((item) => ({
      id: item.getAttribute('data-widget-id'),
      rect: item.getBoundingClientRect(),
    }))
  }
  const widgetTargetFromRects = (rects, clientX, clientY, sourceId) => {
    for (const item of rects) {
      if (!item.id || item.id === sourceId) continue
      const rect = item.rect
      if (clientX >= rect.left && clientX <= rect.right && clientY >= rect.top && clientY <= rect.bottom) return item.id
    }
    return null
  }
  const computeWidgetDropTarget = (clientX, clientY, sourceId, rects = null) => {
    const snapshot = rects || snapshotWidgetRects()
    return widgetTargetFromRects(snapshot, clientX, clientY, sourceId)
  }
  const onCanvasDragOver = (event) => {
    if (!editing || !dragInfo || dragInfo.kind !== 'report') return
    event.preventDefault()
    event.dataTransfer.dropEffect = 'copy'
    if (dropTargetId !== null) setDropTargetId(null)
    if (!dropActive) setDropActive(true)
    const report = reportById.get(dragInfo.id)
    if (!report) return
    const size = clampWidgetDimensions(undefined, undefined, report.chartType)
    const spot = findFreeSlot(renderedWidgets, size.w, size.h, computeGridCell(event.clientX, event.clientY))
    if (!spot) return
    const nextPreview = { x: spot.x, y: spot.y, w: size.w, h: size.h }
    if (!dropPreview || dropPreview.x !== nextPreview.x || dropPreview.y !== nextPreview.y
      || dropPreview.w !== nextPreview.w || dropPreview.h !== nextPreview.h) {
      setDropPreview(nextPreview)
    }
  }
  const onCanvasDrop = (event) => {
    if (!editing || !dragInfo || dragInfo.kind !== 'report') return
    event.preventDefault()
    addReport(dragInfo.id, computeGridCell(event.clientX, event.clientY))
    clearDrag()
  }
  const releaseWidgetPointerCapture = (pointerId) => {
    const canvas = canvasRef.current
    if (!canvas || typeof canvas.hasPointerCapture !== 'function' || !canvas.hasPointerCapture(pointerId)) return
    try { canvas.releasePointerCapture(pointerId) } catch { /* optional */ }
  }
  const beginWidgetPointerDrag = (widgetId, event) => {
    if (!editing || pointerDragRef.current) return
    if (event.pointerType === 'mouse' && event.button !== 0) return
    if (event.target && typeof event.target.closest === 'function'
      && event.target.closest('button, input, textarea, select, a')) return
    pointerDragRef.current = {
      id: widgetId, pointerId: event.pointerId,
      startX: event.clientX, startY: event.clientY, active: false, rects: null, grid: null,
    }
    const canvas = canvasRef.current
    if (canvas && canvas.setPointerCapture) {
      try { canvas.setPointerCapture(event.pointerId) } catch { /* pointer capture is optional */ }
    }
    event.preventDefault()
  }
  const onCanvasPointerMove = (event) => {
    const pointer = pointerDragRef.current
    if (!pointer || pointer.pointerId !== event.pointerId) return
    if (!pointer.active) {
      if (Math.hypot(event.clientX - pointer.startX, event.clientY - pointer.startY) < 5) return
      pointer.active = true
      // Layout does not change during a pointer drag, so measure the grid and
      // widget rects once instead of forcing a rect read on each pointermove.
      pointer.rects = snapshotWidgetRects()
      pointer.grid = measureGrid()
      setDragInfo({ kind: 'widget', id: pointer.id })
      setDropPreview(null)
      setDropTargetId(null)
      setDropActive(false)
      setError('')
    }
    event.preventDefault()
    const targetId = computeWidgetDropTarget(event.clientX, event.clientY, pointer.id, pointer.rects)
    if (targetId !== dropTargetId) setDropTargetId(targetId)
    const nextPreview = !targetId && pointInGrid(event.clientX, event.clientY, pointer.grid)
      ? widgetPlacementForCell(renderedWidgets, pointer.id, computeGridCell(event.clientX, event.clientY, pointer.grid))
      : null
    if (!dropPreview !== !nextPreview || (dropPreview && nextPreview
      && (dropPreview.x !== nextPreview.x || dropPreview.y !== nextPreview.y
        || dropPreview.w !== nextPreview.w || dropPreview.h !== nextPreview.h))) {
      setDropPreview(nextPreview)
    }
    const active = Boolean(targetId || nextPreview)
    if (active !== dropActive) setDropActive(active)
  }
  const finishWidgetPointerDrag = (event, cancelled) => {
    const pointer = pointerDragRef.current
    if (!pointer || pointer.pointerId !== event.pointerId) return
    pointerDragRef.current = null
    releaseWidgetPointerCapture(event.pointerId)
    if (!pointer.active) return
    if (event.cancelable) event.preventDefault()
    const targetId = cancelled ? null : computeWidgetDropTarget(event.clientX, event.clientY, pointer.id, pointer.rects)
    if (targetId) swapWidgets(pointer.id, targetId)
    else if (!cancelled && pointInGrid(event.clientX, event.clientY, pointer.grid)) {
      moveWidgetToCell(pointer.id, computeGridCell(event.clientX, event.clientY, pointer.grid))
    }
    clearDrag()
  }
  const onCanvasLostPointerCapture = (event) => {
    const pointer = pointerDragRef.current
    if (!pointer || pointer.pointerId !== event.pointerId) return
    pointerDragRef.current = null
    if (pointer.active) clearDrag()
  }

  const newForm = newOpen
    ? h('form', { className: 'tsNewDashForm', onSubmit: createDashboard, noValidate: true },
      h('label', { htmlFor: 'ts-new-dashboard', className: 'ts-srOnly' }, T(t, 'dash.newNamePlaceholder')),
      h('input', {
        id: 'ts-new-dashboard', className: 'ts-input', type: 'text', value: newName, maxLength: 100,
        placeholder: T(t, 'dash.newNamePlaceholder'), autoFocus: true,
        onChange: (event) => { setNewName(event.target.value); setNewError('') },
      }),
      h('button', { type: 'submit', className: 'ts-btn ts-btnPrimary' }, h(Icon, { name: 'plus', size: 14 }), T(t, 'dash.create')),
      h('button', { type: 'button', className: 'ts-btn', onClick: () => { setNewOpen(false); setNewName(''); setNewError('') } }, T(t, 'cancel')),
      newError ? h('div', { className: 'tsNewDashError', role: 'alert' }, newError) : null,
    )
    : null

  const advisorReportQuery = advisorOpen ? advisorReportSearch.trim().toLowerCase() : ''
  const visibleAdvisorReports = !advisorOpen || advisorReportQuery === ''
    ? reports
    : reports.filter((report) => (
      report.name.toLowerCase().includes(advisorReportQuery)
      || String(report.description || '').toLowerCase().includes(advisorReportQuery)
    ))
  const advisorReportLimitReached = advisorReportIds.length >= DASHBOARD_ADVISOR_MAX_REPORTS
  const advisorForm = advisorOpen
    ? h('form', { className: 'tsAdvisorBar', onSubmit: submitAdvisor },
      h('div', { className: 'tsAdvisorHead' },
        h('strong', null, T(t, 'dash.advisor.title')),
        h('span', { className: 'ts-help' }, T(t, 'dash.advisor.desc'))),
      advisorError ? h(Banner, { variant: 'error', onClose: () => setAdvisorError(''), closeLabel: T(t, 'common.close') }, advisorError) : null,
      reports.length === 0
        ? h('p', { className: 'ts-help tsDangerText' }, T(t, 'dash.advisor.noReports'))
        : h('div', { className: 'tsAdvisorTables' },
          h('div', { className: 'tsAdvisorTablesHead' },
            h('div', { className: 'ts-label' }, T(t, 'dash.advisor.reports')),
            advisorReportIds.length > 0
              ? h('span', { className: 'tsAdvisorTablesCount' }, T(t, 'dash.advisor.reportsSelected', { count: advisorReportIds.length }))
              : null,
            advisorReportIds.length > 0
              ? h('button', {
                type: 'button', className: 'ts-btn ts-btnSmall',
                onClick: () => setAdvisorReportIds([]), disabled: advisorSending,
              }, T(t, 'dash.advisor.reportsClear'))
              : null),
          h('p', { className: 'ts-help' }, T(t, 'dash.advisor.reportsHelp', { max: DASHBOARD_ADVISOR_MAX_REPORTS })),
          reports.length > DASHBOARD_ADVISOR_MAX_REPORTS
            ? h('input', {
              type: 'search', className: 'ts-input tsAdvisorTablesSearch',
              value: advisorReportSearch, disabled: advisorSending,
              placeholder: T(t, 'dash.advisor.reportsSearch'),
              'aria-label': T(t, 'dash.advisor.reportsSearch'),
              onChange: (event) => setAdvisorReportSearch(event.target.value),
            })
            : null,
          h('div', {
            className: 'ts-checkGrid tsAdvisorTablesGrid',
            role: 'group', 'aria-label': T(t, 'dash.advisor.reports'),
          },
          visibleAdvisorReports.length === 0
            ? h('p', { className: 'ts-help' }, T(t, 'dash.advisor.reportsNoMatch'))
            : visibleAdvisorReports.map((report) => {
              const checked = advisorReportIds.includes(report.id)
              const disabled = advisorSending || (!checked && advisorReportLimitReached)
              return h('label', {
                key: report.id,
                className: cx('ts-checkPill', checked && 'ts-checkPillOn', !checked && advisorReportLimitReached && 'ts-checkPillDisabled'),
                title: report.name,
              },
              h('input', { type: 'checkbox', checked, disabled, onChange: () => toggleAdvisorReport(report.id) }),
              h('span', null, report.name))
            })),
        ),
      h('div', { className: 'tsAdvisorFields' },
        h(Field, { label: T(t, 'dash.advisor.note'), htmlFor: 'ts-dash-advisor-note' },
          h('input', {
            id: 'ts-dash-advisor-note', className: 'ts-input', type: 'text', value: advisorNote, maxLength: 200,
            disabled: advisorSending,
            placeholder: T(t, 'dash.advisor.notePlaceholder'),
            onChange: (event) => setAdvisorNote(event.target.value),
          }))),
      h('div', { className: 'tsAdvisorActions' },
        h('button', { type: 'button', className: 'ts-btn', onClick: closeAdvisor, disabled: advisorSending },
          T(t, 'cancel')),
        h('button', { type: 'submit', className: 'ts-btn ts-btnPrimary', disabled: advisorSending || reports.length === 0 },
          advisorSending ? h(Spinner) : h(Icon, { name: 'spark', size: 14 }),
          T(t, advisorSending ? 'dash.advisor.sending' : 'dash.advisor.send'))),
    )
    : null

  const suggestionsSection = !editing && dashboardSuggestions.length > 0
    ? h(DashboardSuggestionsSection, {
      suggestions: dashboardSuggestions,
      reportById,
      t,
      busy: suggestionBusy,
      onAccept: acceptDashboardSuggestion,
      onDismiss: dismissDashboardSuggestion,
      onClear: clearDashboardSuggestions,
      focusTick: focusDashboardSuggestionsTick,
    })
    : null

  const templatePlaceholders = templateParsed ? templateParsed.connections : []
  const templateBar = templateOpen
    ? h('form', { className: 'tsTemplateBar', onSubmit: importTemplate },
      h('div', { className: 'tsTemplateHead' },
        h('strong', null, T(t, 'dash.template.importTitle')),
        h('span', { className: 'ts-help' }, T(t, 'dash.template.importDesc'))),
      templateError
        ? h(Banner, { variant: 'error', onClose: () => setTemplateError(''), closeLabel: T(t, 'common.close') }, templateError)
        : null,
      h('div', { className: 'tsTemplateInputArea' },
        h('label', { className: 'ts-label', htmlFor: 'ts-template-json' }, T(t, 'dash.template.pasteLabel')),
        h('textarea', {
          id: 'ts-template-json', className: 'ts-input ts-textarea tsTemplateTextarea',
          value: templateText, spellCheck: false, disabled: templateImporting,
          placeholder: T(t, 'dash.template.pastePlaceholder'),
          onChange: (event) => onTemplateTextChange(event.target.value),
        }),
      ),
      h('div', { className: 'tsTemplateFileRow' },
        h('label', { className: 'ts-btn', htmlFor: 'ts-template-file' },
          h(Icon, { name: 'upload', size: 14 }), T(t, 'dash.template.chooseFile')),
        h('input', {
          id: 'ts-template-file', type: 'file', accept: '.json,application/json',
          className: 'ts-srOnly', disabled: templateImporting, onChange: readTemplateFile,
        }),
        h('button', {
          type: 'button', className: 'ts-btn',
          disabled: templateImporting || templateText.trim() === '',
          onClick: previewTemplate,
        }, h(Icon, { name: 'eye', size: 14 }), T(t, 'dash.template.preview')),
      ),
      templateParsed
        ? h('div', { className: 'tsTemplatePreview' },
          h('div', { className: 'tsTemplatePreviewHead' },
            h('strong', null, T(t, 'dash.template.previewTitle')),
            h('span', { className: 'tsTemplateSummary' }, T(t, 'dash.template.summary', {
              reports: templateParsed.reports.length,
              widgets: templateParsed.dashboard.widgets.length,
              theme: templateThemeLabel(t, templateParsed.dashboard.theme),
            }))),
          h(Field, { label: T(t, 'dash.template.dashboardName'), htmlFor: 'ts-template-name' },
            h('input', {
              id: 'ts-template-name', className: 'ts-input', type: 'text',
              value: templateName, maxLength: 100, disabled: templateImporting,
              onChange: (event) => { setTemplateName(event.target.value); setTemplateError('') },
            })),
          h('p', { className: 'ts-help' }, T(t, 'dash.template.timeRange', {
            range: dashboardTimeRangeLabel(t, templateParsed.dashboard.timeRange),
          })),
          h('div', { className: 'tsTemplateSection' },
            h('h4', { className: 'tsTemplateSectionTitle' }, T(t, 'dash.template.connectionsTitle')),
            h('p', { className: 'ts-help' }, T(t, 'dash.template.connectionsHelp')),
            templatePlaceholders.length === 0
              ? h('p', { className: 'ts-help' }, T(t, 'dash.template.noConnections'))
              : h('div', { className: 'tsTemplateConnList' }, templatePlaceholders.map((placeholder) => {
                const candidates = connections.filter((connection) => connection.kind === placeholder.kind)
                const selected = templateMapping[placeholder.id] || ''
                const meta = [placeholder.kind, placeholder.database, placeholder.superTable].filter(Boolean).join(' · ')
                return h('div', { key: placeholder.id, className: 'tsTemplateConnRow' },
                  h('div', { className: 'tsTemplateConnInfo' },
                    h('strong', null, placeholder.name || placeholder.id),
                    h('span', { className: 'tsTemplateConnMeta' }, meta)),
                  candidates.length === 0
                    ? h('span', { className: 'ts-help tsDangerText' },
                      T(t, 'dash.template.noConnectionKind', { kind: placeholder.kind }))
                    : h('select', {
                      className: 'ts-input ts-select tsTemplateConnSelect',
                      value: selected, disabled: templateImporting,
                      'aria-label': T(t, 'dash.template.selectConnectionAria', { name: placeholder.name || placeholder.id }),
                      onChange: (event) => updateTemplateMapping(placeholder.id, event.target.value),
                    },
                    h('option', { value: '' }, T(t, 'dash.template.selectConnection')),
                    candidates.map((connection) => h('option', { key: connection.id, value: connection.id },
                      `${connection.name} · ${connection.database}${connection.superTable ? ` · ${connection.superTable}` : ''}`))),
                )
              })),
          ),
          h('div', { className: 'tsTemplateSection' },
            h('h4', { className: 'tsTemplateSectionTitle' }, T(t, 'dash.template.reportsTitle')),
            templateParsed.reports.length === 0
              ? h('p', { className: 'ts-help' }, T(t, 'dash.template.noReports'))
              : h('div', { className: 'tsTemplateReportList' }, templateParsed.reports.map((report) => {
                const placeholder = templatePlaceholders.find((item) => item.id === report.connectionId)
                return h('article', { key: report.id, className: 'tsTemplateReport' },
                  h('div', { className: 'tsTemplateReportHead' },
                    h('strong', null, report.name || T(t, 'dash.template.untitledReport')),
                    h('span', { className: 'tsTemplateReportMeta' }, templateChartLabel(t, report.chartType)),
                    placeholder
                      ? h('span', { className: 'tsTemplateReportMeta' }, placeholder.name || placeholder.id)
                      : null),
                  h('pre', { className: 'tsTemplateSql' }, report.sql || ''))
              })),
          ),
          h('p', { className: 'ts-help' }, T(t, 'dash.template.readOnlyNote')),
        )
        : null,
      h('div', { className: 'tsAdvisorActions' },
        h('button', { type: 'button', className: 'ts-btn', onClick: closeTemplateImport, disabled: templateImporting },
          T(t, 'cancel')),
        h('button', {
          type: 'submit', className: 'ts-btn ts-btnPrimary',
          disabled: templateImporting || !templateParsed || !templateMappingReady(templateParsed, templateMapping),
        },
        templateImporting ? h(Spinner) : h(Icon, { name: 'check', size: 14 }),
        T(t, templateImporting ? 'dash.template.importing' : 'dash.template.importAction')),
      ),
    )
    : null

  const header = h('div', { className: 'tsSectionHead' },
    h('div', null,
      h('h2', { className: 'tsSectionTitle' }, T(t, 'dash.title')),
      h('p', { className: 'tsSectionSub' }, T(t, 'dash.subtitle')),
    ),
    !editing && !newOpen
      ? h('div', { className: 'tsHeadActions' },
        h('button', {
          type: 'button', className: 'ts-btn', onClick: openTemplateImport,
          disabled: templateImporting, 'aria-expanded': templateOpen,
          title: T(t, 'dash.template.importHint'),
        }, h(Icon, { name: 'upload', size: 14 }), T(t, 'dash.template.import')),
        current
          ? h('button', {
            type: 'button', className: 'ts-btn', onClick: exportTemplate,
            disabled: exporting || saving, title: T(t, 'dash.template.exportHint'),
          }, exporting ? h(Spinner) : h(Icon, { name: 'download', size: 14 }),
          T(t, exporting ? 'dash.template.exporting' : 'dash.template.export'))
          : null,
        h('button', {
          type: 'button', className: 'ts-btn', onClick: openAdvisor,
          disabled: reports.length === 0 || advisorSending,
          title: T(t, 'dash.advisor.hint'),
          'aria-expanded': advisorOpen,
        }, h(Icon, { name: 'spark', size: 14 }), T(t, 'dash.advisor.action')),
        h('button', {
          type: 'button', className: 'ts-btn ts-btnPrimary',
          onClick: () => { setNewOpen(true); setFlash(''); setError('') },
        }, h(Icon, { name: 'plus', size: 14 }), T(t, 'dash.new')))
      : null,
  )

  if (dashboards.length === 0) {
    return h('section', { className: 'tsSection' },
      header,
      flash ? h(Banner, { variant: 'success', onClose: () => setFlash(''), closeLabel: T(t, 'common.close') }, flash) : null,
      error ? h(Banner, { variant: 'error', onClose: () => setError(''), closeLabel: T(t, 'common.close') }, error) : null,
      advisorForm,
      templateBar,
      newForm,
      suggestionsSection,
      newOpen ? null : h(EmptyState, {
        icon: 'dashboard',
        title: T(t, 'dash.emptyTitle'),
        description: T(t, 'dash.emptyDesc'),
        action: h('button', { type: 'button', className: 'ts-btn ts-btnPrimary', onClick: () => setNewOpen(true) },
          h(Icon, { name: 'plus', size: 14 }), T(t, 'dash.emptyCta')),
      }),
    )
  }

  if (!current) {
    return h('section', { className: 'tsSection' },
      header,
      flash ? h(Banner, { variant: 'success', onClose: () => setFlash(''), closeLabel: T(t, 'common.close') }, flash) : null,
      error ? h(Banner, { variant: 'error', onClose: () => setError(''), closeLabel: T(t, 'common.close') }, error) : null,
      advisorForm,
      templateBar,
      newForm,
      suggestionsSection)
  }

  const toolbar = h('div', { className: 'tsDashToolbar' },
    h('div', { className: 'tsDashToolbarLeft' },
      h('div', { className: 'tsDashSelectWrap' },
        h('label', { className: 'ts-selectLabel', htmlFor: 'ts-dash-select' }, T(t, 'dash.selectLabel')),
        h('select', {
          id: 'ts-dash-select', className: 'ts-input ts-select tsDashSelect', value: selectedId || '',
          disabled: saving,
          onChange: (event) => selectDashboard(event.target.value),
        }, dashboards.map((dashboard) => h('option', { key: dashboard.id, value: dashboard.id }, dashboard.name))),
      ),
      !editing
        ? h('div', { className: 'tsDashSelectWrap tsDashRangeWrap' },
          h('label', { className: 'ts-selectLabel', htmlFor: 'ts-dash-view-timerange' }, T(t, 'dash.viewTimeRange')),
          h('select', {
            id: 'ts-dash-view-timerange', className: 'ts-input ts-select tsDashRangeSelect',
            value: activeTimeRange,
            title: T(t, 'dash.timeRangeHint'),
            disabled: saving,
            onChange: (event) => setViewTimeRange(normalizeDashboardTimeRange(event.target.value)),
          }, DASHBOARD_TIME_RANGES.map((range) => h('option', { key: range, value: range },
            dashboardTimeRangeLabel(t, range)))),
        )
        : null,
    ),
    h('div', { className: 'tsDashActions' },
      editing
        ? h(React.Fragment, null,
          h('span', { className: cx('tsDirtyBadge', !dirty && 'tsDirtyBadgeClean') }, T(t, dirty ? 'dash.unsaved' : 'saved')))
        : null,
      !editing
        ? h(React.Fragment, null,
          currentRefreshInterval > 0
            ? h('span', {
              className: 'tsDashRefreshStatus',
              title: T(t, 'dash.refreshHint'),
            },
            h(Icon, { name: 'refresh', size: 12 }),
            T(t, 'dash.refreshActive', { interval: dashboardRefreshLabel(t, currentRefreshInterval) }),
            )
            : null,
          h('button', { type: 'button', className: 'ts-btn', onClick: () => refreshAll(), disabled: refreshing },
            refreshing ? h(Spinner) : h(Icon, { name: 'refresh', size: 14 }), T(t, 'dash.refreshData')),
          h('button', { type: 'button', className: 'ts-btn', onClick: startEdit },
            h(Icon, { name: 'edit', size: 14 }), T(t, 'dash.edit')),
          confirmDelete
            ? h(React.Fragment, null,
              h('button', { type: 'button', className: 'ts-btn ts-btnDanger', onClick: removeDashboard }, T(t, 'dash.confirmDelete')),
              h('button', { type: 'button', className: 'ts-btn', onClick: () => setConfirmDelete(false) }, T(t, 'cancel')))
            : h('button', { type: 'button', className: 'ts-btn ts-btnDanger', onClick: () => setConfirmDelete(true) },
              h(Icon, { name: 'trash', size: 14 }), T(t, 'dash.delete')),
        )
        : h(React.Fragment, null,
          h('button', { type: 'button', className: 'ts-btn', onClick: cancelEdit, disabled: saving }, T(t, 'dash.cancel')),
          h('button', { type: 'button', className: 'ts-btn ts-btnPrimary', onClick: saveEdit, disabled: saving },
            saving ? h(Spinner) : h(Icon, { name: 'check', size: 14 }), T(t, saving ? 'dash.saving' : 'dash.done')),
        ),
    ),
  )

  const accentRatio = activeAccentInfo.contrast === null ? '' : activeAccentInfo.contrast.toFixed(2)
  const accentFeedback = !activeAccentInfo.formatOk
    ? T(t, 'dash.themeAccentInvalid', { color: themeAccentFallback })
    : activeAccentInfo.accepted
      ? T(t, 'dash.themeAccentOk', { ratio: accentRatio })
      : T(t, 'dash.themeAccentLowContrast', { ratio: accentRatio, color: themeAccentFallback })
  const editFields = editing && draft
    ? h('div', { className: 'tsDashMetaEditor' },
      h('input', {
        className: 'ts-input', type: 'text', value: draft.name, maxLength: 100,
        'aria-label': T(t, 'dash.namePlaceholder'), placeholder: T(t, 'dash.namePlaceholder'),
        onChange: (event) => updateDraft({ name: event.target.value }),
      }),
      h('input', {
        className: 'ts-input', type: 'text', value: draft.description || '', maxLength: 500,
        'aria-label': T(t, 'dash.descPlaceholder'), placeholder: T(t, 'dash.descPlaceholder'),
        onChange: (event) => updateDraft({ description: event.target.value }),
      }),
      h('div', { className: 'tsDashThemeField' },
        h('label', { htmlFor: 'ts-dash-theme', className: 'ts-selectLabel' }, T(t, 'dash.theme')),
        h('select', {
          id: 'ts-dash-theme', className: 'ts-input ts-select', value: draft.theme || 'classic',
          onChange: (event) => {
            const nextTheme = event.target.value
            if (nextTheme === 'custom') {
              updateDraft({
                theme: nextTheme,
                themeAccent: draft.themeAccent || themeAccentFallback,
                themePalette: DASHBOARD_PALETTE_IDS.includes(draft.themePalette) ? draft.themePalette : 'balanced',
              })
            } else {
              updateDraft({ theme: nextTheme })
            }
          },
        },
        h('optgroup', { label: T(t, 'dash.themePresetGroup') },
          h('option', { key: 'classic', value: 'classic' }, T(t, 'dash.themeClassic')),
          themePresetIds.map((id) => h('option', { key: id, value: id }, T(t, `dash.themePreset.${id}`)))),
        h('optgroup', { label: T(t, 'dash.themeCockpitGroup') },
          cockpitThemeIds.map((id) => h('option', { key: id, value: id },
            T(t, DASHBOARD_COCKPIT_LABEL_KEYS[id] || 'dash.themeCockpit')))),
        h('optgroup', { label: T(t, 'dash.themeCustomGroup') },
          h('option', { key: 'custom', value: 'custom' }, T(t, 'dash.themeCustom'))),
        ),
      ),
      customTheme ? h('div', { className: 'tsDashCustomTheme' },
        h('div', { className: 'tsDashThemeField' },
          h('label', { htmlFor: 'ts-dash-accent', className: 'ts-selectLabel' }, T(t, 'dash.themeAccent')),
          h('div', { className: 'tsDashAccentControls' },
            h('input', {
              id: 'ts-dash-accent-picker', type: 'color', className: 'tsDashAccentPicker',
              value: activeAccentInfo.accepted ? activeAccentInfo.hex : themeAccentFallback,
              'aria-label': T(t, 'dash.themeAccent'),
              onChange: (event) => updateDraft({ themeAccent: event.target.value }),
            }),
            h('input', {
              id: 'ts-dash-accent', type: 'text', className: 'ts-input tsDashAccentInput',
              value: draft.themeAccent || '', maxLength: 7, placeholder: themeAccentFallback,
              spellCheck: false, autoCapitalize: 'off', autoCorrect: 'off',
              'aria-label': T(t, 'dash.themeAccent'), 'aria-describedby': 'ts-dash-accent-feedback',
              onChange: (event) => updateDraft({ themeAccent: event.target.value }),
            }),
            h('span', {
              id: 'ts-dash-accent-feedback', role: 'status', 'aria-live': 'polite',
              className: cx('tsDashAccentHint', activeAccentInfo.accepted ? 'tsDashAccentHintOk' : 'tsDashAccentHintWarn'),
            }, accentFeedback),
          ),
        ),
        h('div', { className: 'tsDashThemeField tsDashPaletteField' },
          h('label', { htmlFor: 'ts-dash-palette', className: 'ts-selectLabel' }, T(t, 'dash.themePalette')),
          h('select', {
            id: 'ts-dash-palette', className: 'ts-input ts-select', value: activePaletteId,
            onChange: (event) => updateDraft({ themePalette: event.target.value }),
          }, DASHBOARD_PALETTE_IDS.map((id) => h('option', { key: id, value: id }, T(t, `dash.themePalette.${id}`)))),
          h('div', { className: 'tsDashPalettePreviewWrap' },
            h('div', {
              className: 'tsDashPalettePreview', role: 'img',
              'aria-label': T(t, 'dash.themePalettePreviewAria', {
                colors: activePaletteColors.slice(0, 8).join(', '),
              }),
            },
            activePaletteColors.slice(0, 8).map((color, index) => h('span', {
              key: index, className: 'tsDashPaletteSwatch', style: { background: color },
              title: T(t, 'dash.themePaletteSwatchTitle', { index: index + 1, color }),
            }))),
            h('span', { className: 'ts-help' }, T(t, 'dash.themePalettePreview')),
            h('span', { className: 'ts-help' }, T(t, 'dash.themePaletteExample'))),
        ),
        h('p', { className: 'ts-help' }, T(t, 'dash.themeAccentHint')),
        h('p', { className: 'ts-help' }, T(t, 'dash.themeCustomHelp')),
      ) : null,
      h('div', { className: 'tsDashThemeField' },
        h('label', { htmlFor: 'ts-dash-timerange', className: 'ts-selectLabel' }, T(t, 'dash.timeRange')),
        h('select', {
          id: 'ts-dash-timerange', className: 'ts-input ts-select',
          value: normalizeDashboardTimeRange(draft.timeRange),
          'aria-describedby': 'ts-dash-timerange-help',
          onChange: (event) => updateDraft({
            timeRange: normalizeDashboardTimeRange(event.target.value),
          }),
        }, DASHBOARD_TIME_RANGES.map((range) => h('option', { key: range, value: range },
          dashboardTimeRangeLabel(t, range)))),
      ),
      h('p', { id: 'ts-dash-timerange-help', className: 'ts-help tsDashRefreshHelp' },
        T(t, 'dash.timeRangeHint')),
      h('div', { className: 'tsDashThemeField' },
        h('label', { htmlFor: 'ts-dash-refresh', className: 'ts-selectLabel' }, T(t, 'dash.refreshInterval')),
        h('select', {
          id: 'ts-dash-refresh', className: 'ts-input ts-select',
          value: String(normalizeDashboardRefreshInterval(draft.refreshIntervalSec)),
          'aria-describedby': 'ts-dash-refresh-help',
          onChange: (event) => updateDraft({
            refreshIntervalSec: normalizeDashboardRefreshInterval(event.target.value),
          }),
        }, DASHBOARD_REFRESH_INTERVALS.map((seconds) => h('option', {
          key: seconds, value: String(seconds),
        }, seconds === 0
          ? T(t, 'dash.refreshOff')
          : dashboardRefreshLabel(t, seconds)))),
      ),
      h('p', { id: 'ts-dash-refresh-help', className: 'ts-help tsDashRefreshHelp' },
        T(t, 'dash.refreshHint')),
    )
    : current.description
      ? h('p', { className: 'tsDashDescription' }, current.description)
      : null

  const palette = editing
    ? h('aside', { className: 'tsPalette' },
      h('div', { className: 'tsPaletteHead' },
        h('h3', { className: 'tsPaletteTitle' }, T(t, 'dash.paletteTitle')),
        h('p', { className: 'tsPaletteHelp' }, T(t, 'dash.paletteHelp')),
      ),
      reports.length === 0
        ? h('div', { className: 'tsPaletteEmpty' },
          h('p', null, T(t, 'dash.noReportsDesc')),
          h('button', { type: 'button', className: 'ts-btn', onClick: () => setActiveTab('reports') }, T(t, 'dash.goReports')))
        : [
          h('input', {
            key: 'palette-search',
            type: 'search', className: 'ts-input tsPaletteSearch', value: paletteQuery,
            placeholder: T(t, 'dash.paletteSearchPlaceholder'),
            'aria-label': T(t, 'dash.paletteSearchPlaceholder'),
            onChange: (event) => setPaletteQuery(event.target.value),
          }),
          paletteReports.length === 0
            ? h('div', { key: 'palette-empty', className: 'tsPaletteEmpty' },
              h('p', null, T(t, 'dash.paletteNoMatch')),
              h('button', { type: 'button', className: 'ts-btn ts-btnSmall', onClick: () => setPaletteQuery('') },
                T(t, 'reports.filter.clear')))
            : h('div', { key: 'palette-list', className: 'tsPaletteList' }, paletteReports.map((report) =>
          h('div', {
            key: report.id,
            className: 'tsPaletteItem',
            draggable: true,
            title: T(t, 'dash.dragHint'),
            onDragStart: (event) => {
              event.dataTransfer.effectAllowed = 'copy'
              event.dataTransfer.setData('application/x-timeseries-report', report.id)
              event.dataTransfer.setData('text/plain', report.name)
              beginDrag({ kind: 'report', id: report.id })
            },
            onDragEnd: clearDrag,
          },
          h('span', { className: 'tsPaletteGrip' }, h(GripIcon)),
          h('div', { className: 'tsPaletteText' },
            h('strong', { title: report.name }, report.name),
            h('span', { className: 'tsPaletteType' }, chartTypeLabel(t, report.chartType || 'line')),
          ),
          h('button', {
            type: 'button', className: 'ts-btn ts-btnSmall',
            onClick: () => addReport(report.id),
          }, h(Icon, { name: 'plus', size: 12 }), T(t, 'dash.addReport')),
          )))],
    )
    : null

  const dropGhost = editing && dragInfo && dropPreview
    ? h('div', {
      className: cx('tsDropGhost', dragInfo.kind === 'widget' && 'tsDropGhostMove'),
      'aria-hidden': true,
      style: {
        gridColumn: `${dropPreview.x + 1} / span ${dropPreview.w}`,
        gridRow: `${dropPreview.y + 1} / span ${dropPreview.h}`,
      },
    })
    : null
  const grid = h('div', {
    className: 'tsDashGrid',
  },
  renderedWidgets.length === 0 && !(editing && dragInfo && dropPreview)
    ? h('div', { className: cx('tsDashEmpty', editing && dropActive && 'tsDashEmptyDrop') },
      h('div', { className: 'tsDashEmptyIcon' }, h(Icon, { name: 'dashboard', size: 26 })),
      h('p', null, T(t, editing ? 'dash.dropHintEdit' : 'dash.emptyView')))
    : renderedWidgets.map((widget) => {
      const report = reportById.get(widget.reportId)
      return h(DashboardWidgetCard, {
        key: widget.id,
        widget,
        report,
        editing,
        t,
        canvasRef,
        refreshNonce,
        refreshIntervalMs: editing ? 0 : currentRefreshInterval * 1000,
        timeRange: activeTimeRange,
        theme: activeTheme,
        dragging: dragInfo && dragInfo.kind === 'widget' && dragInfo.id === widget.id,
        dropTarget: editing && dragInfo && dragInfo.kind === 'widget' && dropTargetId === widget.id,
        onResize: resizeWidget,
        onRemove: removeWidget,
        onMove: moveWidget,
        onWidgetPointerDown: beginWidgetPointerDrag,
      })
    }),
  dropGhost,
  )

  const canvas = h('div', {
    ref: canvasRef,
    className: cx('tsCanvas', cockpitTheme && 'tsThemeCockpit', tintedTheme && 'tsThemeCustom', editing && 'tsCanvasEditing', editing && dropActive && 'tsDropActive'),
    'data-cockpit-theme': cockpitTheme ? activeTheme : undefined,
    style: themeCanvasStyle,
    onDragOver: onCanvasDragOver,
    onDrop: onCanvasDrop,
    onPointerMove: onCanvasPointerMove,
    onPointerUp: (event) => finishWidgetPointerDrag(event, false),
    onPointerCancel: (event) => finishWidgetPointerDrag(event, true),
    onLostPointerCapture: onCanvasLostPointerCapture,
  },
  editing
    ? h('div', { className: 'tsCanvasHint' },
      h(Icon, { name: 'edit', size: 13 }),
      h('span', null, T(t, 'dash.dragHint')))
    : null,
  cockpitTheme ? h(CockpitHero, {
    name: editing && draft ? draft.name : current.name,
    description: editing && draft ? draft.description : current.description,
    connections,
    t,
  }) : null,
  grid,
  )

  return h('section', { className: 'tsSection' },
    header,
    flash ? h(Banner, { variant: 'success', onClose: () => setFlash(''), closeLabel: T(t, 'common.close') }, flash) : null,
    error ? h(Banner, { variant: 'error', onClose: () => setError(''), closeLabel: T(t, 'common.close') }, error) : null,
    advisorForm,
    templateBar,
    newForm,
    suggestionsSection,
    toolbar,
    editFields,
    h('div', { className: cx('tsDashLayout', editing && 'tsDashLayoutEditing') },
      palette,
      h('div', { className: 'tsDashMain' }, canvas),
    ),
  )
}
