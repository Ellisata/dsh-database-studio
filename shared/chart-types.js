/**
 * Chart metadata shared by the host and the browser bundle.
 *
 * Keep this module free of Node.js, React and DSH imports: it is the single
 * source of truth for chart ids, default footprints and configurable options.
 * Renderers are registered separately on the client by chart id.
 */
const definitions = {
  line: { defaultSize: { w: 6, h: 4 }, minHeight: 4, options: ['fields'] },
  area: { defaultSize: { w: 6, h: 4 }, minHeight: 4, options: ['fields'] },
  bar: { defaultSize: { w: 6, h: 4 }, minHeight: 4, options: ['fields'] },
  combo: { defaultSize: { w: 6, h: 4 }, minHeight: 4, options: ['fields'] },
  stackedBar: { defaultSize: { w: 6, h: 4 }, minHeight: 4, options: ['fields'] },
  stackedArea: { defaultSize: { w: 6, h: 4 }, minHeight: 4, options: ['fields'] },
  dualCombo: { defaultSize: { w: 6, h: 4 }, minHeight: 4, options: ['fields'] },
  scatter: { defaultSize: { w: 6, h: 4 }, minHeight: 4, options: ['fields'] },
  heatmap: { defaultSize: { w: 6, h: 5 }, minHeight: 4, options: ['fields', 'seriesField'] },
  histogram: { defaultSize: { w: 6, h: 4 }, minHeight: 4, options: ['fields', 'histogramBins'] },
  stat: { defaultSize: { w: 4, h: 2 }, minHeight: 2, options: ['fields'] },
  gauge: { defaultSize: { w: 4, h: 5 }, minHeight: 4, options: ['fields', 'gaugeRange'] },
  tank: { defaultSize: { w: 4, h: 5 }, minHeight: 4, options: ['fields', 'gaugeRange'] },
  sparkline: { defaultSize: { w: 4, h: 4 }, minHeight: 4, options: ['fields'] },
  pie: { defaultSize: { w: 5, h: 4 }, minHeight: 4, options: ['fields'] },
  donut: { defaultSize: { w: 5, h: 4 }, minHeight: 4, options: ['fields'] },
  alarmList: { defaultSize: { w: 6, h: 5 }, minHeight: 4, options: ['fields', 'alarmFields'] },
  stateTimeline: { defaultSize: { w: 8, h: 4 }, minHeight: 4, options: ['fields', 'stateField'] },
  table: { defaultSize: { w: 12, h: 4 }, minHeight: 4, options: [] },
}

export const CHART_DEFINITIONS = Object.freeze(Object.fromEntries(
  Object.entries(definitions).map(([id, definition]) => [
    id,
    Object.freeze({
      id,
      ...definition,
      defaultSize: Object.freeze({ ...definition.defaultSize }),
      options: Object.freeze([...definition.options]),
    }),
  ]),
))

export const CHART_TYPES = Object.freeze(Object.keys(CHART_DEFINITIONS))

export function isChartType(value) {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(CHART_DEFINITIONS, value)
}

export function chartDefinition(value) {
  return isChartType(value) ? CHART_DEFINITIONS[value] : null
}
