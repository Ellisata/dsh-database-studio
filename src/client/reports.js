/**
 * Report list and editor view. Draft construction, save-payload validation and
 * usage counting live in report-logic.js; the chart-type glyphs in
 * report-glyph.js. This module owns state, preview requests and rendering.
 */

import { RPC_ACTIONS } from '../../shared/rpc-actions.js'
import { filterReports, sortReports } from '../../shared/report-search.js'
import { React, h, useState, useEffect, useRef, useMemo } from './runtime.js'
import { T, cx, errorMessage } from './utils.js'
import { callApi } from './api.js'
import { confirmDialog, sendPromptToCurrentSession } from './host-adapter.js'
import { isNumericColumn, resolveFields, resolveScatterFields, resolveHeatmapFields, resolveHistogramField, resolveAlarmFields, resolveStateFields, resolvePieFields } from './chart-model.js'
import { Icon, Spinner, Banner, EmptyState, Field, Segmented } from './ui.js'
import { DataView } from './charts.js'
import { useLeaveGuard } from './use-leave-guard.js'
import {
  advisorPrompt,
  advisorTableScope,
  chartTypeLabel,
  newReportDraft,
  reportDraftFrom,
  reportSavePayload,
  toggleYFieldSelection,
} from './report-logic.js'
import { REPORT_ADVISOR_MAX_TABLES } from '../../shared/report-advisor.js'
import { ReportTypeGlyph } from './report-glyph.js'
import { ReportSuggestionsSection } from './report-suggestions.js'
import { CHART_TYPES as REPORT_CHART_TYPES } from '../../shared/chart-types.js'

const EMPTY_ADVISOR_TABLES = { loading: false, error: '', tables: [], tableCount: 0, truncated: false }
const NO_USAGE = Object.freeze({ dashboards: 0, widgets: 0 })

