import test from 'node:test'
import assert from 'node:assert/strict'
import * as chartModel from '../src/client/chart-model.js'
import {
  dashboardAccentInfo,
  normalizeHexColorInput,
} from '../shared/dashboard-policy.js'

// Import the actual browser modules instead of slicing source text out of the
// generated bundle. These helpers are deliberately free of DOM/React access.
const helpers = {
  numericValue: chartModel.numericValue,
  resolveScatterFields: chartModel.resolveScatterFields,
  resolveHeatmapFields: chartModel.resolveHeatmapFields,
  resolveHistogramField: chartModel.resolveHistogramField,
  resolveAlarmFields: chartModel.resolveAlarmFields,
  resolveStateFields: chartModel.resolveStateFields,
  resolvePieFields: chartModel.resolvePieFields,
}
const accentHelpers = { dashboardAccentInfo, normalizeHexColorInput }
const labelHelpers = { applyDictionaryLabels: chartModel.applyDictionaryLabels }

const columns = [
  { name: 'time', type: 'TIMESTAMP' },
  { name: 'device', type: 'VARCHAR' },
  { name: 'temp', type: 'FLOAT' },
  { name: 'pressure', type: 'DOUBLE' },
  { name: 'level', type: 'VARCHAR' },
  { name: 'message', type: 'VARCHAR' },
  { name: 'state', type: 'VARCHAR' },
]
const rows = [
  ['2026-01-01T00:00:00Z', 'M1', 20.5, 1.1, 'critical', 'overheat', 'running'],
  ['2026-01-01T01:00:00Z', 'M2', 18.2, 0.9, 'warning', 'high pressure', 'fault'],
]

test('numericValue accepts finite numbers and numeric strings but ignores blanks and NaN', () => {
  assert.equal(helpers.numericValue(2.5), 2.5)
  assert.equal(helpers.numericValue(' 3.25 '), 3.25)
  assert.equal(helpers.numericValue(''), null)
  assert.equal(helpers.numericValue('not-a-number'), null)
  assert.equal(helpers.numericValue(Infinity), null)
  assert.equal(helpers.numericValue(null), null)
})

test('scatter resolves numeric X and keeps selected Y columns as separate series', () => {
  const auto = helpers.resolveScatterFields(columns, rows, '', [])
  assert.equal(auto.xIndex, 2)
  assert.deepEqual(auto.yIndices, [3])
  const chosen = helpers.resolveScatterFields(columns, rows, 'pressure', ['temp', 'temp', 'pressure', 'device'])
  assert.equal(chosen.xIndex, 3)
  assert.deepEqual(chosen.yIndices, [2])
  assert.deepEqual(chosen.yNames, ['temp'])
})

test('heatmap resolves time as columns, device as rows and the first numeric value column', () => {
  const auto = helpers.resolveHeatmapFields(columns, rows, '', [], '')
  assert.deepEqual([auto.xIndex, auto.seriesIndex, auto.valueIndex], [0, 1, 2])
  const chosen = helpers.resolveHeatmapFields(columns, rows, 'device', ['pressure'], 'temp')
  assert.deepEqual([chosen.xIndex, chosen.seriesIndex, chosen.valueIndex], [1, 2, 3])
})

test('histogram picks the configured numeric field or falls back to the first numeric column', () => {
  assert.equal(helpers.resolveHistogramField(columns, rows, []), 2)
  assert.equal(helpers.resolveHistogramField(columns, rows, ['pressure']), 3)
  assert.equal(helpers.resolveHistogramField(columns, rows, ['state']), 2)
  assert.equal(helpers.resolveHistogramField([{ name: 'state', type: 'VARCHAR' }], [['running']], []), -1)
})

test('pie prefers a categorical label column and the first usable numeric value', () => {
  const auto = helpers.resolvePieFields(columns, rows, '', [])
  assert.deepEqual([auto.xIndex, auto.valueIndex], [1, 2])
  const chosen = helpers.resolvePieFields(columns, rows, 'level', ['pressure', 'temp'])
  assert.deepEqual([chosen.xIndex, chosen.valueIndex], [4, 3])
  const numericLabel = helpers.resolvePieFields(columns, rows, 'temp', ['pressure'])
  assert.deepEqual([numericLabel.xIndex, numericLabel.valueIndex], [2, 3])
})

