/** Decorative SVG glyphs naming each report chart type on report cards. */

import { h } from './runtime.js'

export function ReportTypeGlyph({ type }) {
  const svg = (children) => h('svg', {
    width: 22,
    height: 22,
    viewBox: '0 0 24 24',
    fill: 'none',
    'aria-hidden': true,
    focusable: 'false',
  }, children)
  if (type === 'bar') {
    return svg([
      h('rect', { key: 'a', x: 4, y: 12, width: 3.5, height: 8, rx: 1.2, fill: 'currentColor' }),
      h('rect', { key: 'b', x: 10.25, y: 7, width: 3.5, height: 13, rx: 1.2, fill: 'currentColor' }),
      h('rect', { key: 'c', x: 16.5, y: 10, width: 3.5, height: 10, rx: 1.2, fill: 'currentColor', opacity: 0.62 }),
    ])
  }
  if (type === 'area') {
    return svg([
      h('path', { key: 'fill', d: 'M3 17.5l4.5-5 4 3 4.5-6 5 2.5v8H3z', fill: 'currentColor', opacity: 0.16 }),
      h('path', { key: 'line', d: 'M3 17.5l4.5-5 4 3 4.5-6 5 2.5', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round' }),
      h('circle', { key: 'dot', cx: 21, cy: 12, r: 1.8, fill: 'currentColor' }),
    ])
  }
  if (type === 'combo') {
    return svg([
      h('rect', { key: 'bar-a', x: 4, y: 13, width: 3, height: 7, rx: 1, fill: 'currentColor', opacity: 0.42 }),
      h('rect', { key: 'bar-b', x: 9, y: 11, width: 3, height: 9, rx: 1, fill: 'currentColor', opacity: 0.42 }),
      h('rect', { key: 'bar-c', x: 14, y: 14, width: 3, height: 6, rx: 1, fill: 'currentColor', opacity: 0.42 }),
      h('path', { key: 'line', d: 'M4 11l4.5-5 4.5 3 6-5', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round' }),
      h('circle', { key: 'dot', cx: 19, cy: 4, r: 1.8, fill: 'currentColor' }),
    ])
  }
  if (type === 'stackedBar') {
    return svg([
      h('rect', { key: 's1', x: 5, y: 15, width: 5, height: 5, rx: 1, fill: 'currentColor', opacity: 0.5 }),
      h('rect', { key: 's2', x: 5, y: 10, width: 5, height: 5, rx: 1, fill: 'currentColor', opacity: 0.76 }),
      h('rect', { key: 's3', x: 5, y: 6, width: 5, height: 4, rx: 1, fill: 'currentColor' }),
      h('rect', { key: 't1', x: 14, y: 16, width: 5, height: 4, rx: 1, fill: 'currentColor', opacity: 0.5 }),
      h('rect', { key: 't2', x: 14, y: 10, width: 5, height: 6, rx: 1, fill: 'currentColor', opacity: 0.76 }),
    ])
  }
  if (type === 'stackedArea') {
    return svg([
      h('path', { key: 'low', d: 'M3 19l4-3 4 2 4-3 6 2v3H3z', fill: 'currentColor', opacity: 0.18 }),
      h('path', { key: 'high', d: 'M3 15l4-4 4 2 4-3 6 2v3l-6-2-4 3-4-2-4 3z', fill: 'currentColor', opacity: 0.28 }),
      h('path', { key: 'top', d: 'M3 15l4-4 4 2 4-3 6 2', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round' }),
      h('path', { key: 'lowline', d: 'M3 19l4-3 4 2 4-3 6 2', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round', strokeLinejoin: 'round', opacity: 0.65 }),
    ])
  }
  if (type === 'scatter') {
    return svg([
      h('path', { key: 'axes', d: 'M4 3.5v16h16', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round', opacity: 0.45 }),
      h('circle', { key: 'a', cx: 7.2, cy: 15.2, r: 1.8, fill: 'currentColor' }),
      h('circle', { key: 'b', cx: 10.8, cy: 10.5, r: 1.8, fill: 'currentColor', opacity: 0.72 }),
      h('circle', { key: 'c', cx: 14.6, cy: 13.4, r: 1.8, fill: 'currentColor', opacity: 0.88 }),
      h('circle', { key: 'd', cx: 18.1, cy: 6.2, r: 1.8, fill: 'currentColor' }),
    ])
  }
  if (type === 'heatmap') {
    return svg([
      h('rect', { key: 'a', x: 4, y: 4, width: 4.7, height: 4.7, rx: 1, fill: 'currentColor', opacity: 0.24 }),
      h('rect', { key: 'b', x: 9.65, y: 4, width: 4.7, height: 4.7, rx: 1, fill: 'currentColor', opacity: 0.58 }),
      h('rect', { key: 'c', x: 15.3, y: 4, width: 4.7, height: 4.7, rx: 1, fill: 'currentColor', opacity: 0.9 }),
      h('rect', { key: 'd', x: 4, y: 9.65, width: 4.7, height: 4.7, rx: 1, fill: 'currentColor', opacity: 0.68 }),
      h('rect', { key: 'e', x: 9.65, y: 9.65, width: 4.7, height: 4.7, rx: 1, fill: 'currentColor', opacity: 0.38 }),
      h('rect', { key: 'f', x: 15.3, y: 9.65, width: 4.7, height: 4.7, rx: 1, fill: 'currentColor', opacity: 0.54 }),
      h('rect', { key: 'g', x: 4, y: 15.3, width: 4.7, height: 4.7, rx: 1, fill: 'currentColor', opacity: 0.44 }),
      h('rect', { key: 'h', x: 9.65, y: 15.3, width: 4.7, height: 4.7, rx: 1, fill: 'currentColor', opacity: 0.84 }),
      h('rect', { key: 'i', x: 15.3, y: 15.3, width: 4.7, height: 4.7, rx: 1, fill: 'currentColor', opacity: 0.26 }),
    ])
  }
  if (type === 'histogram') {
    return svg([
      h('path', { key: 'axes', d: 'M4 4v15.5h16', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round', opacity: 0.45 }),
      h('rect', { key: 'a', x: 5.4, y: 12, width: 3.4, height: 7.5, rx: 0.8, fill: 'currentColor', opacity: 0.48 }),
      h('rect', { key: 'b', x: 8.8, y: 7.4, width: 3.4, height: 12.1, rx: 0.8, fill: 'currentColor', opacity: 0.82 }),
      h('rect', { key: 'c', x: 12.2, y: 9.5, width: 3.4, height: 10, rx: 0.8, fill: 'currentColor', opacity: 0.7 }),
      h('rect', { key: 'd', x: 15.6, y: 14.2, width: 3.4, height: 5.3, rx: 0.8, fill: 'currentColor', opacity: 0.4 }),
    ])
  }
  if (type === 'alarmList') {
    return svg([
      h('path', { key: 'bell', d: 'M6.2 16.5h11.6l-1.5-2.1V10a4.3 4.3 0 0 0-8.6 0v4.4l-1.5 2.1Z', stroke: 'currentColor', strokeWidth: 1.6, strokeLinejoin: 'round' }),
      h('path', { key: 'clapper', d: 'M9.7 18.2a2.4 2.4 0 0 0 4.6 0', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round' }),
      h('path', { key: 'stem', d: 'M12 4V2.5', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round' }),
      h('circle', { key: 'alert', cx: 18.3, cy: 5.2, r: 2.2, fill: 'currentColor' }),
    ])
  }
  if (type === 'stateTimeline') {
    return svg([
      h('rect', { key: 'a', x: 3.5, y: 7.2, width: 6.2, height: 8.6, rx: 1.5, fill: 'currentColor' }),
      h('rect', { key: 'b', x: 9.7, y: 7.2, width: 4.5, height: 8.6, rx: 0.6, fill: 'currentColor', opacity: 0.58 }),
      h('rect', { key: 'c', x: 14.2, y: 7.2, width: 2.7, height: 8.6, rx: 0.6, fill: 'currentColor', opacity: 0.32 }),
      h('rect', { key: 'd', x: 16.9, y: 7.2, width: 4.1, height: 8.6, rx: 1.5, fill: 'currentColor', opacity: 0.76 }),
      h('path', { key: 'axis', d: 'M3.5 19h17', stroke: 'currentColor', strokeWidth: 1.2, strokeLinecap: 'round', opacity: 0.36 }),
    ])
  }
  if (type === 'dualCombo') {
    return svg([
      h('path', { key: 'axes', d: 'M4 4v15h15M20 5v12', stroke: 'currentColor', strokeWidth: 1.2, strokeLinecap: 'round', opacity: 0.36 }),
      h('rect', { key: 'bar-a', x: 5, y: 13, width: 2.7, height: 6, rx: 0.9, fill: 'currentColor', opacity: 0.42 }),
      h('rect', { key: 'bar-b', x: 8.4, y: 11, width: 2.7, height: 8, rx: 0.9, fill: 'currentColor', opacity: 0.42 }),
      h('rect', { key: 'bar-c', x: 11.8, y: 14, width: 2.7, height: 5, rx: 0.9, fill: 'currentColor', opacity: 0.42 }),
      h('path', { key: 'line', d: 'M5 10l4-4 4.2 3 5.2-5', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round' }),
      h('circle', { key: 'dot', cx: 18.4, cy: 4, r: 1.7, fill: 'currentColor' }),
      h('path', { key: 'ticks', d: 'M20.2 8.2h1.5M20.2 13h1.5', stroke: 'currentColor', strokeWidth: 1.2, strokeLinecap: 'round', opacity: 0.7 }),
    ])
  }
  if (type === 'tank') {
    return svg([
      h('path', { key: 'wall', d: 'M5 5h14v11a2.5 2.5 0 0 1-2.5 2.5h-9A2.5 2.5 0 0 1 5 16z', stroke: 'currentColor', strokeWidth: 1.5, opacity: 0.58 }),
      h('path', { key: 'liquid', d: 'M6.2 13.2c1.8-1.2 3.6-1.2 5.4 0s3.6 1.2 6.2 0v2.7a1.6 1.6 0 0 1-1.6 1.6H7.8a1.6 1.6 0 0 1-1.6-1.6z', fill: 'currentColor', opacity: 0.76 }),
      h('path', { key: 'cap', d: 'M8 5V3.5h8V5', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round', opacity: 0.45 }),
    ])
  }
  if (type === 'sparkline') {
    return svg([
      h('path', { key: 'head', d: 'M3.5 5.5h17', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', opacity: 0.38 }),
      h('path', { key: 'spark', d: 'M3.5 17l4-4 3.3 2.5 4.1-5.8 3.3 3 2.3-2', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round' }),
      h('circle', { key: 'dot', cx: 20.5, cy: 10.7, r: 1.8, fill: 'currentColor' }),
      h('path', { key: 'base', d: 'M3.5 20.5h17', stroke: 'currentColor', strokeWidth: 1.1, strokeLinecap: 'round', opacity: 0.25 }),
    ])
  }
  if (type === 'pie') {
    return svg([
      h('circle', { key: 'outline', cx: 12, cy: 12, r: 8.2, stroke: 'currentColor', strokeWidth: 1.5, opacity: 0.35 }),
      h('path', { key: 'slice', d: 'M12 12V3.8A8.2 8.2 0 0 1 19.3 8Z', fill: 'currentColor', opacity: 0.82 }),
      h('path', { key: 'cut', d: 'M12 12l7.3-4M12 12l-2.4 7.7', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round', opacity: 0.5 }),
    ])
  }
  if (type === 'donut') {
    return svg([
      h('circle', { key: 'track', cx: 12, cy: 12, r: 7.8, stroke: 'currentColor', strokeWidth: 3.1, opacity: 0.22 }),
      h('circle', { key: 'ring', cx: 12, cy: 12, r: 7.8, stroke: 'currentColor', strokeWidth: 3.1, strokeDasharray: '28 49', strokeLinecap: 'round', transform: 'rotate(-90 12 12)' }),
      h('circle', { key: 'hole', cx: 12, cy: 12, r: 3.2, fill: 'none' }),
    ])
  }
  if (type === 'gauge') {
    return svg([
      h('path', { key: 'arc', d: 'M5 17a8 8 0 1 1 14 0', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', opacity: 0.42 }),
      h('path', { key: 'arc-fill', d: 'M12 18a8 8 0 0 1-7-10', stroke: 'currentColor', strokeWidth: 2.4, strokeLinecap: 'round' }),
      h('circle', { key: 'needle', cx: 12, cy: 17, r: 1.7, fill: 'currentColor' }),
      h('path', { key: 'pin', d: 'M12 17l4-6', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round' }),
    ])
  }
  if (type === 'stat') {
    return svg(h('path', {
      d: 'M3 12h3.2l2.1-6 4.1 12 2.4-6H21',
      stroke: 'currentColor',
      strokeWidth: 1.8,
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
    }))
  }
  if (type === 'table') {
    return svg([
      h('rect', { key: 'frame', x: 3.5, y: 4.5, width: 17, height: 15, rx: 2.5, stroke: 'currentColor', strokeWidth: 1.5 }),
      h('path', { key: 'grid', d: 'M3.5 9.5h17M9.5 9.5v10', stroke: 'currentColor', strokeWidth: 1.5 }),
      h('path', { key: 'rows', d: 'M12.5 13h5M12.5 16h3.5', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round' }),
    ])
  }
  return svg([
    h('path', { key: 'line', d: 'M3 17.5l4.5-5 4 3 4.5-6 5 2.5', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round' }),
    h('circle', { key: 'dot', cx: 21, cy: 12, r: 1.8, fill: 'currentColor' }),
  ])
}
