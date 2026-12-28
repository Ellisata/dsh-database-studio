import { MAX_SERIES, SERIES_COLORS } from './constants.js'
import { React, h, useRef, useMemo } from './runtime.js'
import { T, cx } from './utils.js'
import { applyDictionaryLabels, resolveFields, numericValue, resolveScatterFields, resolveHeatmapFields, resolveHistogramField, resolveAlarmFields, resolveStateFields, resolvePieFields, formatValue, formatAxisNumber, shortText, makeXContext, formatXValue, formatFullX, GAUGE_ARC_PATH, alarmTone, stateTone, formatDurationText, histogramStep, pieSlicePath } from './chart-model.js'
import { useElementSize, Icon } from './ui.js'

export function ResultTable({ columns, rows, rawRows, t }) {
  if (!rows || rows.length === 0) {
    return h('div', { className: 'ts-dataEmpty' }, h(Icon, { name: 'chart', size: 22 }), h('span', null, T(t, 'chart.empty')))
  }
  const cols = Array.isArray(columns) ? columns : []
  return h('div', { className: 'ts-tableScroll' },
    h('table', { className: 'ts-table' },
      h('thead', null, h('tr', null, cols.map((column, index) =>
        h('th', { key: index, scope: 'col', title: column.name }, column.name || `#${index + 1}`)))),
      h('tbody', null, rows.map((row, rowIndex) =>
        h('tr', { key: rowIndex }, row.map((value, columnIndex) => {
          const text = formatValue(value)
          const rawValue = Array.isArray(rawRows) && Array.isArray(rawRows[rowIndex])
            ? rawRows[rowIndex][columnIndex] : undefined
          const showsRaw = rawRows && rawValue !== undefined && rawValue !== value
            && !(typeof rawValue === 'number' && Number.isNaN(rawValue) && typeof value === 'number' && Number.isNaN(value))
          const title = showsRaw ? `${formatValue(rawValue)} → ${text}` : (text && text.length > 60 ? text : undefined)
          return h('td', { key: columnIndex, title }, text)
        })))),
    ),
  )
}

export function StatView({ columns, rows, xIndex, yIndex, t }) {
  if (!rows || rows.length === 0) {
    return h('div', { className: 'ts-dataEmpty' }, h(Icon, { name: 'chart', size: 22 }), h('span', null, T(t, 'chart.empty')))
  }
  const last = rows[rows.length - 1]
  const value = last[yIndex]
  if (value === null || value === undefined || (typeof value === 'number' && !Number.isFinite(value))) {
    return h('div', { className: 'ts-dataEmpty' }, h(Icon, { name: 'chart', size: 22 }), h('span', null, T(t, 'chart.statEmpty')))
  }
  const label = columns[yIndex] ? columns[yIndex].name : ''
  const xText = xIndex >= 0 ? formatValue(last[xIndex]) : ''
  return h('div', { className: 'ts-stat' },
    h('div', { className: 'ts-statValue', title: formatValue(value) }, formatValue(value)),
    label ? h('div', { className: 'ts-statLabel' }, label) : null,
    xText ? h('div', { className: 'ts-statMeta', title: xText }, xText) : null,
  )
}

