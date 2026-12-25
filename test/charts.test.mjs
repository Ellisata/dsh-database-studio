import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { StudioStore } from '../lib/store.js'
import { StudioService } from '../lib/studio.js'

class MemoryCredentials {
  constructor() { this.records = new Map() }
  async readRecord(key) { return this.records.get(key) }
  async modifyRecord(key, mutate) {
    const next = await mutate(this.records.get(key))
    if (next === undefined) return this.records.get(key)
    this.records.set(key, next)
    return next
  }
  async deleteRecord(key) { this.records.delete(key) }
  async listRecords() {
    return [...this.records].map(([key, record]) => ({ key, kind: record.kind }))
  }
}

test('gauge reports persist range, thresholds and unit, and reject an inverted range', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'database-studio-chart-schema-'))
  try {
    const service = new StudioService({
      store: new StudioStore({ file: path.join(dir, 'store.sqlite') }),
      credentials: new MemoryCredentials(),
    })
    const connection = await service.saveConnection({
      name: 'charts', kind: 'influxdb3', url: 'http://127.0.0.1:8181',
      database: 'metrics', token: 'secret',
    })
    const base = {
      connectionId: connection.id,
      name: '液位',
      sql: "SELECT time, level FROM tank WHERE time >= now() - INTERVAL '24 hours'",
      chartType: 'gauge',
      xField: 'time',
      yFields: ['level'],
    }
    const saved = await service.saveReport({
      ...base,
      gaugeMin: 0,
      gaugeMax: 10,
      gaugeWarn: 7,
      gaugeDanger: 9,
      unit: 'm',
    })
    assert.equal(saved.gaugeMin, 0)
    assert.equal(saved.gaugeMax, 10)
    assert.equal(saved.gaugeWarn, 7)
    assert.equal(saved.gaugeDanger, 9)
    assert.equal(saved.unit, 'm')

    const defaults = await service.saveReport({ ...base, name: '液位默认量程' })
    assert.deepEqual(
      [defaults.gaugeMin, defaults.gaugeMax, defaults.gaugeWarn, defaults.gaugeDanger, defaults.unit],
      [0, 100, null, null, ''],
    )
    await assert.rejects(
      () => service.saveReport({ ...base, name: '倒置量程', gaugeMin: 10, gaugeMax: 0 }),
      (error) => error.code === 'report-invalid',
    )
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('combo, stacked bar and stacked area report types are accepted', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'database-studio-chart-types-'))
  try {
    const service = new StudioService({
      store: new StudioStore({ file: path.join(dir, 'store.sqlite') }),
      credentials: new MemoryCredentials(),
    })
    const connection = await service.saveConnection({
      name: 'charts', kind: 'influxdb3', url: 'http://127.0.0.1:8182',
      database: 'metrics', token: 'secret',
    })
    for (const chartType of ['combo', 'stackedBar', 'stackedArea']) {
      const saved = await service.saveReport({
        connectionId: connection.id,
        name: chartType,
        sql: "SELECT time, a, b FROM samples WHERE time >= now() - INTERVAL '24 hours'",
        chartType,
        xField: 'time',
        yFields: ['a', 'b'],
      })
      assert.equal(saved.chartType, chartType)
    }
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('analysis chart types persist their field mapping and validate histogram bins', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'database-studio-chart-analysis-'))
  try {
    const service = new StudioService({
      store: new StudioStore({ file: path.join(dir, 'store.sqlite') }),
      credentials: new MemoryCredentials(),
    })
    const connection = await service.saveConnection({
      name: 'charts', kind: 'influxdb3', url: 'http://127.0.0.1:8183',
      database: 'metrics', token: 'secret',
    })
    const base = {
      connectionId: connection.id,
      sql: "SELECT time, device, level, message, state, value FROM samples WHERE time >= now() - INTERVAL '24 hours'",
      xField: 'time',
    }
    for (const chartType of ['scatter', 'heatmap', 'histogram', 'alarmList', 'stateTimeline']) {
      const saved = await service.saveReport({
        ...base, name: chartType, chartType, yFields: ['value'],
      })
      assert.equal(saved.chartType, chartType)
      assert.equal(saved.histogramBins, 12)
      assert.equal(saved.seriesField, '')
      assert.equal(saved.severityField, '')
      assert.equal(saved.messageField, '')
      assert.equal(saved.stateField, '')
    }

    const mapped = await service.saveReport({
      ...base,
      name: '告警映射', chartType: 'alarmList',
      severityField: 'level', messageField: 'message', stateField: 'state',
      seriesField: 'device', histogramBins: 18,
    })
    assert.deepEqual(
      [mapped.seriesField, mapped.severityField, mapped.messageField, mapped.stateField, mapped.histogramBins],
      ['device', 'level', 'message', 'state', 18],
    )

    for (const histogramBins of [2, 41, 3.5, 'many']) {
      await assert.rejects(
        () => service.saveReport({ ...base, name: 'bad bins', chartType: 'histogram', histogramBins }),
        (error) => error.code === 'report-invalid',
      )
    }
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('third-batch chart types are accepted and tank shares gauge range validation', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'database-studio-chart-third-'))
  try {
    const service = new StudioService({
      store: new StudioStore({ file: path.join(dir, 'store.sqlite') }),
      credentials: new MemoryCredentials(),
    })
    const connection = await service.saveConnection({
      name: 'charts', kind: 'influxdb3', url: 'http://127.0.0.1:8184',
      database: 'metrics', token: 'secret',
    })
    const base = {
      connectionId: connection.id,
      sql: "SELECT time, equipment, value, other FROM samples WHERE time >= now() - INTERVAL '24 hours'",
      xField: 'time',
      yFields: ['value', 'other'],
    }
    for (const chartType of ['dualCombo', 'tank', 'pie', 'donut', 'sparkline']) {
      const saved = await service.saveReport({ ...base, name: chartType, chartType })
      assert.equal(saved.chartType, chartType)
    }

    const tank = await service.saveReport({
      ...base, name: '液位', chartType: 'tank',
      gaugeMin: 0, gaugeMax: 10, gaugeWarn: 7, gaugeDanger: 9, unit: 'm',
    })
    assert.deepEqual([tank.gaugeMin, tank.gaugeMax, tank.gaugeWarn, tank.gaugeDanger, tank.unit], [0, 10, 7, 9, 'm'])
    await assert.rejects(
      () => service.saveReport({ ...base, name: '倒置液位量程', chartType: 'tank', gaugeMin: 10, gaugeMax: 0 }),
      (error) => error.code === 'report-invalid',
    )
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})
