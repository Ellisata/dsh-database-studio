import test from 'node:test'
import assert from 'node:assert/strict'
import {
  ALARMS,
  DEVICES,
  READING_ROWS_PER_DEVICE,
  START_MS,
  STEP_MINUTES,
  alarmLines,
  alarmRows,
  buildReadings,
  readingLines,
  tdChildName,
  tdInsertStatements,
  tdSetupStatements,
} from '../demo/seed.mjs'
import { startThingModelServer } from '../demo/thing-model-server.mjs'

const STEP_MS = STEP_MINUTES * 60_000

function readingAt(readings, deviceId, isoTimestamp) {
  const deviceOffset = DEVICES.findIndex((device) => device.id === deviceId) * READING_ROWS_PER_DEVICE
  const ts = Date.parse(isoTimestamp)
  const index = (ts - START_MS) / STEP_MS
  assert.ok(Number.isInteger(index) && index >= 0 && index < READING_ROWS_PER_DEVICE, `timestamp ${isoTimestamp} is on the 5-minute grid`)
  return readings[deviceOffset + index]
}

test('the demo dataset has a fixed shape and is deterministic across builds', () => {
  const first = buildReadings()
  const second = buildReadings()
  assert.deepEqual(first, second)
  assert.equal(first.length, DEVICES.length * READING_ROWS_PER_DEVICE)
  assert.equal(readingLines().length, first.length)
  assert.equal(alarmLines().length, ALARMS.length)
  assert.equal(first[0].ts, START_MS)
  assert.equal(first[0].deviceId, 'METER-01')
  assert.equal(first[READING_ROWS_PER_DEVICE - 1].ts, START_MS + (READING_ROWS_PER_DEVICE - 1) * STEP_MS)
  assert.equal(first[READING_ROWS_PER_DEVICE].ts, START_MS)
  for (const row of first) {
    assert.ok(row.voltage > 200 && row.voltage < 430, `voltage in range: ${row.voltage}`)
    assert.ok(row.current > 0 && row.current < 40, `current in range: ${row.current}`)
    assert.ok(row.power > 0.1 && row.power < 12, `power in range: ${row.power}`)
    assert.ok(row.temperature > 15 && row.temperature < 50, `temperature in range: ${row.temperature}`)
  }
})

test('planted anomalies line up with the alarm windows', () => {
  const readings = buildReadings()
  assert.ok(readingAt(readings, 'METER-03', '2026-12-20T05:55:00Z').voltage < 395)
  assert.ok(readingAt(readings, 'METER-03', '2026-12-20T06:00:00Z').voltage > 418)
  assert.ok(readingAt(readings, 'METER-03', '2026-12-20T07:30:00Z').voltage > 418)
  assert.ok(readingAt(readings, 'METER-03', '2026-12-20T07:35:00Z').voltage < 395)
  assert.ok(readingAt(readings, 'METER-02', '2026-12-22T02:30:00Z').temperature > 40)
  assert.ok(readingAt(readings, 'METER-02', '2026-12-22T03:05:00Z').temperature < 38)
})

test('alarm rows join device model codes and sort by time', () => {
  const rows = alarmRows()
  assert.equal(rows.length, ALARMS.length)
  for (const row of rows) {
    assert.equal(row.model, DEVICES.find((device) => device.id === row.deviceId).model)
  }
  const ordered = [...rows].sort((left, right) => left.ts - right.ts)
  assert.deepEqual(rows.map((row) => row.ts), ordered.map((row) => row.ts))
  const overvoltage = rows.find((row) => row.propertyCode === 'VOLTAGE_HIGH' && row.deviceId === 'METER-03')
  assert.equal(overvoltage.model, 'SMART_METER_3P')
  assert.equal(overvoltage.ts, Date.UTC(2026, 11, 20, 6, 0, 0))
})