export function TimeChart({ columns, rows, chartType, xIndex, yIndices, t, cockpit = false }) {
  const canvasRef = useRef(null)
  const tableIdRef = useRef(null)
  if (tableIdRef.current === null) tableIdRef.current = `ts-chart-data-${Math.random().toString(36).slice(2, 9)}`
  const gradientIdRef = useRef(null)
  if (gradientIdRef.current === null) gradientIdRef.current = `ts-chart-grad-${Math.random().toString(36).slice(2, 9)}`
  const size = useElementSize(canvasRef)
  const yCols = yIndices.slice(0, MAX_SERIES)
  const xContext = makeXContext(columns[xIndex], rows, xIndex)
  const isDualCombo = chartType === 'dualCombo'
  const isBarLike = chartType === 'bar' || chartType === 'stackedBar' || chartType === 'combo' || isDualCombo
  const isStacked = chartType === 'stackedBar' || chartType === 'stackedArea'
  const isScatter = chartType === 'scatter'
  const barSeriesCount = chartType === 'combo' || isDualCombo ? 1 : yCols.length
  const points = []
  for (let rowIndex = 0; rowIndex < rows.length; rowIndex += 1) {
    let xValue
    if (xContext.kind === 'category') xValue = rowIndex
    else if (xContext.kind === 'time' || xContext.kind === 'number') xValue = xContext.values[rowIndex]
    else xValue = rowIndex
    if (xValue === null || xValue === undefined) continue
    if ((xContext.kind === 'time' || xContext.kind === 'number') && !Number.isFinite(Number(xValue))) continue
    points.push({ rowIndex, x: Number(xValue), row: rows[rowIndex] })
  }
  if (!isBarLike) points.sort((left, right) => left.x - right.x || left.rowIndex - right.rowIndex)

  const stacks = isStacked ? points.map((point) => {
    const complete = yCols.every((yIndex) => (
      typeof point.row[yIndex] === 'number' && Number.isFinite(point.row[yIndex])
    ))
    if (!complete) return null
    const entries = new Map()
    let positive = 0
    let negative = 0
    for (const yIndex of yCols) {
      const raw = point.row[yIndex]
      const value = typeof raw === 'number' && Number.isFinite(raw) ? raw : 0
      if (value >= 0) {
        entries.set(yIndex, { base: positive, value, top: positive + value })
        positive += value
      } else {
        entries.set(yIndex, { base: negative, value, top: negative + value })
        negative += value
      }
    }
    return entries
  }) : []

  const buildAxis = (indices, includeZero) => {
    let low = Infinity
    let high = -Infinity
    let hasValues = false
    for (let pointIndex = 0; pointIndex < points.length; pointIndex += 1) {
      const point = points[pointIndex]
      for (const yIndex of indices) {
        const raw = point.row[yIndex]
        if (isStacked) {
          const stack = stacks[pointIndex]
          if (!stack) continue
          const entry = stack.get(yIndex)
          if (!entry) continue
          hasValues = true
          if (entry.base < low) low = entry.base
          if (entry.base > high) high = entry.base
          if (entry.top < low) low = entry.top
          if (entry.top > high) high = entry.top
        } else if (typeof raw === 'number' && Number.isFinite(raw)) {
          hasValues = true
          if (raw < low) low = raw
          if (raw > high) high = raw
        }
      }
    }
    if (!hasValues) return null
    if (includeZero) {
      low = Math.min(low, 0)
      high = Math.max(high, 0)
    }
    if (low === high) {
      const delta = Math.max(Math.abs(low) * 0.25, 1)
      low -= delta
      high += delta
    }
    const coarseStep = (high - low) / 4
    const magnitude = 10 ** Math.floor(Math.log10(coarseStep))
    let step = coarseStep
    let bestScore = Infinity
    for (const factor of [1, 2, 2.5, 5, 10]) {
      const candidate = factor * magnitude
      const bottomValue = Math.floor(low / candidate) * candidate
      const topValue = Math.ceil(high / candidate) * candidate
      const tickCount = Math.round((topValue - bottomValue) / candidate)
      const score = Math.abs(tickCount - 5)
      if (tickCount >= 2 && tickCount <= 8 && score < bestScore) {
        bestScore = score
        step = candidate
      }
    }
    low = Math.floor(low / step) * step
    high = Math.ceil(high / step) * step
    if (low === high) high = low + step
    return { lo: low, hi: high, step }
  }
  const leftYCols = isDualCombo ? yCols.slice(0, 1) : yCols
  const rightYCols = isDualCombo ? yCols.slice(1) : []
  let leftAxis = buildAxis(leftYCols, isBarLike)
  const rightAxis = isDualCombo ? buildAxis(rightYCols, false) : null
  if (!leftAxis) leftAxis = rightAxis
  if (!leftAxis) {
    return h('div', { className: 'ts-chartFrame' },
      h('div', { className: 'ts-dataEmpty' }, h(Icon, { name: 'chart', size: 22 }), h('span', null, T(t, 'chart.noNumeric'))))
  }
  const { lo, hi, step: yStep } = leftAxis
  const hasDualAxes = isDualCombo && Boolean(rightAxis)

  const width = size.width
  const height = size.height
  const left = width < 320 ? 40 : 50
  const right = hasDualAxes ? (width < 320 ? 30 : 42) : (width < 320 ? 18 : 26)
  const top = 8
  const bottom = height < 150 ? 22 : 28
  const innerW = Math.max(1, width - left - right)
  const innerH = Math.max(1, height - top - bottom)
  const yOf = (value) => top + ((hi - value) / (hi - lo)) * innerH
  const yOfRight = hasDualAxes
    ? (value) => top + ((rightAxis.hi - value) / (rightAxis.hi - rightAxis.lo)) * innerH
    : yOf
  const xMin = points.length ? Math.min(...points.map((point) => point.x)) : 0
  const xMax = points.length ? Math.max(...points.map((point) => point.x)) : 1
  const bandMode = isBarLike || xContext.kind === 'category' || xMin === xMax
  const xOfPoint = (point, index) => {
    if (bandMode) return left + ((index + 0.5) / Math.max(points.length, 1)) * innerW
    return left + ((point.x - xMin) / (xMax - xMin)) * innerW
  }
  const xOfValue = (value) => left + ((value - xMin) / (xMax - xMin)) * innerW
  const axisLabelForPoint = (point) => {
    if (xContext.kind === 'category') return formatXValue(xContext.raw[point.rowIndex], xContext)
    if (xContext.kind === 'time') return formatXValue(point.x, xContext)
    return formatXValue(point.x, xContext)
  }
  const fullXForPoint = (point) => {
    if (xContext.kind === 'category') return formatValue(xContext.raw[point.rowIndex])
    if (xContext.kind === 'time') return new Date(point.x).toLocaleString()
    return formatValue(point.x)
  }

  const yTickCount = Math.max(2, Math.round((hi - lo) / yStep))
  const yTicks = Array.from({ length: yTickCount + 1 }, (_, index) => Number((lo + yStep * index).toPrecision(12)))
  const leftAxisInk = hasDualAxes ? SERIES_COLORS[0] : undefined
  const rightAxisInk = hasDualAxes ? SERIES_COLORS[1 % SERIES_COLORS.length] : undefined
  const grid = []
  for (let index = 0; index < yTicks.length; index += 1) {
    const value = yTicks[index]
    const y = yOf(value)
    grid.push(h('g', { key: `grid-${index}` },
      h('line', { x1: left, x2: left + innerW, y1: y, y2: y, className: index === 0 ? 'tsAxisBase' : 'tsGridLine' }),
      h('text', {
        x: left - 6, y: y + 3.5, textAnchor: 'end', className: 'tsAxisText',
        style: leftAxisInk ? { fill: leftAxisInk } : undefined,
      }, formatAxisNumber(value)),
    ))
  }
  const rightAxisEls = []
  if (hasDualAxes) {
    const rightTickCount = Math.max(2, Math.round((rightAxis.hi - rightAxis.lo) / rightAxis.step))
    rightAxisEls.push(h('line', {
      key: 'right-axis-line', x1: left + innerW, x2: left + innerW,
      y1: top, y2: top + innerH, className: 'tsAxisBase',
    }))
    for (let index = 0; index <= rightTickCount; index += 1) {
      const value = Number((rightAxis.lo + rightAxis.step * index).toPrecision(12))
      const y = yOfRight(value)
      rightAxisEls.push(h('text', {
        key: `right-tick-${index}`, x: left + innerW + 6, y: y + 3.5,
        textAnchor: 'start', className: 'tsAxisText', style: { fill: rightAxisInk },
      }, formatAxisNumber(value)))
    }
  }

  const xTickEls = []
  if (points.length > 0) {
    if (bandMode) {
      const maxLabels = Math.max(2, Math.min(6, Math.floor(innerW / 70)))
      const count = Math.min(points.length, maxLabels)
      const indexes = new Set()
      for (let index = 0; index < count; index += 1) {
        indexes.add(count === 1 ? 0 : Math.round((index * (points.length - 1)) / (count - 1)))
      }
      for (const index of indexes) {
        const point = points[index]
        const x = xOfPoint(point, index)
        xTickEls.push(h('text', { key: `xt-${index}`, x, y: height - 8, textAnchor: 'middle', className: 'tsAxisText' }, axisLabelForPoint(point)))
      }
    } else {
      const count = Math.max(2, Math.min(5, Math.floor(innerW / 70)))
      for (let index = 0; index < count; index += 1) {
        const value = xMin + ((xMax - xMin) * index) / Math.max(count - 1, 1)
        xTickEls.push(h('text', { key: `xt-${index}`, x: xOfValue(value), y: height - 8, textAnchor: 'middle', className: 'tsAxisText' }, formatXValue(value, xContext)))
      }
    }
  }

  const series = yCols.map((yIndex, seriesIndex) => {
    const color = SERIES_COLORS[seriesIndex % SERIES_COLORS.length]
    const name = columns[yIndex] ? columns[yIndex].name : `#${yIndex + 1}`
    const isComboBar = (chartType === 'combo' || isDualCombo) && seriesIndex === 0
    const valueYOf = hasDualAxes && seriesIndex > 0 ? yOfRight : yOf
    if (isScatter) {
      const dots = []
      for (let index = 0; index < points.length; index += 1) {
        const point = points[index]
        const value = point.row[yIndex]
        if (typeof value !== 'number' || !Number.isFinite(value)) continue
        dots.push(h('circle', {
          key: `dot-${index}`,
          className: 'tsScatterDot',
          cx: xOfPoint(point, index),
          cy: valueYOf(value),
          r: cockpit ? 3.8 : 3.2,
          style: { fill: color, fillOpacity: 0.8, stroke: 'var(--ts-ui-bg-layer-1)', strokeWidth: 0.8 },
        }, h('title', null, `${fullXForPoint(point)}\n${name}: ${formatValue(value)}`)))
      }
      return h('g', { key: `series-${seriesIndex}`, className: 'tsScatterSeries' }, dots)
    }
    if (chartType === 'bar' || chartType === 'stackedBar' || isComboBar) {
      const groupW = innerW / Math.max(points.length, 1)
      const innerBand = groupW * (cockpit ? 0.4 : 0.72)
      const barW = innerBand / Math.max(barSeriesCount, 1)
      const bars = []
      for (let index = 0; index < points.length; index += 1) {
        const point = points[index]
        const value = point.row[yIndex]
        if (typeof value !== 'number' || !Number.isFinite(value)) continue
        const center = xOfPoint(point, index)
        let rectX
        let rectY
        let rectW
        let rectH
        if (chartType === 'stackedBar') {
          const stack = stacks[index]
          if (!stack) continue
          const entry = stack.get(yIndex)
          if (!entry) continue
          const topY = yOf(entry.top)
          const baseY = yOf(entry.base)
          rectX = center - innerBand / 2
          rectY = Math.min(topY, baseY)
          rectW = Math.max(1, innerBand)
          rectH = Math.max(Math.abs(topY - baseY), 0.5)
        } else {
          const barIndex = isComboBar ? 0 : seriesIndex
          const groupLeft = center - innerBand / 2
          const yValue = yOf(value)
          const yZero = yOf(0)
          rectX = groupLeft + barIndex * barW + 0.6
          rectY = Math.min(yValue, yZero)
          rectW = Math.max(1, barW - 1.2)
          rectH = Math.max(Math.abs(yValue - yZero), 0.5)
        }
        bars.push(h('rect', {
          key: `${seriesIndex}-${index}`,
          className: 'tsBarRect',
          x: rectX,
          y: rectY,
          width: rectW,
          height: rectH,
          rx: cockpit
            ? (chartType === 'stackedBar' ? 2 : 4)
            : (chartType === 'stackedBar' ? 0.8 : 1.5),
          style: { fill: cockpit ? `url(#${gradientIdRef.current}-bar-${seriesIndex})` : color },
        }, h('title', null, `${fullXForPoint(point)}\n${name}: ${formatValue(value)}`)))
      }
      return h('g', { key: `series-${seriesIndex}` }, bars)
    }
    if (chartType === 'stackedArea') {
      const runs = []
      let run = []
      for (let index = 0; index < points.length; index += 1) {
        const stack = stacks[index]
        if (!stack) {
          if (run.length > 0) { runs.push(run); run = [] }
          continue
        }
        const entry = stack.get(yIndex)
        if (!entry) continue
        run.push({
          index,
          x: xOfPoint(points[index], index),
          top: yOf(entry.top),
          base: yOf(entry.base),
          raw: points[index].row[yIndex],
        })
      }
      if (run.length > 0) runs.push(run)
      const children = []
      let pathIndex = 0
      for (const runPoints of runs) {
        if (runPoints.length === 0) continue
        const topD = runPoints
          .map((point, index) => `${index === 0 ? 'M' : 'L'}${point.x.toFixed(1)} ${point.top.toFixed(1)}`)
          .join(' ')
        if (runPoints.length >= 2) {
          const baseD = [...runPoints].reverse()
            .map((point) => `L${point.x.toFixed(1)} ${point.base.toFixed(1)}`)
            .join(' ')
          children.push(h('path', {
            key: `area-${pathIndex}`, className: 'tsAreaPath', d: `${topD} ${baseD} Z`,
            style: cockpit
              ? { fill: `url(#${gradientIdRef.current}-area-${seriesIndex})` }
              : { fill: color, opacity: 0.16 },
          }))
          children.push(h('path', {
            key: `line-${pathIndex}`, className: 'tsLinePath', d: topD, fill: 'none',
            style: { stroke: color, strokeWidth: cockpit ? 2.2 : 2 },
            strokeLinejoin: 'round', strokeLinecap: 'round',
          }))
        }
        pathIndex += 1
      }
      if (!cockpit && points.length <= 60) {
        for (const runPoints of runs) {
          for (const point of runPoints) {
            children.push(h('circle', {
              key: `pt-${point.index}`, className: 'tsPoint',
              cx: point.x, cy: point.top, r: 2.3,
              style: { fill: 'var(--ts-ui-bg-layer-1)', stroke: color, strokeWidth: 1.5 },
            }, h('title', null, `${fullXForPoint(points[point.index])}\n${name}: ${formatValue(point.raw)}`)))
          }
        }
      }
      return h('g', { key: `series-${seriesIndex}` }, children)
    }
    let lineD = ''
    let pen = false
    const segments = []
    let segment = []
    for (let index = 0; index < points.length; index += 1) {
      const point = points[index]
      const value = point.row[yIndex]
      if (typeof value !== 'number' || !Number.isFinite(value)) {
        pen = false
        if (segment.length > 0) {
          segments.push(segment)
          segment = []
        }
        continue
      }
      const x = xOfPoint(point, index)
      const y = valueYOf(value)
      lineD += `${pen ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)} `
      segment.push({ x, y })
      pen = true
    }
    if (segment.length > 0) segments.push(segment)
    const children = []
    if (chartType === 'area' || (cockpit && chartType === 'line')) {
      // Fill each uninterrupted run separately; a gap must never be bridged by a fill polygon.
      for (let segmentIndex = 0; segmentIndex < segments.length; segmentIndex += 1) {
        const run = segments[segmentIndex]
        if (run.length < 2) continue
        const firstPoint = run[0]
        const lastPoint = run[run.length - 1]
        const outline = run.map((point, index) => `${index === 0 ? 'M' : 'L'}${point.x.toFixed(1)} ${point.y.toFixed(1)}`).join(' ')
        const areaD = `${outline} L${lastPoint.x.toFixed(1)} ${(top + innerH).toFixed(1)} L${firstPoint.x.toFixed(1)} ${(top + innerH).toFixed(1)} Z`
        children.push(h('path', {
          key: `area-${segmentIndex}`, className: 'tsAreaPath', d: areaD,
          style: cockpit
            ? { fill: `url(#${gradientIdRef.current}-area-${seriesIndex})` }
            : { fill: color, opacity: 0.14 },
        }))
      }
    }
    children.push(h('path', {
      key: 'line', className: 'tsLinePath', d: lineD, fill: 'none',
      style: { stroke: color, strokeWidth: cockpit ? 2.2 : 2 },
      strokeLinejoin: 'round', strokeLinecap: 'round',
    }))
    if (cockpit || points.length <= 60) {
      let lastValidIndex = -1
      if (cockpit) {
        for (let index = points.length - 1; index >= 0; index -= 1) {
          const value = points[index].row[yIndex]
          if (typeof value === 'number' && Number.isFinite(value)) {
            lastValidIndex = index
            break
          }
        }
      }
      for (let index = 0; index < points.length; index += 1) {
        const point = points[index]
        const value = point.row[yIndex]
        if (typeof value !== 'number' || !Number.isFinite(value)) continue
        if (cockpit && index !== lastValidIndex) continue
        children.push(h('circle', {
          key: `pt-${index}`,
          className: cx('tsPoint', cockpit && 'tsPointLast'),
          cx: xOfPoint(point, index),
          cy: valueYOf(value),
          r: cockpit ? 4 : 2.3,
          style: cockpit
            ? { fill: color, stroke: 'rgba(8, 12, 18, 0.95)', strokeWidth: 2 }
            : { fill: 'var(--ts-ui-bg-layer-1)', stroke: color, strokeWidth: 1.5 },
        }, h('title', null, `${fullXForPoint(point)}\n${name}: ${formatValue(value)}`)))
      }
    }
    return h('g', { key: `series-${seriesIndex}` }, children)
  })

  const ready = width > 0 && height > 0
  const seriesNames = yCols.map((yIndex) => (columns[yIndex] ? columns[yIndex].name : `#${yIndex + 1}`))
  const chartLabel = isDualCombo
    ? T(t, 'chart.dualComboAria', { series: seriesNames.join(', '), points: points.length })
    : T(t, 'chart.ariaDetailed', { series: seriesNames.join(', '), points: points.length })
  const gradientDefs = []
  if (cockpit && (isBarLike || chartType === 'line' || chartType === 'area' || chartType === 'stackedArea')) {
    const fillKind = isBarLike ? 'bar' : 'area'
    yCols.forEach((yIndex, seriesIndex) => {
      const color = SERIES_COLORS[seriesIndex % SERIES_COLORS.length]
      const id = `${gradientIdRef.current}-${fillKind}-${seriesIndex}`
      gradientDefs.push(h('linearGradient', { key: id, id, x1: 0, y1: 0, x2: 0, y2: 1 },
        h('stop', { offset: '0%', style: { stopColor: color, stopOpacity: fillKind === 'bar' ? 0.96 : 0.24 } }),
        h('stop', { offset: '100%', style: { stopColor: color, stopOpacity: fillKind === 'bar' ? 0.12 : 0 } }),
      ))
    })
  }
  return h('div', { className: 'ts-chartFrame' },
    h('div', { className: 'tsLegend' }, yCols.map((yIndex, index) => h('span', { key: yIndex, className: 'tsLegendItem' },
      h('span', { className: 'tsLegendSwatch', style: { background: SERIES_COLORS[index % SERIES_COLORS.length] } }),
      h('span', { className: 'tsLegendLabel', title: columns[yIndex] ? columns[yIndex].name : '' }, shortText(columns[yIndex] ? columns[yIndex].name : '', 22)),
      isDualCombo ? h('span', { className: 'tsLegendAxis' }, T(t, index === 0 ? 'chart.axisLeft' : 'chart.axisRight')) : null,
    )), yIndices.length > MAX_SERIES ? h('span', { className: 'tsLegendMore' }, T(t, 'chart.seriesCap')) : null),
    h('div', {
      className: 'ts-chartCanvas', ref: canvasRef, role: 'img',
      'aria-label': chartLabel, 'aria-describedby': tableIdRef.current,
    },
      ready && width >= 180 && height >= 96
        ? h('svg', { width, height, viewBox: `0 0 ${width} ${height}`, 'aria-hidden': true },
          gradientDefs.length > 0 ? h('defs', { key: 'defs' }, gradientDefs) : null,
          grid,
          isBarLike ? null : h('line', { x1: left, x2: left + innerW, y1: top + innerH, y2: top + innerH, className: 'tsAxisBase' }),
          series,
          rightAxisEls,
          xTickEls,
        )
        : h('div', { className: 'ts-inlineEmpty' }, T(t, 'chart.tooSmall')),
    ),
    h('table', { className: 'ts-srOnly', id: tableIdRef.current },
      h('caption', null, T(t, 'chart.dataTableCaption')),
      h('thead', null, h('tr', null,
        h('th', { scope: 'col' }, columns[xIndex] ? columns[xIndex].name : ''),
        yCols.map((yIndex) => h('th', { key: yIndex, scope: 'col' }, columns[yIndex] ? columns[yIndex].name : '')),
      )),
      h('tbody', null, points.map((point, index) => h('tr', { key: index },
        h('th', { scope: 'row' }, fullXForPoint(point)),
        yCols.map((yIndex) => h('td', { key: yIndex }, formatValue(point.row[yIndex]))),
      ))),
    ),
  )
}

