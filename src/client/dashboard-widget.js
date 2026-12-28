/**
 * Dashboard widget components: the per-widget data loader (with interval
 * polling and non-blocking refresh errors) and the draggable/resizable widget
 * frame used by the dashboard grid.
 */

import { RPC_ACTIONS } from '../../shared/rpc-actions.js'
import { DASH_ROW_HEIGHT, DASH_GAP } from './constants.js'
import { h, useState, useEffect, useRef, useMemo } from './runtime.js'
import { T, cx, errorMessage } from './utils.js'
import { callApi } from './api.js'
import { DataView } from './charts.js'
import { Icon, GripIcon, Spinner } from './ui.js'
import { dashboardRefreshMode, startDashboardPolling } from './dashboard-logic.js'
import { normalizeDashboardTimeRange } from '../../shared/time-range.js'

export function WidgetData({ report, refreshNonce, refreshIntervalMs = 0, timeRange, t, theme }) {
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')
  const [retryNonce, setRetryNonce] = useState(0)
  const [pollNonce, setPollNonce] = useState(0)
  const yKey = Array.isArray(report.yFields) ? report.yFields.join('\u0000') : ''
  const activeTimeRange = normalizeDashboardTimeRange(timeRange)
  const sourceKey = JSON.stringify([
    report.id, report.sql, report.connectionId, report.chartType, report.xField, yKey, activeTimeRange,
  ])
  const sourceKeyRef = useRef(null)

  useEffect(() => {
    let alive = true
    const controller = new AbortController()
    const sourceChanged = sourceKeyRef.current !== sourceKey
    sourceKeyRef.current = sourceKey
    if (sourceChanged) {
      setResult(null)
      setRefreshing(false)
    }
    if (dashboardRefreshMode(sourceChanged, result !== null) === 'loading') {
      setLoading(true)
      setError('')
    } else {
      // Keep the last chart visible while its data is refreshed. Replacing
      // it with a loading placeholder on every poll makes the dashboard flash.
      setRefreshing(true)
    }
    callApi(RPC_ACTIONS.REPORTS_RUN, { id: report.id, timeRange: activeTimeRange }, { signal: controller.signal }).then((value) => {
      if (!alive || controller.signal.aborted) return
      setResult(value)
      setError('')
    }).catch((err) => {
      if (!alive || controller.signal.aborted) return
      setError(errorMessage(err))
    }).finally(() => {
      if (alive && !controller.signal.aborted) {
        setLoading(false)
        setRefreshing(false)
      }
    })
    return () => {
      alive = false
      controller.abort()
    }
  }, [sourceKey, refreshNonce, retryNonce, pollNonce])

  useEffect(() => {
    if (!refreshIntervalMs || refreshIntervalMs <= 0 || loading || refreshing) return undefined
    return startDashboardPolling({
      intervalMs: refreshIntervalMs,
      refresh: async () => { setPollNonce((value) => value + 1) },
    })
  }, [
    refreshIntervalMs, loading, refreshing, report.id, report.sql, report.connectionId,
    report.chartType, report.xField, yKey, activeTimeRange, refreshNonce, retryNonce,
  ])

  if (result === null) {
    if (error) {
      return h('div', { className: 'tsWidgetError', role: 'alert' },
        h(Icon, { name: 'close', size: 16 }),
        h('p', null, error),
        h('button', { type: 'button', className: 'ts-btn ts-btnSmall', onClick: () => setRetryNonce((value) => value + 1) },
          h(Icon, { name: 'refresh', size: 13 }), T(t, 'chart.retry')))
    }
    return h('div', { className: 'ts-dataEmpty' }, h(Spinner), h('span', null, T(t, 'chart.loading')))
  }
  return h('div', { className: 'tsWidgetData', 'aria-busy': refreshing ? 'true' : undefined },
    error ? h('div', { className: 'tsWidgetRefreshError', role: 'alert', title: error },
      h(Icon, { name: 'close', size: 12 }),
      h('span', { className: 'tsWidgetRefreshErrorText' }, T(t, 'chart.refreshFailed', { message: error })),
      h('button', {
        type: 'button', className: 'ts-iconBtn tsWidgetRefreshRetry',
        'aria-label': T(t, 'chart.retry'), title: T(t, 'chart.retry'),
        onClick: () => setRetryNonce((value) => value + 1),
      }, h(Icon, { name: 'refresh', size: 12 })),
    ) : null,
    h(DataView, {
      result, chartType: report.chartType || 'line',
      xField: report.xField || '', yFields: Array.isArray(report.yFields) ? report.yFields : [], t,
      cockpit: theme === 'cockpit',
      gaugeMin: report.gaugeMin,
      gaugeMax: report.gaugeMax,
      gaugeWarn: report.gaugeWarn,
      gaugeDanger: report.gaugeDanger,
      unit: report.unit,
      seriesField: report.seriesField || '',
      severityField: report.severityField || '',
      messageField: report.messageField || '',
      stateField: report.stateField || '',
      histogramBins: report.histogramBins,
    }))
}