test('InfluxDB line protocol uses second timestamps and exact column names', () => {
  const lines = readingLines()
  assert.equal(
    lines[0],
    `meter_readings,device_id=METER-01,location=A栋配电房,thing_model_code=SMART_METER_1P `
    + `voltage=${buildReadings()[0].voltage},current=${buildReadings()[0].current},power=${buildReadings()[0].power},temperature=${buildReadings()[0].temperature} ${START_MS / 1000}`,
  )
  const alarms = alarmLines()
  assert.ok(alarms.some((line) => line.startsWith('meter_alarms,device_id=METER-03,thing_model_code=SMART_METER_3P,property_code=VOLTAGE_HIGH,level=严重,status=活跃 message="A相电压超过 418V 上限" ')))
  for (const line of alarms) {
    assert.match(line, / \d{10}$/)
  }
})

test('TDengine statements cover every row and create each child table once', () => {
  const setup = tdSetupStatements()
  assert.equal(setup.length, 4)
  assert.ok(setup[2].includes('CREATE STABLE IF NOT EXISTS demo.meters'))
  assert.ok(setup[3].includes('CREATE STABLE IF NOT EXISTS demo.meter_alarms'))
  assert.equal(tdChildName('METER-01'), 'meter_01')

  const statements = tdInsertStatements()
  const perDeviceChunks = Math.ceil(READING_ROWS_PER_DEVICE / 200)
  assert.equal(statements.length, DEVICES.length * perDeviceChunks + DEVICES.length)
  const readingStatements = statements.slice(0, DEVICES.length * perDeviceChunks)
  for (let index = 0; index < readingStatements.length; index += 1) {
    const statement = readingStatements[index]
    const isFirstChunk = index % perDeviceChunks === 0
    assert.equal(statement.includes('USING demo.meters'), isFirstChunk, statement.slice(0, 80))
  }
  assert.match(
    readingStatements[0],
    /^INSERT INTO demo\.meter_01 USING demo\.meters \(device_id, location\) TAGS \('METER-01', 'A栋配电房'\) \(ts, voltage, current, power, temperature, thing_model_code\) VALUES \(\d{13},/,
  )
  assert.match(readingStatements[1], /^INSERT INTO demo\.meter_01 \(ts, voltage, current, power, temperature, thing_model_code\) VALUES \(\d{13},/)
  const tuples = statements.reduce((count, statement) => count + (statement.match(/\(\d{13},/g) || []).length, 0)
  assert.equal(tuples, DEVICES.length * READING_ROWS_PER_DEVICE + ALARMS.length)
})

test('the demo thing-model endpoint paginates by cursor and requires the API key', async () => {
  const server = await startThingModelServer({ port: 0, apiKey: 'test-key' })
  const base = `http://127.0.0.1:${server.address().port}`
  try {
    const unauthorized = await fetch(`${base}/openApi/thingModel/sync?size=1`)
    assert.equal(unauthorized.status, 401)
    assert.equal((await unauthorized.json()).code, '38004')

    const first = await (await fetch(`${base}/openApi/thingModel/sync?size=1`, { headers: { 'X-Api-Key': 'test-key' } })).json()
    assert.equal(first.isSuccess, true)
    assert.equal(first.data.records.length, 1)
    assert.equal(first.data.records[0].thingModelCode, 'SMART_METER_1P')
    assert.equal(first.data.hasMore, true)
    assert.equal(first.data.nextAfter, '1')

    const second = await (await fetch(`${base}/openApi/thingModel/sync?size=1&after=${first.data.nextAfter}`, { headers: { 'X-Api-Key': 'test-key' } })).json()
    assert.equal(second.data.records.length, 1)
    assert.equal(second.data.records[0].thingModelCode, 'SMART_METER_3P')
    assert.equal(second.data.hasMore, false)

    const badCursor = await fetch(`${base}/openApi/thingModel/sync?size=1&after=99`, { headers: { 'X-Api-Key': 'test-key' } })
    assert.equal(badCursor.status, 400)
    assert.equal((await badCursor.json()).code, '10001')
  } finally {
    await new Promise((resolve) => server.close(resolve))
  }
})