export function GaugeView({
  columns, rows, xIndex, yIndex, t,
  gaugeMin, gaugeMax, gaugeWarn, gaugeDanger, unit,
}) {
  const last = rows[rows.length - 1]
  const rawValue = last ? last[yIndex] : undefined
  const value = typeof rawValue === 'number'
    ? rawValue
    : (typeof rawValue === 'string' && rawValue.trim() !== '' ? Number(rawValue) : NaN)
  if (!Number.isFinite(value)) {
    return h('div', { className: 'ts-dataEmpty' },
      h(Icon, { name: 'chart', size: 22 }), h('span', null, T(t, 'chart.gaugeEmpty')))
  }
  const parsedMin = Number(gaugeMin)
  const min = Number.isFinite(parsedMin) ? parsedMin : 0
  const parsedMax = Number(gaugeMax)
  const max = Number.isFinite(parsedMax) && parsedMax > min ? parsedMax : min + 1
  const parsedWarn = Number(gaugeWarn)
  const warn = gaugeWarn !== '' && gaugeWarn !== null && gaugeWarn !== undefined && Number.isFinite(parsedWarn)
    ? parsedWarn : null
  const parsedDanger = Number(gaugeDanger)
  const danger = gaugeDanger !== '' && gaugeDanger !== null && gaugeDanger !== undefined && Number.isFinite(parsedDanger)
    ? parsedDanger : null
  const ratio = Math.max(0, Math.min(1, (value - min) / (max - min)))
  const status = danger !== null && value >= danger ? 'danger' : warn !== null && value >= warn ? 'warn' : 'normal'
  const label = columns[yIndex] ? columns[yIndex].name : ''
  const unitText = typeof unit === 'string' ? unit.trim() : ''
  const aria = T(t, 'chart.gaugeAria', {
    name: label,
    value: formatValue(value),
    unit: unitText ? ` ${unitText}` : '',
  })
  const chips = []
  if (warn !== null) chips.push(h('span', { key: 'warn', className: 'tsGaugeChip tsGaugeChipWarn' },
    h('span', { className: 'tsGaugeChipDot', 'aria-hidden': true }),
    T(t, 'chart.gaugeWarn', { value: formatAxisNumber(warn) })))
  if (danger !== null) chips.push(h('span', { key: 'danger', className: 'tsGaugeChip tsGaugeChipDanger' },
    h('span', { className: 'tsGaugeChipDot', 'aria-hidden': true }),
    T(t, 'chart.gaugeDanger', { value: formatAxisNumber(danger) })))
  return h('div', { className: 'tsGaugeWrap' },
    h('div', { className: cx('tsGauge', `tsGauge-${status}`), role: 'img', 'aria-label': aria },
      h('svg', { viewBox: '0 0 120 120', 'aria-hidden': true, focusable: 'false' },
        h('path', { className: 'tsGaugeTrack', d: GAUGE_ARC_PATH, pathLength: 100 }),
        h('path', {
          className: 'tsGaugeArc', d: GAUGE_ARC_PATH, pathLength: 100,
          strokeDasharray: `${(ratio * 100).toFixed(2)} 100`,
        }),
      ),
      h('div', { className: 'tsGaugeCenter' },
        h('div', { className: 'tsGaugeValueRow' },
          h('span', { className: 'tsGaugeValue' }, formatValue(value)),
          unitText ? h('span', { className: 'tsGaugeUnit' }, unitText) : null,
        ),
        h('span', { className: 'tsGaugeLabel', title: label }, shortText(label, 24)),
      ),
    ),
    h('div', { className: 'tsGaugeRange' },
      h('span', null, formatAxisNumber(min)),
      h('span', null, formatAxisNumber(max)),
    ),
    chips.length > 0 ? h('div', { className: 'tsGaugeChips' }, chips) : null,
  )
}

