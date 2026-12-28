/**
 * "AI 推荐（待确认）" section for the Reports page. Suggestions submitted by
 * the db_propose_report agent tool render here as cards with a real chart
 * preview (the same preview RPC and chart renderers as the report editor);
 * the user confirms a suggestion to save it as a report or dismisses it.
 */

import { RPC_ACTIONS } from '../../shared/rpc-actions.js'
import { h, useState, useEffect, useRef } from './runtime.js'
import { T, cx, errorMessage } from './utils.js'
import { callApi } from './api.js'
import { requestFrame } from './host-adapter.js'
import { DataView } from './charts.js'
import { Icon, Spinner, useInView } from './ui.js'
import { chartTypeLabel } from './report-logic.js'
import { ReportTypeGlyph } from './report-glyph.js'

function SuggestionPreview({ suggestion, t }) {
  const [preview, setPreview] = useState({ loading: true, result: null, error: '' })
  const rootRef = useRef(null)
  const visible = useInView(rootRef)
  useEffect(() => {
    // Only query the database for previews that are near the viewport; a long
    // pending-suggestion list must not launch every SQL query on page open.
    if (!visible) return undefined
    let cancelled = false
    const controller = new AbortController()
    setPreview({ loading: true, result: null, error: '' })
    callApi(
      RPC_ACTIONS.REPORTS_PREVIEW,
      { connectionId: suggestion.connectionId, sql: suggestion.sql },
      { signal: controller.signal },
    ).then((result) => {
      if (cancelled || controller.signal.aborted) return
      setPreview({ loading: false, result, error: '' })
    }).catch((error) => {
      if (cancelled || controller.signal.aborted || (error && error.name === 'AbortError')) return
      setPreview({ loading: false, result: null, error: errorMessage(error) })
    })
    return () => {
      cancelled = true
      controller.abort()
    }
  }, [visible, suggestion.connectionId, suggestion.sql])

  if (!visible || preview.loading) {
    return h('div', { ref: rootRef, className: 'tsSuggestionPreview ts-dataEmpty', role: 'status' },
      h(Spinner), h('span', null, T(t, 'reports.suggestions.previewing')))
  }
  if (preview.error) {
    return h('div', { ref: rootRef, className: 'tsSuggestionPreview ts-dataEmpty' },
      h('span', { className: 'tsDangerText' },
        T(t, 'reports.suggestions.previewError', { message: preview.error })))
  }
  return h('div', { ref: rootRef, className: 'tsSuggestionPreview' }, h(DataView, {
    result: preview.result,
    chartType: suggestion.chartType || 'line',
    xField: suggestion.xField || '',
    yFields: Array.isArray(suggestion.yFields) ? suggestion.yFields : [],
    gaugeMin: suggestion.gaugeMin,
    gaugeMax: suggestion.gaugeMax,
    gaugeWarn: suggestion.gaugeWarn,
    gaugeDanger: suggestion.gaugeDanger,
    unit: suggestion.unit || '',
    seriesField: suggestion.seriesField || '',
    severityField: suggestion.severityField || '',
    messageField: suggestion.messageField || '',
    stateField: suggestion.stateField || '',
    histogramBins: suggestion.histogramBins,
    t,
  }))
}