test('dashboard accent preview uses the same contrast gate and fallback as the server', () => {
  const good = accentHelpers.dashboardAccentInfo('#0F766E')
  assert.equal(good.accepted, true)
  assert.equal(good.hex, '#0f766e')
  assert.equal(good.color, '#0f766e')
  assert.ok(good.contrast >= 4.5)

  const low = accentHelpers.dashboardAccentInfo('#ffff00')
  assert.equal(low.formatOk, true)
  assert.equal(low.accepted, false)
  assert.equal(low.color, '#2563eb')
  assert.ok(low.contrast < 4.5)

  const invalid = accentHelpers.dashboardAccentInfo('red')
  assert.equal(invalid.formatOk, false)
  assert.equal(invalid.color, '#2563eb')
  assert.equal(invalid.contrast, null)
})

test('dictionary labels replace matching tag cells without mutating the raw result', () => {
  const input = {
    columns: [{ name: 'thing_model_code' }, { name: 'property_code' }, { name: 'value' }],
    rows: [
      ['M1', 'TEMP', 20],
      ['M2', 'TEMP', 21],
      ['M1', 'PRESSURE', 100],
      ['UNKNOWN', 'OTHER', 4],
    ],
    labels: {
      models: [['M1', '一号设备'], ['M2', '二号设备']],
      properties: [['M1', 'TEMP', '温度A'], ['M2', 'TEMP', '温度B']],
      globalProperties: [['PRESSURE', '压力']],
    },
  }
  const originalRows = input.rows.map((row) => [...row])
  const output = labelHelpers.applyDictionaryLabels(input)
  assert.deepEqual(output.rows, [
    ['一号设备', '温度A', 20],
    ['二号设备', '温度B', 21],
    ['一号设备', '压力', 100],
    ['UNKNOWN', 'OTHER', 4],
  ])
  assert.deepEqual(output.rawRows, originalRows)
  assert.deepEqual(input.rows, originalRows)
  const missingLabels = { columns: input.columns, rows: input.rows }
  assert.equal(labelHelpers.applyDictionaryLabels(missingLabels), missingLabels)
})

test('dictionary labels honor custom translated column indexes and fall back to default names', () => {
  const custom = {
    columns: [{ name: 'ts' }, { name: 'model_key' }, { name: 'param_key' }, { name: 'value' }],
    rows: [
      ['2026-01-01', 'M1', 'TEMP', 20],
      ['2026-01-01', 'M2', 'PRESSURE', 100],
    ],
    labels: {
      columns: { model: [1], property: [2] },
      models: [['M1', '一号设备'], ['M2', '二号设备']],
      properties: [['M1', 'TEMP', '温度A'], ['M2', 'PRESSURE', '压力B']],
      globalProperties: [],
    },
  }
  const output = labelHelpers.applyDictionaryLabels(custom)
  assert.deepEqual(output.rows, [
    ['2026-01-01', '一号设备', '温度A', 20],
    ['2026-01-01', '二号设备', '压力B', 100],
  ])
  assert.deepEqual(custom.rows, [
    ['2026-01-01', 'M1', 'TEMP', 20],
    ['2026-01-01', 'M2', 'PRESSURE', 100],
  ])
  // Legacy labels without explicit columns still resolve the historical names.
  const legacy = {
    columns: [{ name: 'thing_model_code' }, { name: 'property_code' }],
    rows: [['M1', 'TEMP']],
    labels: {
      models: [['M1', '一号设备']],
      properties: [['M1', 'TEMP', '温度A']],
      globalProperties: [],
    },
  }
  assert.deepEqual(labelHelpers.applyDictionaryLabels(legacy).rows, [['一号设备', '温度A']])
  // Custom column names are not translated unless the labels name them.
  const untouched = {
    columns: [{ name: 'model_key' }, { name: 'param_key' }],
    rows: [['M1', 'TEMP']],
    labels: { models: [['M1', '一号设备']], properties: [['M1', 'TEMP', '温度A']], globalProperties: [] },
  }
  assert.equal(labelHelpers.applyDictionaryLabels(untouched), untouched)
})

test('alarm and state mapping infer common names and honor explicit fields', () => {
  const alarm = helpers.resolveAlarmFields(columns, rows, '', '', '')
  assert.deepEqual([alarm.xIndex, alarm.severityIndex, alarm.messageIndex], [0, 4, 5])
  const explicit = helpers.resolveAlarmFields(columns, rows, 'time', 'state', 'device')
  assert.deepEqual([explicit.xIndex, explicit.severityIndex, explicit.messageIndex], [0, 6, 1])
  const state = helpers.resolveStateFields(columns, rows, '', '')
  assert.deepEqual([state.xIndex, state.stateIndex], [0, 6])
  const swapped = helpers.resolveStateFields(columns, rows, 'state', 'device')
  assert.deepEqual([swapped.xIndex, swapped.stateIndex], [6, 1])
})