export function AlarmListView({ columns, rows, xIndex, severityIndex, messageIndex, t }) {
  const xContext = xIndex >= 0 ? makeXContext(columns[xIndex], rows, xIndex) : null
  const indexed = rows.map((row, index) => ({ row, index }))
  if (xContext && (xContext.kind === 'time' || xContext.kind === 'number')) {
    indexed.sort((left, right) => {
      const leftX = numericValue(xContext.values[left.index])
      const rightX = numericValue(xContext.values[right.index])
      const a = leftX === null ? -Infinity : leftX
      const b = rightX === null ? -Infinity : rightX
      return b - a || right.index - left.index
    })
  }
  const total = indexed.length
  const visible = indexed.slice(0, 150)
  const dangerous = indexed.filter(({ row }) => alarmTone(severityIndex >= 0 ? row[severityIndex] : '') === 'danger').length
  const warned = indexed.filter(({ row }) => alarmTone(severityIndex >= 0 ? row[severityIndex] : '') === 'warn').length
  return h('div', { className: 'tsAlarmWrap' },
    h('div', { className: 'tsAlarmSummary' },
      h('span', { className: 'tsAlarmTotal' }, T(t, 'chart.alarmCount', { count: total })),
      dangerous > 0 ? h('span', { className: 'tsAlarmSummaryTag tsAlarmTone-danger' },
        T(t, 'chart.alarmDanger', { count: dangerous })) : null,
      warned > 0 ? h('span', { className: 'tsAlarmSummaryTag tsAlarmTone-warn' },
        T(t, 'chart.alarmWarn', { count: warned })) : null,
    ),
    h('ol', { className: 'tsAlarmList', 'aria-label': T(t, 'chart.alarmAria', { count: total }) },
      visible.map(({ row, index }) => {
        const severity = severityIndex >= 0 ? row[severityIndex] : null
        const hasSeverity = severity !== null && severity !== undefined && String(severity).trim() !== ''
        const tone = alarmTone(severity)
        const rawMessage = messageIndex >= 0 ? row[messageIndex] : null
        const hasMessage = rawMessage !== null && rawMessage !== undefined && String(rawMessage).trim() !== ''
        const messageText = hasMessage ? formatValue(rawMessage) : T(t, 'chart.alarmNoMessage')
        let timeText = ''
        if (xContext) {
          const value = xContext.kind === 'time'
            ? xContext.values[index]
            : xContext.raw[index]
          timeText = formatFullX(xContext.kind === 'category' ? xContext.raw[index] : value, xContext)
        }
        return h('li', { key: index, className: cx('tsAlarmItem', `tsAlarmTone-${tone}`) },
          h('span', { className: 'tsAlarmDot', 'aria-hidden': true }),
          h('div', { className: 'tsAlarmBody' },
            h('div', { className: 'tsAlarmTop' },
              h('span', { className: cx('tsAlarmBadge', `tsAlarmTone-${tone}`) },
                hasSeverity ? formatValue(severity) : T(t, 'chart.alarmNoSeverity')),
              timeText ? h('span', { className: 'tsAlarmTime', title: timeText }, timeText) : null,
            ),
            h('p', { className: 'tsAlarmMessage', title: messageText }, messageText),
          ),
        )
      }),
    ),
    total > visible.length
      ? h('p', { className: 'tsAlarmMore' }, T(t, 'chart.alarmTruncated', { shown: visible.length, total }))
      : null,
  )
}

export function HistogramView({ columns, rows, valueIndex, histogramBins, t }) {
  const canvasRef = useRef(null)
  const tableIdRef = useRef(null)
  if (tableIdRef.current === null) tableIdRef.current = `ts-hist-data-${Math.random().toString(36).slice(2, 9)}`
  const size = useElementSize(canvasRef)
  const values = []
  for (const row of rows) {
    const value = numericValue(row[valueIndex])
    if (value !== null) values.push(value)
  }
  if (values.length === 0) {
    return h('div', { className: 'ts-chartFrame' },
      h('div', { className: 'ts-dataEmpty' }, h(Icon, { name: 'chart', size: 22 }),
        h('span', null, T(t, 'chart.histogramEmpty'))))
  }
  const requestedBins = Number(histogramBins)
  const binCount = Number.isInteger(requestedBins) && requestedBins >= 3 && requestedBins <= 40 ? requestedBins : 12
  const rawMin = Math.min(...values)
  const rawMax = Math.max(...values)
  const same = rawMin === rawMax
  const delta = same ? Math.max(Math.abs(rawMin) * 0.1, 0.5) : 0
  const min = same ? rawMin - delta : rawMin
  const max = same ? rawMax + delta : rawMax
  const span = max - min
  const counts = Array.from({ length: binCount }, () => 0)
  for (const value of values) {
    const index = Math.min(binCount - 1, Math.max(0, Math.floor(((value - min) / span) * binCount)))
    counts[index] += 1
  }
  const maxCount = Math.max(...counts)
  const step = histogramStep(maxCount)
  const yMax = Math.max(step, Math.ceil(maxCount / step) * step)
  const tickCount = Math.round(yMax / step)
  const columnName = columns[valueIndex] ? columns[valueIndex].name : ''
  const width = size.width
  const height = size.height
  const left = width < 320 ? 38 : 46
  const right = 14
  const top = 8
  const bottom = height < 150 ? 22 : 28
  const innerW = Math.max(1, width - left - right)
  const innerH = Math.max(1, height - top - bottom)
  const yOf = (value) => top + ((yMax - value) / yMax) * innerH
  const grid = []
  for (let index = 0; index <= tickCount; index += 1) {
    const value = step * index
    const y = yOf(value)
    grid.push(h('g', { key: `hg-${index}` },
      h('line', { x1: left, x2: left + innerW, y1: y, y2: y, className: index === 0 ? 'tsAxisBase' : 'tsGridLine' }),
      h('text', { x: left - 6, y: y + 3.5, textAnchor: 'end', className: 'tsAxisText' }, formatAxisNumber(value)),
    ))
  }
  const binWidth = innerW / binCount
  const gap = binWidth >= 10 ? 2 : 1
  const bars = counts.map((count, index) => {
    const x = left + index * binWidth + gap / 2
    const y = yOf(count)
    const low = min + (span * index) / binCount
    const high = min + (span * (index + 1)) / binCount
    return h('rect', {
      key: `hb-${index}`, x, y, width: Math.max(1, binWidth - gap),
      height: Math.max(0.5, yOf(0) - y), rx: Math.min(2, binWidth / 4), className: 'tsHistBar',
    }, h('title', null, `${formatAxisNumber(low)} – ${formatAxisNumber(high)}\n${T(t, 'chart.histogramCount')}: ${count}`))
  })
  const tickEls = []
  if (width > 0) {
    const tickValues = innerW >= 220 ? [min, min + span / 2, max] : [min, max]
    tickValues.forEach((value, index) => {
      const anchor = index === 0 ? 'start' : index === tickValues.length - 1 ? 'end' : 'middle'
      tickEls.push(h('text', {
        key: `hx-${index}`, x: left + ((value - min) / span) * innerW, y: height - 8,
        textAnchor: anchor, className: 'tsAxisText',
      }, formatAxisNumber(value)))
    })
  }
  const ready = width > 0 && height > 0
  return h('div', { className: 'ts-chartFrame tsHistogramFrame' },
    h('div', { className: 'tsHistMeta' }, T(t, 'chart.histogramMeta', { count: values.length, bins: binCount })),
    h('div', {
      className: 'ts-chartCanvas', ref: canvasRef, role: 'img',
      'aria-label': T(t, 'chart.histogramAria', {
        column: columnName, count: values.length, min: formatAxisNumber(rawMin), max: formatAxisNumber(rawMax),
      }),
      'aria-describedby': tableIdRef.current,
    },
      ready && width >= 180 && height >= 96
        ? h('svg', { width, height, viewBox: `0 0 ${width} ${height}`, 'aria-hidden': true },
          grid, bars, tickEls)
        : h('div', { className: 'ts-inlineEmpty' }, T(t, 'chart.tooSmall')),
    ),
    h('table', { className: 'ts-srOnly', id: tableIdRef.current },
      h('caption', null, T(t, 'chart.dataTableCaption')),
      h('thead', null, h('tr', null,
        h('th', { scope: 'col' }, T(t, 'chart.histogramRange')),
        h('th', { scope: 'col' }, T(t, 'chart.histogramCount')),
      )),
      h('tbody', null, counts.map((count, index) => {
        const low = min + (span * index) / binCount
        const high = min + (span * (index + 1)) / binCount
        return h('tr', { key: index },
          h('th', { scope: 'row' }, `${formatAxisNumber(low)} – ${formatAxisNumber(high)}`),
          h('td', null, formatValue(count)))
      })),
    ),
  )
}

