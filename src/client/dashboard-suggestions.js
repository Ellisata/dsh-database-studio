/**
 * "AI 推荐（待确认）" section for the Dashboards page. Suggestions submitted
 * by the db_propose_dashboard agent tool render here as real previews: each
 * widget runs its saved report through the same query RPC and chart renderers
 * as the dashboard itself; the user confirms a suggestion to save it as a
 * dashboard or dismisses it.
 */

import { h, useState, useEffect, useRef } from './runtime.js'
import { T, cx } from './utils.js'
import { requestFrame } from './host-adapter.js'
import { Icon, Spinner, useInView } from './ui.js'
import { WidgetData } from './dashboard-widget.js'
import { dashboardRefreshLabel, dashboardTimeRangeLabel } from './dashboard-logic.js'
import { chartTypeLabel } from './report-logic.js'
import { DASHBOARD_COCKPIT_LABEL_KEYS } from './constants.js'
import { sortWidgetsByPosition } from '../../shared/dashboard-grid.js'
import { normalizeDashboardRefreshInterval } from '../../shared/dashboard-policy.js'
import { normalizeDashboardTimeRange } from '../../shared/time-range.js'

function suggestionThemeLabel(t, theme) {
  if (theme === 'classic' || !theme) return T(t, 'dash.themeClassic')
  if (theme === 'custom') return T(t, 'dash.themeCustom')
  if (DASHBOARD_COCKPIT_LABEL_KEYS[theme]) return T(t, DASHBOARD_COCKPIT_LABEL_KEYS[theme])
  if (['sea', 'forest', 'amber', 'violet'].includes(theme)) return T(t, `dash.themePreset.${theme}`)
  return theme
}

function SuggestionWidgetPreview({ widget, report, timeRange, t, theme }) {
  const span = Math.max(3, Math.min(12, Number(widget.w) || 6))
  if (!report) {
    return h('div', {
      className: 'tsDashSuggestWidget tsWidgetMissing',
      style: { gridColumn: `span ${span}` },
    }, h('div', { className: 'tsDashSuggestWidgetHead' },
      h('span', { className: 'tsDashSuggestWidgetTitle tsDangerText' }, T(t, 'dash.widgetMissingReport'))))
  }
  const chartType = report.chartType || 'line'
  return h('div', {
    className: 'tsDashSuggestWidget',
    'data-chart-type': chartType,
    style: { gridColumn: `span ${span}` },
  },
  h('div', { className: 'tsDashSuggestWidgetHead' },
    h('span', { className: 'tsDashSuggestWidgetTitle', title: report.name }, report.name),
    h('span', { className: 'tsBadge' }, chartTypeLabel(t, chartType)),
  ),
  h('div', { className: 'tsDashSuggestWidgetBody' },
    h(WidgetData, { report, refreshNonce: 0, refreshIntervalMs: 0, timeRange, t, theme })),
  )
}