export function DashboardWidgetCard({
  widget, report, editing, t, canvasRef, refreshNonce, refreshIntervalMs, timeRange, theme,
  onResize, onRemove, onMove, onWidgetPointerDown, dragging, dropTarget,
}) {
  const resizeRef = useRef(null)
  const minHeight = report && report.chartType === 'stat' ? 2 : 4
  // Keep the widget data subtree stable across layout/drag preview renders.
  const widgetBody = useMemo(
    () => (report
      ? h(WidgetData, { report, refreshNonce, refreshIntervalMs, timeRange, t, theme })
      : null),
    [report, refreshNonce, refreshIntervalMs, timeRange, t, theme],
  )

  if (!report) {
    return h('article', {
      className: cx('tsWidget', 'tsWidgetMissing'),
      'data-widget-id': widget.id,
      style: {
        gridColumn: `${(Number(widget.x) || 0) + 1} / span ${widget.w}`,
        gridRow: `${(Number(widget.y) || 0) + 1} / span ${widget.h}`,
      },
    },
    h('header', { className: 'tsWidgetHead' },
      h('div', { className: 'tsWidgetTitle tsDangerText' }, T(t, 'dash.widgetMissingReport')),
      editing ? h('button', {
        type: 'button', className: 'ts-iconBtn ts-iconBtnDanger',
        'aria-label': T(t, 'dash.remove'), title: T(t, 'dash.remove'),
        onClick: () => onRemove(widget.id),
      }, h(Icon, { name: 'trash', size: 15 })) : null,
    ))
  }

  const beginResize = (event) => {
    if (!editing || (event.pointerType === 'mouse' && event.button !== 0)) return
    event.preventDefault()
    event.stopPropagation()
    if (event.currentTarget && typeof event.currentTarget.focus === 'function') {
      try { event.currentTarget.focus({ preventScroll: true }) } catch { /* focus is optional */ }
    }
    if (event.currentTarget.setPointerCapture) {
      try { event.currentTarget.setPointerCapture(event.pointerId) } catch { /* optional */ }
    }
    resizeRef.current = {
      pointerId: event.pointerId, startX: event.clientX, startY: event.clientY,
      startW: widget.w, startH: widget.h, lastW: widget.w, lastH: widget.h,
    }
  }
  const moveResize = (event) => {
    const state = resizeRef.current
    if (!state || state.pointerId !== event.pointerId) return
    event.preventDefault()
    const grid = canvasRef.current ? canvasRef.current.querySelector('.tsDashGrid') : null
    const gridWidth = grid ? grid.clientWidth : 600
    const columnWidth = Math.max(1, gridWidth / 12)
    const nextW = Math.max(3, Math.min(12, Math.round(state.startW + (event.clientX - state.startX) / columnWidth)))
    const nextH = Math.max(minHeight, Math.min(8, Math.round(state.startH + (event.clientY - state.startY) / (DASH_ROW_HEIGHT + DASH_GAP))))
    if (nextW === state.lastW && nextH === state.lastH) return
    state.lastW = nextW
    state.lastH = nextH
    onResize(widget.id, nextW, nextH)
  }
  const finishResize = (event) => {
    const state = resizeRef.current
    if (!state || state.pointerId !== event.pointerId) return
    resizeRef.current = null
    if (event.currentTarget.releasePointerCapture) {
      try { event.currentTarget.releasePointerCapture(event.pointerId) } catch { /* optional */ }
    }
  }
  const resizeByKey = (event) => {
    if (!editing) return
    let nextW = widget.w
    let nextH = widget.h
    if (event.key === 'ArrowLeft') nextW = Math.max(3, widget.w - 1)
    else if (event.key === 'ArrowRight') nextW = Math.min(12, widget.w + 1)
    else if (event.key === 'ArrowDown') nextH = Math.min(8, widget.h + 1)
    else if (event.key === 'ArrowUp') nextH = Math.max(minHeight, widget.h - 1)
    else return
    event.preventDefault()
    if (nextW !== widget.w || nextH !== widget.h) onResize(widget.id, nextW, nextH)
  }
  const handleHandleKeyDown = (event) => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      event.preventDefault()
      onMove(widget.id, -1)
    } else if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      event.preventDefault()
      onMove(widget.id, 1)
    }
  }

  return h('article', {
    className: cx(
      'tsWidget',
      editing && 'tsWidgetEditing',
      dragging && 'tsWidgetDragging',
      dropTarget && 'tsWidgetDropTarget',
    ),
    'data-widget-id': widget.id,
    'data-chart-type': report.chartType || 'line',
    onPointerDown: editing ? (event) => onWidgetPointerDown(widget.id, event) : undefined,
    style: {
      gridColumn: `${(Number(widget.x) || 0) + 1} / span ${widget.w}`,
      gridRow: `${(Number(widget.y) || 0) + 1} / span ${widget.h}`,
    },
  },
  dropTarget ? h('span', { className: 'tsWidgetDropBadge' }, T(t, 'dash.swapShort')) : null,
  h('header', { className: 'tsWidgetHead' },
    editing ? h('span', {
      className: 'tsDragHandle',
      role: 'button',
      tabIndex: 0,
      'aria-label': T(t, 'dash.dragHandleA11y'),
      'aria-keyshortcuts': 'ArrowLeft ArrowRight ArrowUp ArrowDown',
      title: T(t, 'dash.dragHandleA11y'),
      onKeyDown: handleHandleKeyDown,
    }, h(GripIcon)) : null,
    h('div', { className: 'tsWidgetTitle', title: report.name }, report.name),
    editing ? h('button', {
      type: 'button', className: 'ts-iconBtn ts-iconBtnDanger',
      'aria-label': T(t, 'dash.remove'), title: T(t, 'dash.remove'),
      onClick: () => onRemove(widget.id),
    }, h(Icon, { name: 'trash', size: 15 })) : null,
  ),
  h('div', { className: 'tsWidgetBody' }, widgetBody),
  editing ? h('button', {
    type: 'button',
    className: 'tsResizeHandle',
    'aria-label': T(t, 'dash.resizeA11y'),
    'aria-keyshortcuts': 'ArrowLeft ArrowRight ArrowUp ArrowDown',
    title: T(t, 'dash.resizeA11y'),
    onPointerDown: beginResize,
    onPointerMove: moveResize,
    onPointerUp: finishResize,
    onPointerCancel: finishResize,
    onKeyDown: resizeByKey,
  }, h(Icon, { name: 'resize', size: 15 })) : null,
  )
}