export function HeatmapView({ columns, rows, xIndex, seriesIndex, valueIndex, t }) {
  const canvasRef = useRef(null)
  const tableIdRef = useRef(null)
  if (tableIdRef.current === null) tableIdRef.current = `ts-heat-data-${Math.random().toString(36).slice(2, 9)}`
  const size = useElementSize(canvasRef)
  const xContext = makeXContext(columns[xIndex], rows, xIndex)
  const xMap = new Map()
  const seriesMap = new Map()
  const accum = new Map()
  for (let rowIndex = 0; rowIndex < rows.length; rowIndex += 1) {
    const row = rows[rowIndex]
    let xKey
    let numericX
    if (xContext.kind === 'category') {
      xKey = formatValue(xContext.raw[rowIndex])
      numericX = rowIndex
    } else {
      numericX = numericValue(xContext.values[rowIndex])
      if (numericX === null) continue
      xKey = String(numericX)
    }
    const value = numericValue(row[valueIndex])
    if (value === null) continue
    if (!xMap.has(xKey)) {
      xMap.set(xKey, {
        key: xKey, value: numericX, raw: xContext.raw[rowIndex], order: xMap.size,
        label: xContext.kind === 'category' ? formatValue(xContext.raw[rowIndex]) : formatFullX(numericX, xContext),
      })
    }
    let seriesKey
    if (seriesIndex >= 0) {
      const rawSeries = row[seriesIndex]
      seriesKey = rawSeries === null || rawSeries === undefined || String(rawSeries).trim() === ''
        ? T(t, 'chart.stateUnknown')
        : formatValue(rawSeries)
    } else {
      seriesKey = columns[valueIndex] ? columns[valueIndex].name : T(t, 'unknown')
    }
    if (!seriesMap.has(seriesKey)) seriesMap.set(seriesKey, { key: seriesKey, order: seriesMap.size })
    const cellKey = `${seriesKey}\u0000${xKey}`
    const entry = accum.get(cellKey) || { sum: 0, count: 0 }
    entry.sum += value
    entry.count += 1
    accum.set(cellKey, entry)
  }
  const xValues = [...xMap.values()].sort((left, right) => (
    xContext.kind === 'category' ? left.order - right.order : left.value - right.value
  ))
  const seriesValues = [...seriesMap.values()].sort((left, right) => left.order - right.order)
  const cellValues = [...accum.values()].map((entry) => entry.sum / entry.count)
  const min = cellValues.length ? Math.min(...cellValues) : 0
  const max = cellValues.length ? Math.max(...cellValues) : 0
  const span = max - min
  const width = size.width
  const height = size.height
  const rowCount = seriesValues.length
  const colCount = xValues.length
  const left = Math.min(132, Math.max(52, Math.round(width * 0.24)))
  const right = 12
  const top = 6
  const bottom = height < 150 ? 22 : 28
  const innerW = Math.max(1, width - left - right)
  const innerH = Math.max(1, height - top - bottom)
  const cellW = innerW / Math.max(1, colCount)
  const cellH = innerH / Math.max(1, rowCount)
  const gap = Math.min(3, Math.max(0.75, Math.min(cellW, cellH) * 0.08))
  const yLabels = []
  if (width > 0 && cellH >= 11) {
    seriesValues.forEach((series, index) => {
      yLabels.push(h('text', {
        key: `hy-${index}`, x: left - 6, y: top + index * cellH + cellH / 2 + 3.5,
        textAnchor: 'end', className: 'tsAxisText',
      }, shortText(series.key, Math.max(5, Math.floor((left - 10) / 6)))))
    })
  }
  const xTickEls = []
  if (width > 0 && colCount > 0) {
    const labelCount = Math.max(1, Math.min(colCount, Math.floor(innerW / 54), 6))
    const indexes = new Set()
    for (let index = 0; index < labelCount; index += 1) {
      indexes.add(labelCount === 1 ? 0 : Math.round((index * (colCount - 1)) / (labelCount - 1)))
    }
    for (const index of indexes) {
      const item = xValues[index]
      const label = xContext.kind === 'category'
        ? formatXValue(item.raw, xContext)
        : formatXValue(item.value, xContext)
      xTickEls.push(h('text', {
        key: `hx-${index}`, x: left + (index + 0.5) * cellW, y: height - 8,
        textAnchor: 'middle', className: 'tsAxisText',
      }, label))
    }
  }
  const cells = []
  for (let seriesIndexValue = 0; seriesIndexValue < seriesValues.length; seriesIndexValue += 1) {
    for (let columnIndex = 0; columnIndex < xValues.length; columnIndex += 1) {
      const seriesKey = seriesValues[seriesIndexValue].key
      const xKey = xValues[columnIndex].key
      const entry = accum.get(`${seriesKey}\u0000${xKey}`)
      if (!entry) continue
      const value = entry.sum / entry.count
      const ratio = span === 0 ? 0.58 : (value - min) / span
      const percentage = Math.round(12 + ratio * 78)
      const x = left + columnIndex * cellW + gap / 2
      const y = top + seriesIndexValue * cellH + gap / 2
      const rectW = Math.max(1, cellW - gap)
      const rectH = Math.max(1, cellH - gap)
      const title = `${seriesValues[seriesIndexValue].key} · ${xValues[columnIndex].label}\n${formatValue(value)}`
      cells.push(h('g', { key: `${seriesIndexValue}-${columnIndex}`, className: 'tsHeatCell' },
        h('rect', {
          x, y, width: rectW, height: rectH, rx: Math.min(3, Math.min(rectW, rectH) / 4),
          style: { fill: `color-mix(in srgb, var(--ts-ui-brand-primary) ${percentage}%, var(--ts-ui-bg-layer-2))` },
        }, h('title', null, title)),
        cellW >= 46 && cellH >= 22
          ? h('text', {
            x: x + rectW / 2, y: y + rectH / 2 + 3.5, textAnchor: 'middle',
            className: 'tsHeatValue',
          }, formatAxisNumber(value))
          : null,
      ))
    }
  }
  const ready = width > 0 && height > 0
  const fieldName = columns[valueIndex] ? columns[valueIndex].name : ''
  const tableRows = []
  for (const series of seriesValues) {
    for (const xItem of xValues) {
      const entry = accum.get(`${series.key}\u0000${xItem.key}`)
      if (!entry) continue
      tableRows.push({ series: series.key, xLabel: xItem.label, value: entry.sum / entry.count })
    }
  }
  return h('div', { className: 'ts-chartFrame tsHeatmapFrame' },
    h('div', { className: 'tsHeatLegend' },
      h('span', { className: 'tsHeatLegendTitle', title: fieldName }, shortText(fieldName || T(t, 'chart.aria'), 24)),
      h('span', { className: 'tsHeatLegendMin' }, formatAxisNumber(min)),
      h('span', { className: 'tsHeatLegendScale', 'aria-hidden': true }),
      h('span', { className: 'tsHeatLegendMax' }, formatAxisNumber(max)),
    ),
    h('div', {
      className: 'ts-chartCanvas', ref: canvasRef, role: 'img',
      'aria-label': T(t, 'chart.heatmapAria', { series: rowCount, columns: colCount }),
      'aria-describedby': tableIdRef.current,
    },
      !cellValues.length
        ? h('div', { className: 'ts-inlineEmpty' }, T(t, 'chart.heatmapEmpty'))
        : ready && width >= 180 && height >= 96
          ? h('svg', { width, height, viewBox: `0 0 ${width} ${height}`, 'aria-hidden': true },
            yLabels, xTickEls, cells)
          : h('div', { className: 'ts-inlineEmpty' }, T(t, 'chart.tooSmall')),
    ),
    h('table', { className: 'ts-srOnly', id: tableIdRef.current },
      h('caption', null, T(t, 'chart.dataTableCaption')),
      h('thead', null, h('tr', null,
        h('th', { scope: 'col' }, columns[xIndex] ? columns[xIndex].name : ''),
        h('th', { scope: 'col' }, seriesIndex >= 0 && columns[seriesIndex] ? columns[seriesIndex].name : ''),
        h('th', { scope: 'col' }, fieldName),
      )),
      h('tbody', null, tableRows.map((item, index) => h('tr', { key: index },
        h('th', { scope: 'row' }, item.xLabel),
        h('td', null, item.series),
        h('td', null, formatValue(item.value)),
      ))),
    ),
  )
}