function ReportSuggestionCard({ suggestion, connection, t, busy, onAccept, onDismiss }) {
  const chartType = suggestion.chartType || 'line'
  const description = suggestion.description || ''
  return h('article', { className: 'tsCard tsReportCard tsSuggestionCard', 'data-chart-type': chartType },
    h('div', { className: 'tsReportHead' },
      h('div', { className: 'tsReportLead' },
        h('div', { className: 'tsReportGlyph', 'aria-hidden': true }, h(ReportTypeGlyph, { type: chartType })),
        h('div', { className: 'tsReportHeading' },
          h('div', { className: 'tsCardTitleRow' },
            h('h3', { className: 'tsCardTitle tsReportTitle', title: suggestion.name }, suggestion.name),
            h('span', { className: 'tsBadge tsReportBadge' }, chartTypeLabel(t, chartType)),
          ),
          h('p', {
            className: cx('tsReportDesc', !description && 'tsReportDescEmpty'),
            title: description || undefined,
          }, description || T(t, 'reports.noDescription')),
        ),
      ),
      h('div', { className: 'tsCardActions tsReportActions' },
        h('button', {
          type: 'button', className: 'ts-btn ts-btnPrimary ts-btnSmall', disabled: busy,
          onClick: () => onAccept(suggestion),
        }, h(Icon, { name: 'check', size: 13 }), T(t, 'reports.suggestions.accept')),
        h('button', {
          type: 'button', className: 'ts-btn ts-btnSmall', disabled: busy,
          onClick: () => onDismiss(suggestion),
        }, T(t, 'reports.suggestions.dismiss')),
      ),
    ),
    h('div', { className: 'tsReportMeta' },
      h('span', { className: cx('tsReportSource', !connection && 'tsDangerText') },
        h(Icon, { name: 'database', size: 13 }),
        h('span', { className: 'tsConnectionName' }, connection ? connection.name : T(t, 'reports.connectionMissing')),
      ),
      h('span', { className: 'tsDot', 'aria-hidden': true }, '·'),
      h('span', { className: 'tsReportDb' }, connection ? connection.database : '—'),
      h('span', { className: 'tsBadge tsSuggestionTag' }, T(t, 'reports.suggestions.pendingTag')),
    ),
    h(SuggestionPreview, { suggestion, t }),
    h('div', { className: 'tsSqlBlock' },
      h('div', { className: 'tsSqlBlockHead' },
        h(Icon, { name: 'lock', size: 11 }),
        h('span', null, T(t, 'reports.sqlReadOnly')),
        h('span', { className: 'tsSqlBlockType', 'aria-hidden': true }, 'SQL'),
      ),
      h('pre', { className: 'tsSqlSnippet', tabIndex: 0, title: suggestion.sql }, suggestion.sql),
    ),
  )
}

export function ReportSuggestionsSection({
  suggestions, connectionById, t, busy, onAccept, onDismiss, onClear, focusTick = 0,
}) {
  if (!Array.isArray(suggestions) || suggestions.length === 0) return null
  return h(ReportSuggestionsContent, {
    suggestions,
    connectionById,
    t,
    busy,
    onAccept,
    onDismiss,
    onClear,
    focusTick,
  })
}

function ReportSuggestionsContent({
  suggestions, connectionById, t, busy, onAccept, onDismiss, onClear, focusTick,
}) {
  const sectionRef = useRef(null)
  const [highlighted, setHighlighted] = useState(false)
  useEffect(() => {
    if (!focusTick) return undefined
    let cancelled = false
    let highlightTimer
    requestFrame(() => {
      if (cancelled) return
      const element = sectionRef.current
      if (!element) return
      if (typeof element.scrollIntoView === 'function') {
        try {
          element.scrollIntoView({ block: 'start', behavior: 'smooth' })
        } catch {
          element.scrollIntoView()
        }
      }
      if (typeof element.focus === 'function') {
        try {
          element.focus({ preventScroll: true })
        } catch {
          element.focus()
        }
      }
      setHighlighted(true)
      highlightTimer = setTimeout(() => { if (!cancelled) setHighlighted(false) }, 1800)
    })
    return () => {
      cancelled = true
      if (highlightTimer) clearTimeout(highlightTimer)
    }
  }, [focusTick])
  return h('section', {
    id: 'ts-report-suggestions',
    ref: sectionRef,
    tabIndex: -1,
    className: cx('tsSuggestionSection', highlighted && 'tsSuggestionSectionFocus'),
    'aria-label': T(t, 'reports.suggestions.title'),
  },
    h('div', { className: 'tsSuggestionHead' },
      h('div', { className: 'tsSuggestionHeading' },
        h('h3', { className: 'tsSuggestionTitle' },
          h(Icon, { name: 'spark', size: 15 }),
          T(t, 'reports.suggestions.title'),
          h('span', { className: 'tsBadge tsSuggestionCount' }, suggestions.length),
        ),
        h('p', { className: 'tsSuggestionHelp' }, T(t, 'reports.suggestions.help')),
      ),
      h('button', {
        type: 'button', className: 'ts-btn ts-btnSmall', onClick: onClear, disabled: busy,
      }, h(Icon, { name: 'trash', size: 13 }), T(t, 'reports.suggestions.clear')),
    ),
    h('div', { className: 'tsCardGrid tsReportGrid tsSuggestionGrid' }, suggestions.map((suggestion) =>
      h(ReportSuggestionCard, {
        key: suggestion.id,
        suggestion,
        connection: connectionById.get(suggestion.connectionId),
        t,
        busy,
        onAccept,
        onDismiss,
      }))),
  )
}