function DashboardSuggestionCard({ suggestion, reportById, t, busy, onAccept, onDismiss }) {
  const widgets = sortWidgetsByPosition(Array.isArray(suggestion.widgets) ? suggestion.widgets : [])
  const theme = suggestion.theme || 'classic'
  const refreshSeconds = normalizeDashboardRefreshInterval(suggestion.refreshIntervalSec)
  const timeRange = normalizeDashboardTimeRange(suggestion.timeRange)
  const description = suggestion.description || ''
  const cardRef = useRef(null)
  const visible = useInView(cardRef)
  return h('article', { ref: cardRef, className: 'tsCard tsReportCard tsSuggestionCard tsDashSuggestionCard', 'data-chart-type': theme },
    h('div', { className: 'tsReportHead' },
      h('div', { className: 'tsReportLead' },
        h('div', { className: 'tsReportGlyph', 'aria-hidden': true }, h(Icon, { name: 'dashboard', size: 18 })),
        h('div', { className: 'tsReportHeading' },
          h('div', { className: 'tsCardTitleRow' },
            h('h3', { className: 'tsCardTitle tsReportTitle', title: suggestion.name }, suggestion.name),
            h('span', { className: 'tsBadge tsReportBadge' }, suggestionThemeLabel(t, theme)),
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
        }, h(Icon, { name: 'check', size: 13 }), T(t, 'dash.suggestions.accept')),
        h('button', {
          type: 'button', className: 'ts-btn ts-btnSmall', disabled: busy,
          onClick: () => onDismiss(suggestion),
        }, T(t, 'dash.suggestions.dismiss')),
      ),
    ),
    h('div', { className: 'tsReportMeta' },
      h('span', { className: 'tsReportDb' }, T(t, 'dash.suggestions.widgetCount', { count: widgets.length })),
      h('span', { className: 'tsDot', 'aria-hidden': true }, '·'),
      h('span', { className: 'tsReportDb' }, refreshSeconds > 0
        ? T(t, 'dash.suggestions.refreshInterval', { interval: dashboardRefreshLabel(t, refreshSeconds) })
        : T(t, 'dash.suggestions.noRefresh')),
      h('span', { className: 'tsDot', 'aria-hidden': true }, '·'),
      h('span', { className: 'tsReportDb' }, T(t, 'dash.suggestions.timeRange', {
        range: dashboardTimeRangeLabel(t, timeRange),
      })),
      h('span', { className: 'tsBadge tsSuggestionTag' }, T(t, 'dash.suggestions.pendingTag')),
    ),
    h('div', { className: 'tsDashSuggestPreview', 'aria-label': T(t, 'dash.suggestions.previewAria') },
      visible
        ? widgets.map((widget) => h(SuggestionWidgetPreview, {
          key: widget.id || widget.reportId,
          widget,
          report: reportById.get(widget.reportId),
          timeRange,
          t,
          theme,
        }))
        : h('div', { className: 'tsDashSuggestWidgetPlaceholder ts-dataEmpty', role: 'status' },
          h(Spinner), h('span', null, T(t, 'chart.loading')))),
  )
}

export function DashboardSuggestionsSection({
  suggestions, reportById, t, busy, onAccept, onDismiss, onClear, focusTick = 0,
}) {
  if (!Array.isArray(suggestions) || suggestions.length === 0) return null
  return h(DashboardSuggestionsContent, {
    suggestions,
    reportById,
    t,
    busy,
    onAccept,
    onDismiss,
    onClear,
    focusTick,
  })
}

function DashboardSuggestionsContent({
  suggestions, reportById, t, busy, onAccept, onDismiss, onClear, focusTick,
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
    id: 'ts-dashboard-suggestions',
    ref: sectionRef,
    tabIndex: -1,
    className: cx('tsSuggestionSection', highlighted && 'tsSuggestionSectionFocus'),
    'aria-label': T(t, 'dash.suggestions.title'),
  },
    h('div', { className: 'tsSuggestionHead' },
      h('div', { className: 'tsSuggestionHeading' },
        h('h3', { className: 'tsSuggestionTitle' },
          h(Icon, { name: 'spark', size: 15 }),
          T(t, 'dash.suggestions.title'),
          h('span', { className: 'tsBadge tsSuggestionCount' }, suggestions.length),
        ),
        h('p', { className: 'tsSuggestionHelp' }, T(t, 'dash.suggestions.help')),
      ),
      h('button', {
        type: 'button', className: 'ts-btn ts-btnSmall', onClick: onClear, disabled: busy,
      }, h(Icon, { name: 'trash', size: 13 }), T(t, 'dash.suggestions.clear')),
    ),
    h('div', { className: 'tsSuggestionList' }, suggestions.map((suggestion) =>
      h(DashboardSuggestionCard, {
        key: suggestion.id,
        suggestion,
        reportById,
        t,
        busy,
        onAccept,
        onDismiss,
      }))),
  )
}