export function StateTimelineView({ columns, rows, xIndex, stateIndex, t }) {
  const canvasRef = useRef(null)
  const tableIdRef = useRef(null)
  if (tableIdRef.current === null) tableIdRef.current = `ts-state-data-${Math.random().toString(36).slice(2, 9)}`
  const size = useElementSize(canvasRef)
  const xContext = makeXContext(columns[xIndex], rows, xIndex)
  const entries = []
  for (let rowIndex = 0; rowIndex < rows.length; rowIndex += 1) {
    let x
    if (xContext.kind === 'category') x = rowIndex
    else {
      x = numericValue(xContext.values[rowIndex])
      if (x === null) continue
    }
    const rawState = rows[rowIndex][stateIndex]
    entries.push({
      x,
      state: rawState === null || rawState === undefined || String(rawState).trim() === '' ? '' : String(rawState),
      rowIndex,
    })
  }
  if (xContext.kind !== 'category') entries.sort((left, right) => left.x - right.x || left.rowIndex - right.rowIndex)
  const ordered = []
  for (const entry of entries) {
    if (ordered.length > 0 && ordered[ordered.length - 1].x === entry.x) ordered[ordered.length - 1] = entry
    else ordered.push(entry)
  }
  const gaps = []
  for (let index = 1; index < ordered.length; index += 1) {
    const gap = ordered[index].x - ordered[index - 1].x
    if (gap > 0) gaps.push(gap)
  }
  gaps.sort((left, right) => left - right)
  const step = xContext.kind === 'category' ? 1
    : gaps.length > 0 ? gaps[Math.floor(gaps.length / 2)] : 1
  const start = ordered.length > 0 ? ordered[0].x : 0
  const end = ordered.length > 0 ? ordered[ordered.length - 1].x + step : 1
  const segments = []
  for (let index = 0; index < ordered.length; index += 1) {
    const segmentStart = ordered[index].x
    const segmentEnd = index + 1 < ordered.length ? ordered[index + 1].x : end
    if (!(segmentEnd > segmentStart)) continue
    const previous = segments[segments.length - 1]
    if (previous && previous.state === ordered[index].state && previous.end === segmentStart) {
      previous.end = segmentEnd
    } else {
      segments.push({ start: segmentStart, end: segmentEnd, state: ordered[index].state })
    }
  }
  const states = []
  const stateMap = new Map()
  for (const segment of segments) {
    let entry = stateMap.get(segment.state)
    if (!entry) {
      const tone = stateTone(segment.state)
      entry = {
        key: segment.state,
        label: segment.state === '' ? T(t, 'chart.stateUnknown') : segment.state,
        tone,
        duration: 0, order: states.length,
      }
      stateMap.set(segment.state, entry)
      states.push(entry)
    }
    entry.duration += segment.end - segment.start
  }
  states.forEach((entry, index) => {
    entry.color = entry.tone === 'neutral'
      ? SERIES_COLORS[index % SERIES_COLORS.length]
      : `var(--ts-ui-state-${entry.tone}-primary)`
  })
  const width = size.width
  const height = size.height
  const left = width < 320 ? 38 : 48
  const right = 12
  const top = 8
  const bottom = height < 150 ? 22 : 28
  const innerW = Math.max(1, width - left - right)
  const innerH = Math.max(1, height - top - bottom)
  const span = Math.max(1e-9, end - start)
  const xOf = (value) => left + ((value - start) / span) * innerW
  const bandH = Math.min(48, Math.max(18, innerH * 0.54))
  const bandY = top + (innerH - bandH) / 2
  const stateLabel = (value) => (value === '' ? T(t, 'chart.stateUnknown') : value)
  const pointLabel = (value) => {
    if (xContext.kind === 'category') {
      const index = Math.max(0, Math.min(xContext.raw.length - 1, Math.round(value)))
      return formatValue(xContext.raw[index])
    }
    return formatFullX(value, xContext)
  }
  const grid = []
  const tickEls = []
  if (width > 0) {
    const tickCount = Math.max(2, Math.min(6, Math.floor(innerW / 64)))
    for (let index = 0; index < tickCount; index += 1) {
      const value = start + (span * index) / (tickCount - 1)
      const x = xOf(value)
      grid.push(h('line', {
        key: `sg-${index}`, x1: x, x2: x, y1: top, y2: top + innerH, className: 'tsGridLine',
      }))
      tickEls.push(h('text', {
        key: `sx-${index}`, x, y: height - 8, textAnchor: index === 0 ? 'start' : index === tickCount - 1 ? 'end' : 'middle',
        className: 'tsAxisText',
      }, xContext.kind === 'category' ? shortText(pointLabel(value), 16) : formatXValue(value, xContext)))
    }
  }
  const rects = segments.map((segment, index) => {
    const stateEntry = stateMap.get(segment.state)
    const x1 = xOf(segment.start)
    const x2 = xOf(segment.end)
    const segmentWidth = Math.max(1, x2 - x1)
    const title = [
      `${pointLabel(segment.start)} – ${pointLabel(segment.end)}`,
      `${T(t, 'chart.state')}: ${stateLabel(segment.state)}`,
      xContext.kind === 'time' ? `${T(t, 'chart.duration')}: ${formatDurationText(segment.end - segment.start)}` : '',
    ].filter(Boolean).join('\n')
    const canLabel = segmentWidth >= Math.max(40, stateLabel(segment.state).length * 6 + 16) && bandH >= 20
    return h('g', { key: `seg-${index}` },
      h('rect', {
        x: x1, y: bandY, width: segmentWidth, height: bandH, rx: Math.min(4, segmentWidth / 3),
        className: 'tsTimelineSegment',
        style: { fill: stateEntry.color, stroke: 'var(--ts-ui-bg-layer-1)', strokeWidth: 0.8 },
      }, h('title', null, title)),
      canLabel ? h('text', {
        x: x1 + segmentWidth / 2, y: bandY + bandH / 2 + 3.5,
        textAnchor: 'middle', className: 'tsTimelineLabel',
      }, shortText(stateLabel(segment.state), Math.max(4, Math.floor((segmentWidth - 8) / 6)))) : null,
    )
  })
  const ready = width > 0 && height > 0
  return h('div', { className: 'ts-chartFrame tsTimelineFrame' },
    h('div', { className: 'tsLegend tsTimelineLegend' },
      states.map((entry, index) => h('span', { key: `${entry.key}-${index}`, className: 'tsLegendItem' },
        h('span', { className: 'tsLegendSwatch', style: { background: entry.color } }),
        h('span', { className: 'tsLegendLabel', title: entry.label }, shortText(entry.label, 22)),
        xContext.kind === 'time' ? h('span', { className: 'tsTimelineDuration' }, formatDurationText(entry.duration)) : null,
      )),
    ),
    h('div', {
      className: 'ts-chartCanvas', ref: canvasRef, role: 'img',
      'aria-label': T(t, 'chart.stateTimelineAria', { states: states.length, segments: segments.length }),
      'aria-describedby': tableIdRef.current,
    },
      segments.length === 0
        ? h('div', { className: 'ts-inlineEmpty' }, T(t, 'chart.stateTimelineEmpty'))
        : ready && width >= 180 && height >= 96
          ? h('svg', { width, height, viewBox: `0 0 ${width} ${height}`, 'aria-hidden': true },
            grid, rects, tickEls)
          : h('div', { className: 'ts-inlineEmpty' }, T(t, 'chart.tooSmall')),
    ),
    h('table', { className: 'ts-srOnly', id: tableIdRef.current },
      h('caption', null, T(t, 'chart.dataTableCaption')),
      h('thead', null, h('tr', null,
        h('th', { scope: 'col' }, T(t, 'chart.stateStart')),
        h('th', { scope: 'col' }, T(t, 'chart.stateEnd')),
        h('th', { scope: 'col' }, T(t, 'chart.state')),
        h('th', { scope: 'col' }, T(t, 'chart.duration')),
      )),
      h('tbody', null, segments.map((segment, index) => h('tr', { key: index },
        h('th', { scope: 'row' }, pointLabel(segment.start)),
        h('td', null, xContext.kind === 'category' && Math.round(segment.end) >= xContext.raw.length
          ? '—' : pointLabel(segment.end)),
        h('td', null, stateLabel(segment.state)),
        h('td', null, xContext.kind === 'time' ? formatDurationText(segment.end - segment.start) : '—'),
      ))),
    ),
  )
}

export function PieView({ columns, rows, xIndex, valueIndex, chartType, t }) {
  const canvasRef = useRef(null)
  const tableIdRef = useRef(null)
  if (tableIdRef.current === null) tableIdRef.current = `ts-pie-data-${Math.random().toString(36).slice(2, 9)}`
  const size = useElementSize(canvasRef)
  const xContext = makeXContext(columns[xIndex], rows, xIndex)
  const grouped = new Map()
  for (let rowIndex = 0; rowIndex < rows.length; rowIndex += 1) {
    const value = numericValue(rows[rowIndex][valueIndex])
    if (value === null || value <= 0) continue
    let label
    if (xContext.kind === 'category') label = formatValue(xContext.raw[rowIndex])
    else if (xContext.kind === 'time') label = formatFullX(xContext.values[rowIndex], xContext)
    else label = formatValue(xContext.raw[rowIndex])
    if (label === '') label = '—'
    grouped.set(label, (grouped.get(label) || 0) + value)
  }
  const entries = [...grouped.entries()].map(([label, value]) => ({ label, value }))
  entries.sort((left, right) => right.value - left.value || left.label.localeCompare(right.label))
  if (entries.length === 0) {
    return h('div', { className: 'ts-chartFrame' },
      h('div', { className: 'ts-dataEmpty' }, h(Icon, { name: 'chart', size: 22 }),
        h('span', null, T(t, 'chart.pieNoPositive'))))
  }
  const display = entries.slice(0, 8)
  const rest = entries.slice(8)
  if (rest.length > 0) {
    display.push({
      label: T(t, 'chart.pieOther'),
      value: rest.reduce((sum, entry) => sum + entry.value, 0),
      other: true,
    })
  }
  const total = display.reduce((sum, entry) => sum + entry.value, 0)
  let cursor = -Math.PI / 2
  const arcs = display.map((entry, index) => {
    const ratio = entry.value / total
    const start = cursor
    const end = start + ratio * Math.PI * 2
    cursor = end
    return {
      ...entry, ratio, start, end,
      color: entry.other ? 'var(--ts-ui-label-secondary)' : SERIES_COLORS[index % SERIES_COLORS.length],
    }
  })
  const width = size.width
  const height = size.height
  const ready = width > 0 && height > 0
  const cx = width / 2
  const cy = height / 2
  const outerRadius = Math.max(8, Math.min(width, height) / 2 - 8)
  const innerRadius = chartType === 'donut' ? outerRadius * 0.58 : 0
  const fieldName = columns[valueIndex] ? columns[valueIndex].name : ''
  const categoryName = columns[xIndex] ? columns[xIndex].name : ''
  const shareText = (ratio) => `${(ratio * 100).toFixed(ratio < 0.1 ? 1 : 0)}%`
  const typeLabel = T(t, chartType === 'donut' ? 'chart.donut' : 'chart.pie')
  const ariaLabel = T(t, 'chart.pieAria', {
    type: typeLabel, slices: arcs.length, total: formatAxisNumber(total),
  })
  const slices = arcs.map((arc, index) => {
    const title = `${arc.label}: ${formatValue(arc.value)} · ${shareText(arc.ratio)}`
    if (arc.ratio >= 0.999999) {
      if (innerRadius > 0) {
        return h('circle', {
          key: `slice-${index}`, className: 'tsPieSlice', cx, cy,
          r: (outerRadius + innerRadius) / 2,
          style: { fill: 'none', stroke: arc.color, strokeWidth: outerRadius - innerRadius },
        }, h('title', null, title))
      }
      return h('circle', {
        key: `slice-${index}`, className: 'tsPieSlice', cx, cy, r: outerRadius,
        style: { fill: arc.color },
      }, h('title', null, title))
    }
    return h('path', {
      key: `slice-${index}`, className: 'tsPieSlice',
      d: pieSlicePath(cx, cy, outerRadius, innerRadius, arc.start, arc.end),
      style: { fill: arc.color },
    }, h('title', null, title))
  })
  const percentLabels = arcs.map((arc, index) => {
    if (arc.ratio < 0.07) return null
    const mid = (arc.start + arc.end) / 2
    const labelRadius = innerRadius > 0 ? (innerRadius + outerRadius) / 2 : outerRadius * 0.62
    return h('text', {
      key: `percent-${index}`, className: 'tsPiePercent', textAnchor: 'middle',
      x: cx + labelRadius * Math.cos(mid), y: cy + labelRadius * Math.sin(mid) + 3.4,
    }, shareText(arc.ratio))
  })
  return h('div', { className: 'tsPieFrame' },
    h('div', { className: 'tsPieBody' },
      h('div', {
        className: 'tsPieCanvas', ref: canvasRef, role: 'img',
        'aria-label': ariaLabel, 'aria-describedby': tableIdRef.current,
      },
        ready && width >= 100 && height >= 90
          ? h(React.Fragment, null,
            h('svg', { width, height, viewBox: `0 0 ${width} ${height}`, 'aria-hidden': true },
              slices, percentLabels),
            chartType === 'donut' && innerRadius > 0
              ? h('div', { className: 'tsPieCenter' },
                h('span', { className: 'tsPieCenterValue' }, formatAxisNumber(total)),
                h('span', { className: 'tsPieCenterLabel', title: fieldName }, shortText(fieldName, 16)))
              : null,
          )
          : h('div', { className: 'ts-inlineEmpty' }, T(t, 'chart.tooSmall')),
      ),
      h('ul', { className: 'tsPieLegend', 'aria-label': typeLabel },
        arcs.map((arc, index) => h('li', { key: `${arc.label}-${index}`, className: 'tsPieLegendItem' },
          h('span', { className: 'tsPieLegendSwatch', style: { background: arc.color } }),
          h('span', { className: 'tsPieLegendLabel', title: arc.label }, shortText(arc.label, 22)),
          h('span', { className: 'tsPieLegendValue' }, formatAxisNumber(arc.value)),
          h('span', { className: 'tsPieLegendPercent' }, shareText(arc.ratio)),
        )),
      ),
    ),
    h('table', { className: 'ts-srOnly', id: tableIdRef.current },
      h('caption', null, T(t, 'chart.dataTableCaption')),
      h('thead', null, h('tr', null,
        h('th', { scope: 'col' }, categoryName),
        h('th', { scope: 'col' }, fieldName),
        h('th', { scope: 'col' }, T(t, 'chart.pieShare')),
      )),
      h('tbody', null, arcs.map((arc, index) => h('tr', { key: index },
        h('th', { scope: 'row' }, arc.label),
        h('td', null, formatValue(arc.value)),
        h('td', null, shareText(arc.ratio)),
      ))),
    ),
  )
}