export function ReportsView({ data, onRefresh, t, setLeaveGuard, setActiveTab, focusSuggestionsTick }) {
  const connections = data.connections
  const reports = data.reports
  const dashboards = data.dashboards
  const suggestions = Array.isArray(data.suggestions) ? data.suggestions : []
  const connectionById = useMemo(() => new Map(connections.map((connection) => [connection.id, connection])), [connections])
  const [editor, setEditor] = useState(null)
  const baselineRef = useRef('')
  const previewSeqRef = useRef(0)
  const previewAbortRef = useRef(null)
  const [previewLoading, setPreviewLoading] = useState(false)
  const [previewResult, setPreviewResult] = useState(null)
  const [previewError, setPreviewError] = useState('')
  const [previewSql, setPreviewSql] = useState('')
  const [previewConnectionId, setPreviewConnectionId] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [listError, setListError] = useState('')
  const [flash, setFlash] = useState('')
  const [advisorOpen, setAdvisorOpen] = useState(false)
  const [advisorConnectionId, setAdvisorConnectionId] = useState('')
  const [advisorTables, setAdvisorTables] = useState([])
  const [advisorTablesState, setAdvisorTablesState] = useState(EMPTY_ADVISOR_TABLES)
  const [advisorTableSearch, setAdvisorTableSearch] = useState('')
  const [advisorNote, setAdvisorNote] = useState('')
  const [advisorSending, setAdvisorSending] = useState(false)
  const [advisorError, setAdvisorError] = useState('')
  const advisorTablesSeqRef = useRef(0)
  const advisorTablesAbortRef = useRef(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState(null)
  const [suggestionBusy, setSuggestionBusy] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const [search, setSearch] = useState('')
  const [filterConnectionId, setFilterConnectionId] = useState('')
  const [filterChartType, setFilterChartType] = useState('')
  const [sortMode, setSortMode] = useState('recent')
  const visibleReports = useMemo(() => sortReports(filterReports(reports, {
    query: search,
    connectionId: filterConnectionId,
    chartType: filterChartType,
    connectionById,
  }), sortMode), [reports, search, filterConnectionId, filterChartType, connectionById, sortMode])
  const reportUsageById = useMemo(() => {
    const usage = new Map()
    for (const dashboard of dashboards) {
      const widgets = Array.isArray(dashboard.widgets) ? dashboard.widgets : []
      const perReport = new Map()
      for (const widget of widgets) {
        const id = widget && widget.reportId
        if (typeof id !== 'string') continue
        perReport.set(id, (perReport.get(id) || 0) + 1)
      }
      for (const [id, count] of perReport) {
        const current = usage.get(id) || { dashboards: 0, widgets: 0 }
        current.dashboards += 1
        current.widgets += count
        usage.set(id, current)
      }
    }
    return usage
  }, [dashboards])
  const filtersActive = Boolean(search.trim() || filterConnectionId || filterChartType)
  const clearFilters = () => {
    setSearch('')
    setFilterConnectionId('')
    setFilterChartType('')
  }
  const dirty = editor !== null && JSON.stringify(editor) !== baselineRef.current

  useLeaveGuard(setLeaveGuard, dirty, T(t, 'reports.unsavedConfirm'))
  useEffect(() => {
    if (!flash) return undefined
    const timer = setTimeout(() => setFlash(''), 6000)
    return () => clearTimeout(timer)
  }, [flash])
  useEffect(() => () => {
    if (previewAbortRef.current) previewAbortRef.current.abort()
    if (advisorTablesAbortRef.current) advisorTablesAbortRef.current.abort()
  }, [])

  const resetPreview = () => {
    if (previewAbortRef.current) {
      previewAbortRef.current.abort()
      previewAbortRef.current = null
    }
    previewSeqRef.current += 1
    setPreviewLoading(false)
    setPreviewResult(null)
    setPreviewError('')
    setPreviewSql('')
    setPreviewConnectionId('')
  }
  const openEditor = (draft) => {
    baselineRef.current = JSON.stringify(draft)
    setEditor(draft)
    resetPreview()
    setError('')
    setListError('')
    setFlash('')
  }
  const openNew = () => {
    if (connections.length === 0) {
      setListError(T(t, 'reports.emptyNoConn'))
      return
    }
    openEditor(newReportDraft(connections))
  }
  const openEdit = (report) => {
    openEditor(reportDraftFrom(report))
  }
  const closeEditor = () => {
    if (dirty && !confirmDialog(T(t, 'reports.unsavedConfirm'))) return
    setEditor(null)
    resetPreview()
    setError('')
  }
  const updateEditor = (patch) => {
    if (Object.prototype.hasOwnProperty.call(patch, 'sql') && previewAbortRef.current) {
      previewAbortRef.current.abort()
      previewAbortRef.current = null
      previewSeqRef.current += 1
      setPreviewLoading(false)
    }
    setEditor((previous) => (previous ? { ...previous, ...patch } : previous))
    setError('')
  }
  const changeConnection = (connectionId) => {
    resetPreview()
    setEditor((previous) => (previous ? { ...previous, connectionId, xField: '', yFields: [] } : previous))
    setError('')
  }
  const runPreview = async () => {
    setError('')
    if (!editor.connectionId) { setError(T(t, 'reports.validation.connection')); return }
    if (!editor.sql.trim()) { setError(T(t, 'reports.validation.sql')); return }
    if (previewAbortRef.current) previewAbortRef.current.abort()
    const controller = new AbortController()
    previewAbortRef.current = controller
    const seq = ++previewSeqRef.current
    setPreviewLoading(true)
    setPreviewError('')
    try {
      const result = await callApi(
        RPC_ACTIONS.REPORTS_PREVIEW,
        { connectionId: editor.connectionId, sql: editor.sql },
        { signal: controller.signal },
      )
      if (seq !== previewSeqRef.current || controller.signal.aborted) return
      setPreviewResult(result)
      setPreviewSql(editor.sql)
      setPreviewConnectionId(editor.connectionId)
    } catch (err) {
      if (seq !== previewSeqRef.current || controller.signal.aborted) return
      setPreviewResult(null)
      setPreviewError(errorMessage(err))
      setPreviewSql(editor.sql)
      setPreviewConnectionId(editor.connectionId)
    } finally {
      if (seq === previewSeqRef.current) {
        if (previewAbortRef.current === controller) previewAbortRef.current = null
        setPreviewLoading(false)
      }
    }
  }
  const saveReport = async (event) => {
    if (event && event.preventDefault) event.preventDefault()
    if (!editor) return
    const validation = reportSavePayload(editor, t)
    if (validation.error) {
      setError(validation.error)
      return
    }
    setSaving(true)
    setError('')
    try {
      const saved = await callApi(RPC_ACTIONS.REPORTS_SAVE, validation.payload)
      setEditor(null)
      resetPreview()
      setFlash(T(t, 'reports.savedMessage', { name: saved.name }))
      await onRefresh().catch(() => {})
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }
  const removeReport = async (id) => {
    setListError('')
    try {
      const removed = await callApi(RPC_ACTIONS.REPORTS_DELETE, { id })
      setConfirmDeleteId(null)
      setFlash(T(t, removed && removed.removedWidgets > 0 ? 'reports.deletedWithWidgets' : 'reports.deletedMessage',
        { count: removed ? removed.removedWidgets : 0 }))
      await onRefresh().catch(() => {})
    } catch (err) {
      setConfirmDeleteId(null)
      setListError(errorMessage(err))
    }
  }
  const refreshList = async () => {
    setRefreshing(true)
    setListError('')
    try { await onRefresh() } catch (err) { setListError(errorMessage(err)) } finally { setRefreshing(false) }
  }
  const acceptSuggestion = async (suggestion) => {
    if (suggestionBusy) return
    setSuggestionBusy(true)
    setListError('')
    setFlash('')
    try {
      const saved = await callApi(RPC_ACTIONS.SUGGESTIONS_ACCEPT, { id: suggestion.id })
      await onRefresh().catch(() => {})
      setFlash(T(t, 'reports.suggestions.accepted', { name: saved ? saved.name : suggestion.name }))
    } catch (err) {
      setListError(errorMessage(err))
    } finally {
      setSuggestionBusy(false)
    }
  }
  const dismissSuggestion = async (suggestion) => {
    if (suggestionBusy) return
    setSuggestionBusy(true)
    setListError('')
    setFlash('')
    try {
      await callApi(RPC_ACTIONS.SUGGESTIONS_DISMISS, { id: suggestion.id })
      await onRefresh().catch(() => {})
      setFlash(T(t, 'reports.suggestions.dismissed'))
    } catch (err) {
      setListError(errorMessage(err))
    } finally {
      setSuggestionBusy(false)
    }
  }
  const clearSuggestions = async () => {
    if (suggestionBusy) return
    if (!confirmDialog(T(t, 'reports.suggestions.clearConfirm', { count: suggestions.length }))) return
    setSuggestionBusy(true)
    setListError('')
    setFlash('')
    try {
      const result = await callApi(RPC_ACTIONS.SUGGESTIONS_CLEAR, {})
      await onRefresh().catch(() => {})
      setFlash(T(t, 'reports.suggestions.cleared', { count: result ? result.removed : suggestions.length }))
    } catch (err) {
      setListError(errorMessage(err))
    } finally {
      setSuggestionBusy(false)
    }
  }
  const cancelAdvisorTables = () => {
    if (advisorTablesAbortRef.current) {
      advisorTablesAbortRef.current.abort()
      advisorTablesAbortRef.current = null
    }
    advisorTablesSeqRef.current += 1
  }
  const resetAdvisorTables = () => {
    cancelAdvisorTables()
    setAdvisorTables([])
    setAdvisorTablesState(EMPTY_ADVISOR_TABLES)
    setAdvisorTableSearch('')
  }
  const loadAdvisorTables = (connectionId) => {
    cancelAdvisorTables()
    const seq = advisorTablesSeqRef.current
    const connection = connectionById.get(connectionId)
    setAdvisorTables([])
    setAdvisorTableSearch('')
    if (!connection) {
      setAdvisorTablesState(EMPTY_ADVISOR_TABLES)
      return
    }
    const controller = new AbortController()
    advisorTablesAbortRef.current = controller
    setAdvisorTablesState({ ...EMPTY_ADVISOR_TABLES, loading: true })
    callApi(RPC_ACTIONS.CONNECTIONS_TABLES, { connectionId }, { signal: controller.signal })
      .then((result) => {
        if (seq !== advisorTablesSeqRef.current || controller.signal.aborted) return
        const tables = Array.isArray(result && result.tables)
          ? result.tables.filter((name) => typeof name === 'string' && name !== '')
          : []
        const tableCount = result && Number.isFinite(result.tableCount) ? result.tableCount : tables.length
        setAdvisorTablesState({
          loading: false,
          error: '',
          tables,
          tableCount,
          truncated: Boolean(result && result.truncated),
        })
        // A TDengine connection's optional default super table starts selected.
        const defaultTable = connection.kind === 'tdengine' ? (connection.superTable || '') : ''
        if (defaultTable) {
          const match = tables.find((name) => name.toLowerCase() === defaultTable.toLowerCase())
          if (match) setAdvisorTables([match])
        }
      })
      .catch((err) => {
        if (seq !== advisorTablesSeqRef.current || controller.signal.aborted || (err && err.name === 'AbortError')) return
        setAdvisorTablesState({ ...EMPTY_ADVISOR_TABLES, error: errorMessage(err) })
      })
      .finally(() => {
        if (seq === advisorTablesSeqRef.current && advisorTablesAbortRef.current === controller) {
          advisorTablesAbortRef.current = null
        }
      })
  }
  const changeAdvisorConnection = (connectionId) => {
    setAdvisorConnectionId(connectionId)
    setAdvisorError('')
    loadAdvisorTables(connectionId)
  }
  const toggleAdvisorTable = (name) => {
    setAdvisorTables((previous) => {
      if (previous.includes(name)) return previous.filter((item) => item !== name)
      if (previous.length >= REPORT_ADVISOR_MAX_TABLES) return previous
      return [...previous, name]
    })
  }
  const openAdvisor = () => {
    const connectionId = filterConnectionId || (connections[0] ? connections[0].id : '')
    setAdvisorConnectionId(connectionId)
    setAdvisorNote('')
    setAdvisorError('')
    setFlash('')
    setListError('')
    setAdvisorOpen(true)
    loadAdvisorTables(connectionId)
  }
  const closeAdvisor = () => {
    if (advisorSending) return
    setAdvisorOpen(false)
    setAdvisorError('')
    resetAdvisorTables()
  }
  const submitAdvisor = async (event) => {
    if (event && event.preventDefault) event.preventDefault()
    if (advisorSending) return
    const connection = connectionById.get(advisorConnectionId) || connections[0]
    if (!connection) { setAdvisorError(T(t, 'reports.emptyNoConn')); return }
    setAdvisorSending(true)
    setAdvisorError('')
    const tableScope = advisorTableScope(advisorTables)
    try {
      const result = await sendPromptToCurrentSession(advisorPrompt(connection, tableScope, advisorNote, t))
      if (result.ok) {
        setAdvisorOpen(false)
        setAdvisorNote('')
        resetAdvisorTables()
        setFlash(T(t, 'reports.advisor.sent', { name: connection.name }))
      } else if (result.reason === 'no-session') {
        const detail = typeof result.detail === 'string' && result.detail !== ''
          ? ` ${T(t, 'reports.advisor.detail', { detail: result.detail })}`
          : ''
        setAdvisorError(`${T(t, 'reports.advisor.noSession')}${detail}`)
      } else if (result.reason === 'failed') {
        setAdvisorError(T(t, 'reports.advisor.failed', { message: result.message || '' }))
      } else {
        setAdvisorError(T(t, 'reports.advisor.unavailable'))
      }
    } finally {
      setAdvisorSending(false)
    }
  }

  if (editor) {
    const selectedConnection = connectionById.get(editor.connectionId)
    const connectionKind = selectedConnection ? selectedConnection.kind : 'tdengine'
    const columns = previewResult ? previewResult.columns : []
    const rows = previewResult ? previewResult.rows : []
    const colNames = columns.map((column) => column.name)
    const scatterFields = editor.chartType === 'scatter'
      ? resolveScatterFields(columns, rows, editor.xField, editor.yFields)
      : null
    const baseResolved = resolveFields(columns, rows, editor.xField, editor.yFields)
    const resolved = scatterFields
      ? { ...baseResolved, xIndex: scatterFields.xIndex, yIndices: scatterFields.yIndices, yNames: scatterFields.yNames }
      : baseResolved
    const effectiveYNames = resolved.yNames
    const autoXName = resolved.xIndex >= 0 ? colNames[resolved.xIndex] : ''
    const selectedX = colNames.includes(editor.xField) ? editor.xField : ''
    const numericCandidates = columns
      .map((column, index) => ({ column, index }))
      .filter(({ column, index }) => isNumericColumn(column, rows, index) || effectiveYNames.includes(column.name))
    const yCandidates = numericCandidates.filter(({ index }) => index !== resolved.xIndex)
    const heatmapFields = editor.chartType === 'heatmap'
      ? resolveHeatmapFields(columns, rows, editor.xField, editor.yFields, editor.seriesField)
      : null
    const histogramValueIndex = editor.chartType === 'histogram'
      ? resolveHistogramField(columns, rows, editor.yFields)
      : -1
    const alarmFields = editor.chartType === 'alarmList'
      ? resolveAlarmFields(columns, rows, editor.xField, editor.severityField, editor.messageField)
      : null
    const stateFields = editor.chartType === 'stateTimeline'
      ? resolveStateFields(columns, rows, editor.xField, editor.stateField)
      : null
    const pieFields = editor.chartType === 'pie' || editor.chartType === 'donut'
      ? resolvePieFields(columns, rows, editor.xField, editor.yFields)
      : null
    const pieAutoXName = pieFields && pieFields.xIndex >= 0 ? colNames[pieFields.xIndex] : ''
    const singleValueName = editor.chartType === 'heatmap'
      ? (heatmapFields.valueIndex >= 0 ? colNames[heatmapFields.valueIndex] : '')
      : editor.chartType === 'histogram'
        ? (histogramValueIndex >= 0 ? colNames[histogramValueIndex] : '')
        : pieFields
          ? (pieFields.valueIndex >= 0 ? colNames[pieFields.valueIndex] : '')
          : (resolved.yIndices.length > 0 ? colNames[resolved.yIndices[0]] : '')
    const singleValueKey = editor.chartType === 'gauge'
      ? 'reports.field.gaugeValue'
      : editor.chartType === 'tank'
        ? 'reports.field.tankValue'
        : editor.chartType === 'sparkline'
          ? 'reports.field.sparkValue'
          : editor.chartType === 'histogram'
            ? 'reports.field.histogramValue'
            : editor.chartType === 'heatmap'
              ? 'reports.field.heatmapValue'
              : 'reports.field.statValue'
    const yHelpText = editor.chartType === 'combo'
      ? `${T(t, 'reports.field.yHelp')} ${T(t, 'reports.field.comboHelp')}`
      : editor.chartType === 'dualCombo'
        ? `${T(t, 'reports.field.yHelp')} ${T(t, 'reports.field.dualComboHelp')}`
      : editor.chartType === 'scatter'
        ? T(t, 'reports.field.scatterHelp')
        : T(t, 'reports.field.yHelp')
    const selectedSingleValue = colNames.includes(editor.yFields[0]) ? editor.yFields[0] : ''
    const numericNames = numericCandidates.map(({ column }) => column.name)
    const yOptionNames = yCandidates.map(({ column }) => column.name)
    const columnSelect = ({ id, value, onChange, autoName, names = colNames }) => h('select', {
      id, className: 'ts-input ts-select', value, onChange,
    },
    h('option', { value: '' }, T(t, 'reports.field.auto') + (autoName ? ` · ${autoName}` : '')),
    names.map((name) => h('option', { key: name, value: name }, name)))
    const stale = previewResult !== null && (previewSql !== editor.sql || previewConnectionId !== editor.connectionId)
    const previewWarnings = previewResult && Array.isArray(previewResult.warnings)
      ? previewResult.warnings.filter((warning) => warning && typeof warning.message === 'string' && warning.message)
      : []
    const toggleY = (name) => {
      const next = toggleYFieldSelection(editor.yFields, colNames, effectiveYNames, name)
      if (next) updateEditor({ yFields: next })
    }

    return h('section', { className: 'tsSection' },
      h('div', { className: 'tsSectionHead' },
        h('div', null,
          h('button', { type: 'button', className: 'ts-backBtn', onClick: closeEditor }, h(Icon, { name: 'back', size: 15 }), T(t, 'reports.back')),
          h('h2', { className: 'tsSectionTitle' }, T(t, editor.id ? 'reports.editTitle' : 'reports.newTitle')),
        ),
      ),
      error ? h(Banner, { variant: 'error', onClose: () => setError(''), closeLabel: T(t, 'common.close') }, error) : null,
      h('div', { className: 'tsEditorLayout' },
        h('form', { className: 'tsFormCard tsReportForm', onSubmit: saveReport, noValidate: true },
          h('div', { className: 'tsFormGrid' },
            h('div', { className: 'ts-span2' },
              h(Field, { label: T(t, 'reports.field.name') + ' *', htmlFor: 'ts-report-name' },
                h('input', {
                  id: 'ts-report-name', className: 'ts-input', type: 'text', value: editor.name, maxLength: 100,
                  placeholder: T(t, 'reports.field.namePlaceholder'), autoFocus: true,
                  onChange: (event) => updateEditor({ name: event.target.value }),
                }))),
            h('div', { className: 'ts-span2' },
              h(Field, { label: T(t, 'reports.field.description'), htmlFor: 'ts-report-desc' },
                h('input', {
                  id: 'ts-report-desc', className: 'ts-input', type: 'text', value: editor.description, maxLength: 500,
                  placeholder: T(t, 'reports.field.descriptionPlaceholder'),
                  onChange: (event) => updateEditor({ description: event.target.value }),
                }))),
            h('div', { className: 'ts-span2' },
              h(Field, { label: T(t, 'reports.field.connection') + ' *', htmlFor: 'ts-report-connection' },
                h('select', {
                  id: 'ts-report-connection', className: 'ts-input ts-select', value: editor.connectionId,
                  onChange: (event) => changeConnection(event.target.value),
                },
                h('option', { value: '' }, T(t, 'reports.field.connectionPlaceholder')),
                connections.map((connection) => h('option', { key: connection.id, value: connection.id },
                  `${connection.name} · ${T(t, connection.kind === 'tdengine' ? 'conn.kind.tdengine' : 'conn.kind.influxdb3')} · ${connection.database}`))))),
            h('div', { className: 'ts-span2' },
              h('div', { className: 'ts-label' }, T(t, 'reports.field.chartType')),
              h(Segmented, {
                label: T(t, 'reports.field.chartType'),
                value: editor.chartType,
                options: REPORT_CHART_TYPES.map((type) => ({ value: type, label: T(t, `chart.${type}`) })),
                onChange: (chartType) => updateEditor({ chartType }),
              })),
            editor.chartType === 'gauge' || editor.chartType === 'tank' ? h('div', { className: 'ts-span2 ts-gaugeConfig' },
              h('div', { className: 'ts-label' }, T(t, 'reports.field.gaugeRange')),
              h('div', { className: 'ts-fieldGrid ts-gaugeFields' },
                h(Field, { label: T(t, 'reports.field.gaugeMin'), htmlFor: 'ts-gauge-min' },
                  h('input', {
                    id: 'ts-gauge-min', className: 'ts-input', type: 'number', step: 'any', value: editor.gaugeMin,
                    onChange: (event) => updateEditor({ gaugeMin: event.target.value }),
                  })),
                h(Field, { label: T(t, 'reports.field.gaugeMax'), htmlFor: 'ts-gauge-max' },
                  h('input', {
                    id: 'ts-gauge-max', className: 'ts-input', type: 'number', step: 'any', value: editor.gaugeMax,
                    onChange: (event) => updateEditor({ gaugeMax: event.target.value }),
                  })),
                h(Field, { label: T(t, 'reports.field.gaugeWarn'), htmlFor: 'ts-gauge-warn' },
                  h('input', {
                    id: 'ts-gauge-warn', className: 'ts-input', type: 'number', step: 'any', value: editor.gaugeWarn,
                    placeholder: '—',
                    onChange: (event) => updateEditor({ gaugeWarn: event.target.value }),
                  })),
                h(Field, { label: T(t, 'reports.field.gaugeDanger'), htmlFor: 'ts-gauge-danger' },
                  h('input', {
                    id: 'ts-gauge-danger', className: 'ts-input', type: 'number', step: 'any', value: editor.gaugeDanger,
                    placeholder: '—',
                    onChange: (event) => updateEditor({ gaugeDanger: event.target.value }),
                  })),
                h(Field, { label: T(t, 'reports.field.gaugeUnit'), htmlFor: 'ts-gauge-unit' },
                  h('input', {
                    id: 'ts-gauge-unit', className: 'ts-input', type: 'text', value: editor.unit, maxLength: 20,
                    placeholder: '°C / MPa / kWh',
                    onChange: (event) => updateEditor({ unit: event.target.value }),
                  })),
              ),
              h('p', { className: 'ts-help' }, T(t, 'reports.field.gaugeHelp'))) : null,
            h('div', { className: 'ts-span2' },
              h(Field, { label: T(t, 'reports.field.sql') + ' *', htmlFor: 'ts-report-sql', help: T(t, 'reports.field.sqlHelp') },
                h('textarea', {
                  id: 'ts-report-sql', className: 'ts-input ts-textarea', value: editor.sql, rows: 10,
                  spellCheck: false, autoCapitalize: 'off', autoCorrect: 'off',
                  placeholder: T(t, connectionKind === 'tdengine' ? 'reports.field.sqlPlaceholderTd' : 'reports.field.sqlPlaceholderInflux'),
                  onChange: (event) => updateEditor({ sql: event.target.value }),
                })),
              h('div', { className: 'tsSqlActions' },
                h('button', {
                  type: 'button', className: 'ts-btn ts-btnSmall',
                  onClick: runPreview, disabled: previewLoading || saving,
                }, previewLoading ? h(Spinner) : h(Icon, { name: 'play', size: 13 }),
                T(t, previewLoading ? 'reports.previewing' : RPC_ACTIONS.REPORTS_PREVIEW)))),
            editor.chartType === 'table' ? null
              : editor.chartType === 'alarmList' ? h('div', { className: 'ts-span2 ts-fieldSection' },
                h('div', { className: 'ts-label' }, T(t, 'reports.field.alarmFields')),
                h('div', { className: 'ts-fieldGrid' },
                  h(Field, { label: T(t, 'reports.field.xField'), htmlFor: 'ts-report-x' },
                    columnSelect({
                      id: 'ts-report-x', value: selectedX, autoName: autoXName,
                      onChange: (event) => updateEditor({ xField: event.target.value }),
                    })),
                  h(Field, { label: T(t, 'reports.field.severityField'), htmlFor: 'ts-report-severity' },
                    columnSelect({
                      id: 'ts-report-severity',
                      value: colNames.includes(editor.severityField) ? editor.severityField : '',
                      autoName: alarmFields.severityIndex >= 0 ? colNames[alarmFields.severityIndex] : '',
                      onChange: (event) => updateEditor({ severityField: event.target.value }),
                    })),
                  h(Field, { label: T(t, 'reports.field.messageField'), htmlFor: 'ts-report-message' },
                    columnSelect({
                      id: 'ts-report-message',
                      value: colNames.includes(editor.messageField) ? editor.messageField : '',
                      autoName: alarmFields.messageIndex >= 0 ? colNames[alarmFields.messageIndex] : '',
                      onChange: (event) => updateEditor({ messageField: event.target.value }),
                    })),
                ),
                h('p', { className: 'ts-help' }, T(t, 'reports.field.alarmHelp')),
              )
              : editor.chartType === 'stateTimeline' ? h('div', { className: 'ts-span2 ts-fieldSection' },
                h('div', { className: 'ts-label' }, T(t, 'reports.field.stateFields')),
                h('div', { className: 'ts-fieldGrid' },
                  h(Field, { label: T(t, 'reports.field.xField'), htmlFor: 'ts-report-x' },
                    columnSelect({
                      id: 'ts-report-x', value: selectedX, autoName: autoXName,
                      onChange: (event) => updateEditor({ xField: event.target.value }),
                    })),
                  h(Field, { label: T(t, 'reports.field.stateField'), htmlFor: 'ts-report-state' },
                    columnSelect({
                      id: 'ts-report-state',
                      value: colNames.includes(editor.stateField) ? editor.stateField : '',
                      autoName: stateFields.stateIndex >= 0 ? colNames[stateFields.stateIndex] : '',
                      onChange: (event) => updateEditor({ stateField: event.target.value }),
                    })),
                ),
                h('p', { className: 'ts-help' }, T(t, 'reports.field.stateHelp')),
              )
              : editor.chartType === 'histogram' ? h('div', { className: 'ts-span2 ts-fieldSection' },
                h('div', { className: 'ts-label' }, T(t, 'reports.field.histogramFields')),
                h('div', { className: 'ts-fieldGrid' },
                  h(Field, { label: T(t, 'reports.field.histogramValue'), htmlFor: 'ts-report-stat-y' },
                    columnSelect({
                      id: 'ts-report-stat-y', value: selectedSingleValue, autoName: singleValueName, names: yOptionNames,
                      onChange: (event) => updateEditor({ yFields: event.target.value ? [event.target.value] : [] }),
                    })),
                  h(Field, { label: T(t, 'reports.field.histogramBins'), htmlFor: 'ts-report-bin-count' },
                    h('input', {
                      id: 'ts-report-bin-count', className: 'ts-input', type: 'number', min: 3, max: 40, step: 1,
                      value: editor.histogramBins,
                      onChange: (event) => updateEditor({ histogramBins: event.target.value }),
                    })),
                ),
                h('p', { className: 'ts-help' }, T(t, 'reports.field.histogramHelp')),
              )
              : editor.chartType === 'heatmap' ? h('div', { className: 'ts-span2 ts-fieldSection' },
                h('div', { className: 'ts-label' }, T(t, 'reports.field.heatmapFields')),
                h('div', { className: 'ts-fieldGrid' },
                  h(Field, { label: T(t, 'reports.field.xField'), htmlFor: 'ts-report-x' },
                    columnSelect({
                      id: 'ts-report-x', value: selectedX, autoName: autoXName,
                      onChange: (event) => updateEditor({ xField: event.target.value }),
                    })),
                  h(Field, { label: T(t, 'reports.field.seriesField'), htmlFor: 'ts-report-series' },
                    columnSelect({
                      id: 'ts-report-series',
                      value: colNames.includes(editor.seriesField) ? editor.seriesField : '',
                      autoName: heatmapFields.seriesIndex >= 0 ? colNames[heatmapFields.seriesIndex] : '',
                      onChange: (event) => updateEditor({ seriesField: event.target.value }),
                    })),
                  h(Field, { label: T(t, 'reports.field.heatmapValue'), htmlFor: 'ts-report-stat-y' },
                    columnSelect({
                      id: 'ts-report-stat-y', value: selectedSingleValue, autoName: singleValueName, names: yOptionNames,
                      onChange: (event) => updateEditor({ yFields: event.target.value ? [event.target.value] : [] }),
                    })),
                ),
                h('p', { className: 'ts-help' }, T(t, 'reports.field.heatmapHelp')),
              )
              : editor.chartType === 'sparkline' ? h('div', { className: 'ts-span2 ts-fieldSection' },
                h('div', { className: 'ts-fieldGrid' },
                  h(Field, { label: T(t, 'reports.field.xField'), htmlFor: 'ts-report-x' },
                    columnSelect({
                      id: 'ts-report-x', value: selectedX, autoName: autoXName,
                      onChange: (event) => updateEditor({ xField: event.target.value }),
                    })),
                  h(Field, { label: T(t, 'reports.field.sparkValue'), htmlFor: 'ts-report-stat-y' },
                    columnSelect({
                      id: 'ts-report-stat-y', value: selectedSingleValue, autoName: singleValueName, names: yOptionNames,
                      onChange: (event) => updateEditor({ yFields: event.target.value ? [event.target.value] : [] }),
                    })),
                ),
                h('p', { className: 'ts-help' }, T(t, 'reports.field.sparkHelp')),
              )
              : editor.chartType === 'pie' || editor.chartType === 'donut' ? h('div', { className: 'ts-span2 ts-fieldSection' },
                h('div', { className: 'ts-fieldGrid' },
                  h(Field, { label: T(t, 'reports.field.pieCategory'), htmlFor: 'ts-report-x' },
                    columnSelect({
                      id: 'ts-report-x', value: selectedX, autoName: pieAutoXName,
                      onChange: (event) => updateEditor({ xField: event.target.value }),
                    })),
                  h(Field, { label: T(t, 'reports.field.pieValue'), htmlFor: 'ts-report-stat-y' },
                    columnSelect({
                      id: 'ts-report-stat-y', value: selectedSingleValue, autoName: singleValueName, names: yOptionNames,
                      onChange: (event) => updateEditor({ yFields: event.target.value ? [event.target.value] : [] }),
                    })),
                ),
                h('p', { className: 'ts-help' }, T(t, 'reports.field.pieHelp')),
              )
              : editor.chartType === 'stat' || editor.chartType === 'gauge' || editor.chartType === 'tank' ? h('div', { className: 'ts-span2 ts-fieldSection' },
                h('div', { className: 'ts-field' },
                  h('label', { className: 'ts-sublabel', htmlFor: 'ts-report-stat-y' }, T(t, singleValueKey)),
                  columnSelect({
                    id: 'ts-report-stat-y', value: selectedSingleValue, autoName: singleValueName, names: yOptionNames,
                    onChange: (event) => updateEditor({ yFields: event.target.value ? [event.target.value] : [] }),
                  })),
                h('p', { className: 'ts-help' }, T(t, 'reports.field.yHelp')),
              )
              : h('div', { className: 'ts-span2 ts-fieldSection' },
                h('div', { className: 'ts-fieldGrid' },
                  h('div', null,
                    h('label', { className: 'ts-sublabel', htmlFor: 'ts-report-x' },
                      T(t, editor.chartType === 'scatter' ? 'reports.field.scatterX' : 'reports.field.xField')),
                    columnSelect({
                      id: 'ts-report-x', value: selectedX, autoName: autoXName,
                      names: editor.chartType === 'scatter' ? numericNames : colNames,
                      onChange: (event) => updateEditor({ xField: event.target.value }),
                    })),
                  h('div', null,
                    h('div', { className: 'ts-sublabel' }, T(t, 'reports.field.yFields')),
                    yCandidates.length === 0
                      ? h('p', { className: 'ts-help' }, T(t, 'reports.field.yNoPreview'))
                      : h('div', { className: 'ts-checkGrid', role: 'group', 'aria-label': T(t, 'reports.field.yFields') },
                        yCandidates.map(({ column }) => {
                          const checked = effectiveYNames.includes(column.name)
                          return h('label', { key: column.name, className: cx('ts-checkPill', checked && 'ts-checkPillOn') },
                            h('input', { type: 'checkbox', checked, onChange: () => toggleY(column.name) }),
                            h('span', null, column.name))
                        }))),
                ),
                h('p', { className: 'ts-help' }, yHelpText),
              ),
          ),
          h('div', { className: 'tsFormActions tsReportFormActions' },
            h('button', { type: 'button', className: 'ts-btn', onClick: closeEditor, disabled: saving }, T(t, 'cancel')),
            h('div', { className: 'tsFormActionRight' },
              h('button', { type: 'submit', className: 'ts-btn ts-btnPrimary', disabled: saving || previewLoading },
                saving ? h(Spinner) : h(Icon, { name: 'check', size: 14 }), T(t, saving ? 'saving' : RPC_ACTIONS.REPORTS_SAVE)),
            ),
          ),
        ),
        h('aside', { className: 'tsPreviewPanel', 'aria-label': T(t, 'reports.previewTitle') },
          h('div', { className: 'tsPreviewHead' },
            h('div', null,
              h('h3', { className: 'tsPreviewTitle' }, T(t, 'reports.previewTitle')),
              previewResult
                ? h('p', { className: 'tsPreviewMeta' },
                  T(t, 'reports.previewMeta', { rows: previewResult.rowCount, ms: Math.round(previewResult.elapsedMs) }),
                  previewResult.truncated ? ` · ${T(t, 'reports.previewTruncated', { rows: previewResult.rowCount })}` : '')
                : null,
            ),
            h('button', { type: 'button', className: 'ts-btn ts-btnPrimary', onClick: runPreview, disabled: previewLoading || saving },
              previewLoading ? h(Spinner) : h(Icon, { name: 'play', size: 14 }),
              T(t, previewLoading ? 'reports.previewing' : RPC_ACTIONS.REPORTS_PREVIEW)),
          ),
          stale ? h('div', { className: 'tsStaleNote', role: 'status' }, h(Icon, { name: 'refresh', size: 13 }), T(t, 'reports.previewStale')) : null,
          previewError ? h(Banner, { variant: 'error' }, previewError) : null,
          !stale && previewWarnings.length > 0
            ? h('div', { className: 'tsStaleNote', role: 'status', 'aria-label': T(t, 'reports.previewWarnings') },
              h(Icon, { name: 'spark', size: 13 }),
              h('div', null, previewWarnings.map((warning, index) => h('div', { key: warning.code || index }, warning.message))))
            : null,
          h('div', { className: 'tsPreviewBody' },
            previewLoading
              ? h('div', { className: 'ts-dataEmpty' }, h(Spinner), h('span', null, T(t, 'reports.previewing')))
              : previewResult
                ? h(DataView, {
                  result: previewResult,
                  chartType: editor.chartType,
                  xField: editor.xField,
                  yFields: editor.yFields,
                  gaugeMin: editor.gaugeMin,
                  gaugeMax: editor.gaugeMax,
                  gaugeWarn: editor.gaugeWarn,
                  gaugeDanger: editor.gaugeDanger,
                  unit: editor.unit,
                  seriesField: editor.seriesField,
                  severityField: editor.severityField,
                  messageField: editor.messageField,
                  stateField: editor.stateField,
                  histogramBins: editor.histogramBins,
                  t,
                })
                : !previewError
                  ? h('div', { className: 'ts-dataEmpty' }, h(Icon, { name: 'play', size: 24 }), h('span', null, T(t, 'reports.previewEmpty')))
                  : null,
          ),
        ),
      ),
    )
  }

  const advisorConnection = connectionById.get(advisorConnectionId) || null
  const advisorIsTdengine = advisorConnection ? advisorConnection.kind === 'tdengine' : false
  const advisorDefaultTable = advisorIsTdengine && advisorConnection ? (advisorConnection.superTable || '') : ''
  const advisorTablesLabel = T(t, advisorIsTdengine ? 'reports.advisor.tablesTd' : 'reports.advisor.tables')
  const advisorTableQuery = advisorTableSearch.trim().toLowerCase()
  const visibleAdvisorTables = advisorTableQuery === ''
    ? advisorTablesState.tables
    : advisorTablesState.tables.filter((name) => name.toLowerCase().includes(advisorTableQuery))
  const advisorTableLimitReached = advisorTables.length >= REPORT_ADVISOR_MAX_TABLES
  const advisorTablePicker = h('div', { className: 'tsAdvisorTables' },
    h('div', { className: 'tsAdvisorTablesHead' },
      h('div', { className: 'ts-label' }, advisorTablesLabel),
      advisorTables.length > 0
        ? h('span', { className: 'tsAdvisorTablesCount' }, T(t, 'reports.advisor.tablesSelected', { count: advisorTables.length }))
        : null,
      advisorTables.length > 0
        ? h('button', {
          type: 'button', className: 'ts-btn ts-btnSmall',
          onClick: () => setAdvisorTables([]), disabled: advisorSending,
        }, T(t, 'reports.advisor.tablesClear'))
        : null),
    advisorDefaultTable && !advisorTablesState.error
      ? h('p', { className: 'ts-help' }, T(t, 'reports.advisor.superTableHint', { name: advisorDefaultTable }))
      : null,
    h('p', { className: 'ts-help' }, T(t, advisorIsTdengine ? 'reports.advisor.tablesHelpTd' : 'reports.advisor.tablesHelp', { max: REPORT_ADVISOR_MAX_TABLES })),
    advisorTablesState.loading
      ? h('div', { className: 'tsAdvisorTablesState', role: 'status' },
        h(Spinner), h('span', null, T(t, 'reports.advisor.tablesLoading')))
      : advisorTablesState.error
        ? h('p', { className: 'ts-help tsDangerText' }, T(t, 'reports.advisor.tablesError', { message: advisorTablesState.error }))
        : advisorTablesState.tables.length === 0
          ? h('p', { className: 'ts-help' }, T(t, advisorIsTdengine ? 'reports.advisor.tablesEmptyTd' : 'reports.advisor.tablesEmpty'))
          : [
            advisorTablesState.tables.length > REPORT_ADVISOR_MAX_TABLES
              ? h('input', {
                key: 'search', type: 'search', className: 'ts-input tsAdvisorTablesSearch',
                value: advisorTableSearch, disabled: advisorSending,
                placeholder: T(t, 'reports.advisor.tablesSearch'),
                'aria-label': T(t, 'reports.advisor.tablesSearch'),
                onChange: (event) => setAdvisorTableSearch(event.target.value),
              })
              : null,
            h('div', {
              key: 'grid', className: 'ts-checkGrid tsAdvisorTablesGrid',
              role: 'group', 'aria-label': advisorTablesLabel,
            },
            visibleAdvisorTables.length === 0
              ? h('p', { className: 'ts-help' }, T(t, 'reports.advisor.tablesNoMatch'))
              : visibleAdvisorTables.map((name) => {
                const checked = advisorTables.includes(name)
                const disabled = advisorSending || (!checked && advisorTableLimitReached)
                return h('label', {
                  key: name,
                  className: cx('ts-checkPill', checked && 'ts-checkPillOn', !checked && advisorTableLimitReached && 'ts-checkPillDisabled'),
                },
                h('input', { type: 'checkbox', checked, disabled, onChange: () => toggleAdvisorTable(name) }),
                h('span', null, name))
              })),
            advisorTablesState.truncated
              ? h('p', { key: 'truncated', className: 'ts-help' }, T(t, 'reports.advisor.tablesTruncated', { count: advisorTablesState.tableCount }))
              : null,
          ],
    )

  return h('section', { className: 'tsSection' },
    h('div', { className: 'tsSectionHead' },
      h('div', null,
        h('h2', { className: 'tsSectionTitle' }, T(t, 'reports.title')),
        h('p', { className: 'tsSectionSub' }, T(t, 'reports.subtitle')),
      ),
      h('div', { className: 'tsHeadActions' },
        h('button', {
          type: 'button', className: 'ts-btn', onClick: openAdvisor,
          disabled: connections.length === 0 || advisorSending,
          title: T(t, 'reports.advisor.hint'),
          'aria-expanded': advisorOpen,
        }, h(Icon, { name: 'spark', size: 14 }), T(t, 'reports.advisor.action')),
        h('button', { type: 'button', className: 'ts-btn', onClick: refreshList, disabled: refreshing },
          refreshing ? h(Spinner) : h(Icon, { name: 'refresh', size: 14 }), T(t, refreshing ? 'refreshing' : 'refresh')),
        h('button', {
          type: 'button', className: 'ts-btn ts-btnPrimary', onClick: openNew, disabled: connections.length === 0,
        }, h(Icon, { name: 'plus', size: 14 }), T(t, 'reports.new')),
      ),
    ),
    flash ? h(Banner, { variant: 'success', onClose: () => setFlash(''), closeLabel: T(t, 'common.close') }, flash) : null,
    listError ? h(Banner, { variant: 'error', onClose: () => setListError(''), closeLabel: T(t, 'common.close') }, listError) : null,
    advisorOpen ? h('form', { className: 'tsAdvisorBar', onSubmit: submitAdvisor },
      h('div', { className: 'tsAdvisorHead' },
        h('strong', null, T(t, 'reports.advisor.title')),
        h('span', { className: 'ts-help' }, T(t, 'reports.advisor.desc'))),
      advisorError ? h(Banner, { variant: 'error', onClose: () => setAdvisorError(''), closeLabel: T(t, 'common.close') }, advisorError) : null,
      h('div', { className: 'tsAdvisorFields' },
        h(Field, { label: T(t, 'reports.advisor.connection'), htmlFor: 'ts-advisor-connection' },
          h('select', {
            id: 'ts-advisor-connection', className: 'ts-input ts-select', value: advisorConnectionId,
            disabled: advisorSending,
            onChange: (event) => changeAdvisorConnection(event.target.value),
          },
          connections.map((connection) => h('option', { key: connection.id, value: connection.id },
            `${connection.name} · ${T(t, connection.kind === 'tdengine' ? 'conn.kind.tdengine' : 'conn.kind.influxdb3')} · ${connection.database}`)))),
        h(Field, { label: T(t, 'reports.advisor.note'), htmlFor: 'ts-advisor-note' },
          h('input', {
            id: 'ts-advisor-note', className: 'ts-input', type: 'text', value: advisorNote, maxLength: 200,
            disabled: advisorSending,
            placeholder: T(t, 'reports.advisor.notePlaceholder'),
            onChange: (event) => setAdvisorNote(event.target.value),
          }))),
      advisorTablePicker,
      h('div', { className: 'tsAdvisorActions' },
        h('button', { type: 'button', className: 'ts-btn', onClick: closeAdvisor, disabled: advisorSending },
          T(t, 'cancel')),
        h('button', { type: 'submit', className: 'ts-btn ts-btnPrimary', disabled: advisorSending },
          advisorSending ? h(Spinner) : h(Icon, { name: 'spark', size: 14 }),
          T(t, advisorSending ? 'reports.advisor.sending' : 'reports.advisor.send')))) : null,
    h(ReportSuggestionsSection, {
      suggestions,
      connectionById,
      t,
      busy: suggestionBusy,
      onAccept: acceptSuggestion,
      onDismiss: dismissSuggestion,
      onClear: clearSuggestions,
      focusTick: focusSuggestionsTick,
    }),
    connections.length > 0 && reports.length > 0 ? h('div', { className: 'tsFilterBar', role: 'search' },
      h('input', {
        type: 'search', className: 'ts-input tsFilterSearch', value: search,
        placeholder: T(t, 'reports.searchPlaceholder'),
        'aria-label': T(t, 'reports.searchPlaceholder'),
        onChange: (event) => setSearch(event.target.value),
      }),
      h('select', {
        className: 'ts-input ts-select tsFilterSelect', value: filterConnectionId,
        'aria-label': T(t, 'reports.filter.allConnections'),
        onChange: (event) => setFilterConnectionId(event.target.value),
      },
      h('option', { value: '' }, T(t, 'reports.filter.allConnections')),
      connections.map((connection) => h('option', { key: connection.id, value: connection.id }, connection.name))),
      h('select', {
        className: 'ts-input ts-select tsFilterSelect', value: filterChartType,
        'aria-label': T(t, 'reports.filter.allChartTypes'),
        onChange: (event) => setFilterChartType(event.target.value),
      },
      h('option', { value: '' }, T(t, 'reports.filter.allChartTypes')),
      REPORT_CHART_TYPES.map((type) => h('option', { key: type, value: type }, T(t, `chart.${type}`)))),
      h('select', {
        className: 'ts-input ts-select tsFilterSelect', value: sortMode,
        'aria-label': T(t, 'reports.sort.label'),
        onChange: (event) => setSortMode(event.target.value),
      },
      h('option', { value: 'recent' }, T(t, 'reports.sort.recent')),
      h('option', { value: 'name' }, T(t, 'reports.sort.name'))),
      h('span', { className: 'tsFilterCount', role: 'status' },
        T(t, 'reports.filter.count', { shown: visibleReports.length, total: reports.length })),
      filtersActive ? h('button', { type: 'button', className: 'ts-btn ts-btnSmall', onClick: clearFilters },
        T(t, 'reports.filter.clear')) : null,
    ) : null,
    connections.length === 0
      ? h(EmptyState, {
        icon: 'database',
        title: T(t, 'reports.noConnectionsTitle'),
        description: T(t, 'reports.noConnectionsDesc'),
        action: h('button', { type: 'button', className: 'ts-btn ts-btnPrimary', onClick: () => setActiveTab('connections') },
          h(Icon, { name: 'arrowRight', size: 14 }), T(t, 'reports.goConnections')),
      })
      : reports.length === 0
        ? h(EmptyState, {
          icon: 'chart',
          title: T(t, 'reports.emptyTitle'),
          description: T(t, 'reports.emptyDesc'),
          action: h('button', { type: 'button', className: 'ts-btn ts-btnPrimary', onClick: openNew },
            h(Icon, { name: 'plus', size: 14 }), T(t, 'reports.emptyCta')),
        })
        : visibleReports.length === 0
          ? h(EmptyState, {
            icon: 'chart',
            title: T(t, 'reports.filter.emptyTitle'),
            description: T(t, 'reports.filter.emptyDesc'),
            action: h('button', { type: 'button', className: 'ts-btn ts-btnPrimary', onClick: clearFilters },
              T(t, 'reports.filter.clear')),
          })
          : h('div', { className: 'tsCardGrid tsReportGrid' }, visibleReports.map((report) => {
          const connection = connectionById.get(report.connectionId)
          const usage = reportUsageById.get(report.id) || NO_USAGE
          const chartType = report.chartType || 'line'
          const hasDescription = Boolean(report.description)
          return h('article', {
            key: report.id,
            className: 'tsCard tsReportCard',
            'data-chart-type': chartType,
          },
          h('div', { className: 'tsReportHead' },
            h('div', { className: 'tsReportLead' },
              h('div', { className: 'tsReportGlyph', 'aria-hidden': true }, h(ReportTypeGlyph, { type: chartType })),
              h('div', { className: 'tsReportHeading' },
                h('div', { className: 'tsCardTitleRow' },
                  h('h3', { className: 'tsCardTitle tsReportTitle', title: report.name }, report.name),
                  h('span', { className: 'tsBadge tsReportBadge' }, chartTypeLabel(t, chartType)),
                ),
                h('p', {
                  className: cx('tsReportDesc', !hasDescription && 'tsReportDescEmpty'),
                  title: hasDescription ? report.description : undefined,
                }, hasDescription ? report.description : T(t, 'reports.noDescription')),
              ),
            ),
            h('div', { className: 'tsCardActions tsReportActions' },
              confirmDeleteId === report.id
                ? h(React.Fragment, null,
                  h('button', { type: 'button', className: 'ts-btn ts-btnDanger ts-btnSmall', onClick: () => removeReport(report.id) }, T(t, 'reports.confirmDelete')),
                  h('button', { type: 'button', className: 'ts-btn ts-btnSmall', onClick: () => setConfirmDeleteId(null) }, T(t, 'cancel')))
                : h(React.Fragment, null,
                  h('button', { type: 'button', className: 'ts-btn ts-btnSmall tsReportEdit', onClick: () => openEdit(report) },
                    h(Icon, { name: 'edit', size: 13 }), T(t, 'edit')),
                  h('button', {
                    type: 'button', className: 'ts-iconBtn ts-iconBtnDanger tsReportDelete',
                    onClick: () => setConfirmDeleteId(report.id),
                    'aria-label': T(t, 'delete'), title: T(t, 'delete'),
                  }, h(Icon, { name: 'trash', size: 15 }))),
            ),
          ),
          confirmDeleteId === report.id
            ? h('div', { className: 'tsDeleteNotice', role: 'status' },
              usage.widgets > 0
                ? T(t, 'reports.deleteUsage', { dashboards: usage.dashboards, widgets: usage.widgets })
                : T(t, 'reports.deleteUsageNone'))
            : null,
          h('div', { className: 'tsReportMeta' },
            h('span', { className: cx('tsReportSource', !connection && 'tsDangerText') },
              h(Icon, { name: 'database', size: 13 }),
              h('span', { className: 'tsConnectionName' }, connection ? connection.name : T(t, 'reports.connectionMissing')),
            ),
            h('span', { className: 'tsDot', 'aria-hidden': true }, '·'),
            h('span', { className: cx('tsReportDb', !connection && 'tsDangerText') }, connection ? connection.database : '—'),
            usage.dashboards > 0
              ? h('span', { className: 'tsReportUsage', title: T(t, 'reports.usageShort', { count: usage.dashboards }) },
                h(Icon, { name: 'dashboard', size: 12 }),
                T(t, 'reports.usageShort', { count: usage.dashboards }))
              : null,
          ),
          h('div', { className: 'tsSqlBlock' },
            h('div', { className: 'tsSqlBlockHead' },
              h(Icon, { name: 'lock', size: 11 }),
              h('span', null, T(t, 'reports.sqlReadOnly')),
              h('span', { className: 'tsSqlBlockType', 'aria-hidden': true }, 'SQL'),
            ),
            h('pre', { className: 'tsSqlSnippet', tabIndex: 0, title: report.sql }, report.sql),
          ))
        })),
  )
}