export function TankView({
  columns, rows, yIndex, t,
  gaugeMin, gaugeMax, gaugeWarn, gaugeDanger, unit,
}) {
  const value = rows.length > 0 ? numericValue(rows[rows.length - 1][yIndex]) : null
  if (value === null) {
    return h('div', { className: 'ts-dataEmpty' },
      h(Icon, { name: 'chart', size: 22 }), h('span', null, T(t, 'chart.tankEmpty')))
  }
  const parsedMin = Number(gaugeMin)
  const min = Number.isFinite(parsedMin) ? parsedMin : 0
  const parsedMax = Number(gaugeMax)
  const max = Number.isFinite(parsedMax) && parsedMax > min ? parsedMax : min + 1
  const readThreshold = (raw) => {
    if (raw === '' || raw === null || raw === undefined) return null
    const number = Number(raw)
    return Number.isFinite(number) ? number : null
  }
  const warn = readThreshold(gaugeWarn)
  const danger = readThreshold(gaugeDanger)
  const ratio = Math.max(0, Math.min(1, (value - min) / (max - min)))
  const status = danger !== null && value >= danger ? 'danger' : warn !== null && value >= warn ? 'warn' : 'normal'
  const label = columns[yIndex] ? columns[yIndex].name : ''
  const unitText = typeof unit === 'string' ? unit.trim() : ''
  const percent = Math.round(ratio * 100)
  const aria = T(t, 'chart.tankAria', {
    name: label, value: formatValue(value), unit: unitText ? ` ${unitText}` : '', percent,
  })
  const marks = []
  if (warn !== null && warn >= min && warn <= max) {
    marks.push(h('span', {
      key: 'warn', className: 'tsTankMark tsTankMarkWarn', 'aria-hidden': true,
      style: { bottom: `${((warn - min) / (max - min)) * 100}%` },
      title: T(t, 'chart.gaugeWarn', { value: formatAxisNumber(warn) }),
    }))
  }
  if (danger !== null && danger >= min && danger <= max) {
    marks.push(h('span', {
      key: 'danger', className: 'tsTankMark tsTankMarkDanger', 'aria-hidden': true,
      style: { bottom: `${((danger - min) / (max - min)) * 100}%` },
      title: T(t, 'chart.gaugeDanger', { value: formatAxisNumber(danger) }),
    }))
  }
  const chips = []
  if (warn !== null) chips.push(h('span', { key: 'warn', className: 'tsGaugeChip tsGaugeChipWarn' },
    h('span', { className: 'tsGaugeChipDot', 'aria-hidden': true }),
    T(t, 'chart.gaugeWarn', { value: formatAxisNumber(warn) })))
  if (danger !== null) chips.push(h('span', { key: 'danger', className: 'tsGaugeChip tsGaugeChipDanger' },
    h('span', { className: 'tsGaugeChipDot', 'aria-hidden': true }),
    T(t, 'chart.gaugeDanger', { value: formatAxisNumber(danger) })))
  return h('div', { className: 'tsTankWrap', role: 'img', 'aria-label': aria },
    h('div', { className: cx('tsTank', `tsTank-${status}`) },
      h('div', { className: 'tsTankVessel' },
        h('div', { className: 'tsTankFill', style: { height: `${(ratio * 100).toFixed(2)}%` } }),
        marks,
      ),
      h('div', { className: 'tsTankSide' },
        h('div', { className: 'tsTankLabel', title: label }, shortText(label, 26)),
        h('div', { className: 'tsTankValueRow' },
          h('span', { className: 'tsTankValue' }, formatValue(value)),
          unitText ? h('span', { className: 'tsTankUnit' }, unitText) : null,
        ),
        h('div', { className: 'tsTankPercent' }, `${percent}%`),
        h('div', { className: 'tsTankRange' },
          h('span', null, formatAxisNumber(min)),
          h('span', null, formatAxisNumber(max)),
        ),
        chips.length > 0 ? h('div', { className: 'tsGaugeChips tsTankChips' }, chips) : null,
      ),
    ),
  )
}

export function SparkStatView({ columns, rows, xIndex, yIndex, t }) {
  const tableIdRef = useRef(null)
  if (tableIdRef.current === null) tableIdRef.current = `ts-spark-data-${Math.random().toString(36).slice(2, 9)}`
  const xContext = xIndex >= 0 ? makeXContext(columns[xIndex], rows, xIndex) : null
  const points = []
  for (let rowIndex = 0; rowIndex < rows.length; rowIndex += 1) {
    let x = rowIndex
    if (xContext && (xContext.kind === 'time' || xContext.kind === 'number')) {
      const numericX = numericValue(xContext.values[rowIndex])
      if (numericX === null) continue
      x = numericX
    }
    points.push({ rowIndex, x, value: numericValue(rows[rowIndex][yIndex]) })
  }
  if (xContext && xContext.kind !== 'category') points.sort((left, right) => left.x - right.x || left.rowIndex - right.rowIndex)
  const finite = points.filter((point) => point.value !== null)
  if (finite.length === 0) {
    return h('div', { className: 'ts-dataEmpty' },
      h(Icon, { name: 'chart', size: 22 }), h('span', null, T(t, 'chart.sparkEmpty')))
  }
  const latest = finite[finite.length - 1]
  let low = Math.min(...finite.map((point) => point.value))
  let high = Math.max(...finite.map((point) => point.value))
  if (low === high) {
    const delta = Math.max(Math.abs(low) * 0.1, 1)
    low -= delta
    high += delta
  }
  const xMin = Math.min(...points.map((point) => point.x))
  const xMax = Math.max(...points.map((point) => point.x))
  const xRatio = (point, index) => {
    if (points.length <= 1) return 0.5
    if (xMax === xMin) return index / (points.length - 1)
    return (point.x - xMin) / (xMax - xMin)
  }
  const yOf = (value) => 3 + ((high - value) / (high - low)) * 30
  const runs = []
  let run = []
  for (let index = 0; index < points.length; index += 1) {
    const point = points[index]
    if (point.value === null) {
      if (run.length > 0) { runs.push(run); run = [] }
      continue
    }
    run.push({ ...point, px: 2 + xRatio(point, index) * 96, py: yOf(point.value) })
  }
  if (run.length > 0) runs.push(run)
  const sparkPaths = []
  runs.forEach((pointsInRun, index) => {
    if (pointsInRun.length === 1) {
      const only = pointsInRun[0]
      sparkPaths.push(h('path', {
        key: `spark-point-${index}`, className: 'tsSparkLine', d: `M ${(only.px - 2).toFixed(2)} ${only.py.toFixed(2)} L ${(only.px + 2).toFixed(2)} ${only.py.toFixed(2)}`,
        fill: 'none', vectorEffect: 'non-scaling-stroke',
      }))
      return
    }
    const line = pointsInRun.map((point, pointIndex) => `${pointIndex === 0 ? 'M' : 'L'}${point.px.toFixed(2)} ${point.py.toFixed(2)}`).join(' ')
    const first = pointsInRun[0]
    const last = pointsInRun[pointsInRun.length - 1]
    sparkPaths.push(h('path', {
      key: `spark-area-${index}`, className: 'tsSparkArea',
      d: `${line} L ${last.px.toFixed(2)} 36 L ${first.px.toFixed(2)} 36 Z`,
    }))
    sparkPaths.push(h('path', {
      key: `spark-line-${index}`, className: 'tsSparkLine', d: line,
      fill: 'none', vectorEffect: 'non-scaling-stroke',
      strokeLinejoin: 'round', strokeLinecap: 'round',
    }))
  })
  const columnName = columns[yIndex] ? columns[yIndex].name : ''
  const ariaLabel = T(t, 'chart.sparkAria', {
    name: columnName, value: formatValue(latest.value), points: finite.length,
  })
  let xText = ''
  if (xContext && xIndex >= 0) {
    const rawValue = xContext.kind === 'time' ? xContext.values[latest.rowIndex] : xContext.raw[latest.rowIndex]
    xText = xContext.kind === 'category' ? formatValue(rawValue) : formatXValue(rawValue, xContext)
  }
  return h('div', { className: 'tsSparkWrap', role: 'img', 'aria-label': ariaLabel, 'aria-describedby': tableIdRef.current },
    h('div', { className: 'tsSparkHead' },
      h('div', { className: 'tsSparkValue', title: formatValue(latest.value) }, formatValue(latest.value)),
      columnName ? h('div', { className: 'tsSparkLabel', title: columnName }, shortText(columnName, 24)) : null,
      xText ? h('div', { className: 'tsSparkMeta', title: xText }, xText) : null,
    ),
    h('div', { className: 'tsSparkChart', 'aria-hidden': true },
      h('svg', { viewBox: '0 0 100 36', preserveAspectRatio: 'none', 'aria-hidden': true }, sparkPaths),
    ),
    h('table', { className: 'ts-srOnly', id: tableIdRef.current },
      h('caption', null, T(t, 'chart.dataTableCaption')),
      h('thead', null, h('tr', null,
        h('th', { scope: 'col' }, columns[xIndex] ? columns[xIndex].name : ''),
        h('th', { scope: 'col' }, columnName),
      )),
      h('tbody', null, points.map((point, index) => {
        const rawX = xContext && xContext.kind === 'time'
          ? formatFullX(xContext.values[point.rowIndex], xContext)
          : formatValue(xContext ? xContext.raw[point.rowIndex] : point.rowIndex)
        return h('tr', { key: index },
          h('th', { scope: 'row' }, rawX),
          h('td', null, formatValue(point.value)),
        )
      })),
    ),
  )
}

const CHART_VIEW_RESOLVERS = Object.create(null)

/** Register a client renderer/resolver for a chart id declared in shared/chart-types. */
export function registerChartView(chartType, resolver) {
  if (typeof resolver !== 'function') throw new TypeError('chart view resolver must be a function')
  CHART_VIEW_RESOLVERS[chartType] = resolver
}

function chartFallback(context, key) {
  const { columns, rows, rawRows, t } = context
  return h('div', { className: 'ts-fallback' },
    h(ResultTable, { columns, rows, rawRows, t }),
    h('p', { className: 'ts-fallbackNote' }, T(t, key)))
}

registerChartView('table', (context) => ({ component: ResultTable, props: {
  columns: context.columns, rows: context.rows, rawRows: context.rawRows, t: context.t,
} }))
registerChartView('stat', (context) => (
  context.resolved.yIndices.length === 0
    ? { fallback: 'chart.statEmpty' }
    : { component: StatView, props: {
      columns: context.columns, rows: context.rows,
      xIndex: context.resolved.xIndex, yIndex: context.resolved.yIndices[0], t: context.t,
    } }
))
registerChartView('gauge', (context) => (
  context.resolved.yIndices.length === 0
    ? { fallback: 'chart.gaugeEmpty' }
    : { component: GaugeView, props: {
      columns: context.columns, rows: context.rows,
      xIndex: context.resolved.xIndex, yIndex: context.resolved.yIndices[0], t: context.t,
      gaugeMin: context.gaugeMin, gaugeMax: context.gaugeMax,
      gaugeWarn: context.gaugeWarn, gaugeDanger: context.gaugeDanger, unit: context.unit,
    } }
))
registerChartView('tank', (context) => (
  context.resolved.yIndices.length === 0
    ? { fallback: 'chart.tankEmpty' }
    : { component: TankView, props: {
      columns: context.columns, rows: context.rows,
      yIndex: context.resolved.yIndices[0], t: context.t,
      gaugeMin: context.gaugeMin, gaugeMax: context.gaugeMax,
      gaugeWarn: context.gaugeWarn, gaugeDanger: context.gaugeDanger, unit: context.unit,
    } }
))
registerChartView('sparkline', (context) => (
  context.resolved.yIndices.length === 0
    ? { fallback: 'chart.sparkEmpty' }
    : { component: SparkStatView, props: {
      columns: context.columns, rows: context.rows,
      xIndex: context.resolved.xIndex, yIndex: context.resolved.yIndices[0], t: context.t,
    } }
))
const resolvePieChart = (context) => {
  const fields = resolvePieFields(context.columns, context.rows, context.xField, context.yFields)
  return fields.xIndex < 0 || fields.valueIndex < 0
    ? { fallback: 'chart.pieEmpty' }
    : { component: PieView, props: {
      columns: context.columns, rows: context.rows,
      xIndex: fields.xIndex, valueIndex: fields.valueIndex, chartType: context.chartType, t: context.t,
    } }
}
registerChartView('pie', resolvePieChart)
registerChartView('donut', resolvePieChart)
registerChartView('alarmList', (context) => {
  const fields = resolveAlarmFields(context.columns, context.rows, context.xField, context.severityField, context.messageField)
  return { component: AlarmListView, props: {
    columns: context.columns, rows: context.rows, xIndex: fields.xIndex,
    severityIndex: fields.severityIndex, messageIndex: fields.messageIndex, t: context.t,
  } }
})
registerChartView('stateTimeline', (context) => {
  const fields = resolveStateFields(context.columns, context.rows, context.xField, context.stateField)
  return fields.stateIndex < 0
    ? { fallback: 'chart.stateTimelineEmpty' }
    : { component: StateTimelineView, props: {
      columns: context.columns, rows: context.rows,
      xIndex: fields.xIndex, stateIndex: fields.stateIndex, t: context.t,
    } }
})
registerChartView('histogram', (context) => {
  const valueIndex = resolveHistogramField(context.columns, context.rows, context.yFields)
  return valueIndex < 0
    ? { fallback: 'chart.histogramEmpty' }
    : { component: HistogramView, props: {
      columns: context.columns, rows: context.rows,
      valueIndex, histogramBins: context.histogramBins, t: context.t,
    } }
})
registerChartView('heatmap', (context) => {
  const fields = resolveHeatmapFields(context.columns, context.rows, context.xField, context.yFields, context.seriesField)
  return fields.xIndex < 0 || fields.valueIndex < 0
    ? { fallback: 'chart.heatmapEmpty' }
    : { component: HeatmapView, props: {
      columns: context.columns, rows: context.rows, xIndex: fields.xIndex,
      seriesIndex: fields.seriesIndex, valueIndex: fields.valueIndex, t: context.t,
    } }
})
registerChartView('scatter', (context) => {
  const fields = resolveScatterFields(context.columns, context.rows, context.xField, context.yFields)
  return fields.xIndex < 0 || fields.yIndices.length === 0
    ? { fallback: 'chart.scatterEmpty' }
    : { component: TimeChart, props: {
      columns: context.columns, rows: context.rows, chartType: context.chartType,
      xIndex: fields.xIndex, yIndices: fields.yIndices, t: context.t, cockpit: context.cockpit,
    } }
})
registerChartView('dualCombo', (context) => (
  context.resolved.yIndices.length < 2
    ? { fallback: 'chart.dualComboEmpty' }
    : { component: TimeChart, props: {
      columns: context.columns, rows: context.rows, chartType: context.chartType,
      xIndex: context.resolved.xIndex, yIndices: context.resolved.yIndices,
      t: context.t, cockpit: context.cockpit,
    } }
))

/** Shared resolver for line, area, bar, combo and stacked chart families. */
export const STANDARD_CHART_VIEW = (context) => (
  context.resolved.xIndex < 0 || context.resolved.yIndices.length === 0
    ? { fallback: 'chart.noNumeric' }
    : { component: TimeChart, props: {
      columns: context.columns, rows: context.rows, chartType: context.chartType,
      xIndex: context.resolved.xIndex, yIndices: context.resolved.yIndices,
      t: context.t, cockpit: context.cockpit,
    } }
)

const EMPTY_FIELDS = Object.freeze([])

export function DataView(props) {
  // Chart rendering (dictionary label mapping, field inference over rows, SVG
  // tree building) is expensive. Memoize the produced element so parent
  // re-renders that don't change the data or config — e.g. dashboard drag
  // previews — leave the chart subtree untouched.
  const yFieldKey = Array.isArray(props.yFields) ? props.yFields.join(' ') : ''
  const rendered = useMemo(() => {
    const result = applyDictionaryLabels(props.result)
    const columns = result && Array.isArray(result.columns) ? result.columns : []
    const rows = result && Array.isArray(result.rows) ? result.rows : []
    const rawRows = result && Array.isArray(result.rawRows) ? result.rawRows : rows
    if (rows.length === 0) {
      return h('div', { className: 'ts-dataEmpty' }, h(Icon, { name: 'chart', size: 22 }), h('span', null, T(props.t, 'chart.empty')))
    }
    const yFields = Array.isArray(props.yFields) ? props.yFields : EMPTY_FIELDS
    const context = {
      ...props, yFields, columns, rows, rawRows,
      resolved: resolveFields(columns, rows, props.xField, yFields),
    }
    const resolver = CHART_VIEW_RESOLVERS[props.chartType] || STANDARD_CHART_VIEW
    const view = resolver(context)
    if (view.fallback) return chartFallback(context, view.fallback)
    return h(view.component, view.props)
  }, [
    props.result, props.chartType, props.xField, yFieldKey,
    props.gaugeMin, props.gaugeMax, props.gaugeWarn, props.gaugeDanger, props.unit,
    props.seriesField, props.severityField, props.messageField, props.stateField,
    props.histogramBins, props.cockpit, props.t,
  ])
  return rendered
}
