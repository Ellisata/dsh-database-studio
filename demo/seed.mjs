#!/usr/bin/env node
/**
 * Deterministic smart-meter demo data for dsh-database-studio.
 *
 * Generates one fixed 7-day dataset (4 meters, 5-minute step, 8064 readings
 * plus 9 alarms, 2026-12-17 00:00Z .. 2026-12-23 23:55Z) and writes the same
 * rows to InfluxDB 3 (`POST /api/v3/write_lp`) and/or TDengine 3.x
 * (`POST /rest/sql`). It then verifies the row counts through the same query
 * APIs the plugin uses and prints the values to paste into the plugin's
 * connection form.
 *
 * Re-running is safe: InfluxDB 3 overwrites points with the same series and
 * timestamp; TDengine drops and recreates the throwaway `demo` database.
 *
 * Usage:
 *   node demo/seed.mjs [--engine all|influx|tdengine]
 *                      [--influx-url http://127.0.0.1:8181]
 *                      [--td-url http://127.0.0.1:6041]
 *                      [--td-user root] [--td-password taosdata]
 *                      [--no-verify]
 */
import { pathToFileURL } from 'node:url'

export const DB_NAME = 'demo'
export const INFLUX_READINGS_TABLE = 'meter_readings'
export const INFLUX_ALARMS_TABLE = 'meter_alarms'
export const TD_READINGS_TABLE = 'meters'
export const TD_ALARMS_TABLE = 'meter_alarms'

/** 2026-12-17 00:00:00 UTC = 08:00 UTC+8. Values below narrate hours in UTC+8. */
export const START_MS = Date.UTC(2026, 11, 17, 0, 0, 0)
export const DAYS = 7
export const STEP_MINUTES = 5
export const READING_ROWS_PER_DEVICE = (DAYS * 24 * 60) / STEP_MINUTES

export const DEVICES = Object.freeze([
  { id: 'METER-01', location: 'A栋配电房', model: 'SMART_METER_1P', phases: 1, baseVoltage: 220, loadScale: 1 },
  { id: 'METER-02', location: 'B栋配电房', model: 'SMART_METER_1P', phases: 1, baseVoltage: 220, loadScale: 0.9 },
  { id: 'METER-03', location: 'C栋配电房', model: 'SMART_METER_3P', phases: 3, baseVoltage: 380, loadScale: 2.2 },
  { id: 'METER-04', location: 'D栋储能并网', model: 'SMART_METER_3P', phases: 3, baseVoltage: 380, loadScale: 1.8 },
])

/**
 * Two short anomalies whose windows line up with the alarm rows below:
 * METER-03 over-voltage 14:00-15:30 UTC+8 on 12-20, METER-02 over-heating
 * 10:00-11:00 UTC+8 on 12-22.
 */
export const FAULTS = Object.freeze([
  { deviceId: 'METER-03', from: Date.UTC(2026, 11, 20, 6, 0, 0), to: Date.UTC(2026, 11, 20, 7, 30, 0), voltageScale: 1.105 },
  { deviceId: 'METER-02', from: Date.UTC(2026, 11, 22, 2, 0, 0), to: Date.UTC(2026, 11, 22, 3, 0, 0), temperatureBoost: 8.5 },
])

function deviceOf(deviceId) {
  const device = DEVICES.find((item) => item.id === deviceId)
  if (!device) throw new Error(`未知设备：${deviceId}`)
  return device
}

/** Alarm rows; property codes resolve to Chinese names once the demo thing model is synced. */
export const ALARMS = Object.freeze([
  { at: '2026-12-18T09:20:00Z', deviceId: 'METER-02', propertyCode: 'CURRENT_HIGH', level: '提示', status: '已恢复', message: 'B相电流短时超过 10A' },
  { at: '2026-12-19T18:30:00Z', deviceId: 'METER-04', propertyCode: 'COMM_OFFLINE', level: '严重', status: '已恢复', message: '采集器离线 12 分钟' },
  { at: '2026-12-20T06:00:00Z', deviceId: 'METER-03', propertyCode: 'VOLTAGE_HIGH', level: '严重', status: '活跃', message: 'A相电压超过 418V 上限' },
  { at: '2026-12-20T07:35:00Z', deviceId: 'METER-03', propertyCode: 'VOLTAGE_HIGH', level: '提示', status: '已恢复', message: 'A相电压回落到 380V 额定范围' },
  { at: '2026-12-21T10:15:00Z', deviceId: 'METER-01', propertyCode: 'CURRENT_HIGH', level: '预警', status: '已恢复', message: 'A相电流超过 12A 预警线' },
  { at: '2026-12-22T02:10:00Z', deviceId: 'METER-02', propertyCode: 'TEMPERATURE_HIGH', level: '预警', status: '活跃', message: '箱体温度超过 40℃ 预警线' },
  { at: '2026-12-22T03:05:00Z', deviceId: 'METER-02', propertyCode: 'TEMPERATURE_HIGH', level: '提示', status: '已恢复', message: '箱体温度回落到 38℃ 以下' },
  { at: '2026-12-22T11:05:00Z', deviceId: 'METER-03', propertyCode: 'CURRENT_HIGH', level: '预警', status: '已恢复', message: 'C相电流超过 10A 预警线' },
  { at: '2026-12-23T04:40:00Z', deviceId: 'METER-01', propertyCode: 'TEMPERATURE_HIGH', level: '提示', status: '活跃', message: '端子温度接近预警线' },
])

function round(value, digits) {
  const factor = 10 ** digits
  return Math.round(value * factor) / factor
}

/** FNV-1a based noise in [-spread, spread]; keyed by content so order never matters. */
function noise(key, spread) {
  let hash = 2166136261
  for (let index = 0; index < key.length; index += 1) {
    hash ^= key.charCodeAt(index)
    hash = Math.imul(hash, 16777619)
  }
  const unit = ((hash >>> 0) % 100000) / 100000
  return (unit - 0.5) * 2 * spread
}

function bell(value, center, width) {
  return Math.exp(-0.5 * ((value - center) / width) ** 2)
}

function utc8Hour(ms) {
  const date = new Date(ms)
  return (date.getUTCHours() + date.getUTCMinutes() / 60 + 8) % 24
}

/** Daily load curve in UTC+8: low night base, morning ramp, midday dip, evening peak. */
function loadCurve(hour) {
  const base = 0.18
  return base + 0.55 * bell(hour, 9.5, 2.2) + 0.82 * bell(hour, 19.5, 2.4)
}

function readingsForDevice(device) {
  const rows = []
  const stepMs = STEP_MINUTES * 60_000
  for (let index = 0; index < READING_ROWS_PER_DEVICE; index += 1) {
    const ts = START_MS + index * stepMs
    const hour = utc8Hour(ts)
    const key = `${device.id}|${ts}`
    const power = device.loadScale * (0.35 + 2.9 * loadCurve(hour)) * (1 + noise(`${key}|power`, 0.07))
    let voltage = device.baseVoltage * (1 + 0.012 * Math.sin((2 * Math.PI * (hour - 10)) / 24) + noise(`${key}|voltage`, 0.008))
    let temperature = 19 + 5.5 * Math.sin((2 * Math.PI * (hour - 9)) / 24) + 5 * (power / device.loadScale) + noise(`${key}|temperature`, 0.4)
    const fault = FAULTS.find((item) => item.deviceId === device.id && ts >= item.from && ts <= item.to)
    if (fault?.voltageScale) voltage = device.baseVoltage * fault.voltageScale * (1 + noise(`${key}|fault-voltage`, 0.004))
    if (fault?.temperatureBoost) temperature += fault.temperatureBoost
    const current = device.phases === 1
      ? (power * 1000) / voltage
      : (power * 1000) / (Math.sqrt(3) * voltage)
    rows.push({
      ts,
      voltage: round(voltage, 1),
      current: round(current, 2),
      power: round(power, 2),
      temperature: round(temperature, 1),
    })
  }
  return rows
}

/** Expand the fixed dataset: one row per device per 5 minutes. */
export function buildReadings() {
  const rows = []
  for (const device of DEVICES) {
    for (const row of readingsForDevice(device)) {
      rows.push({ ...row, deviceId: device.id, location: device.location, model: device.model })
    }
  }
  return rows
}

/** Alarm rows with the device's model code joined in, sorted by time. */
export function alarmRows() {
  return ALARMS
    .map((alarm) => {
      const device = deviceOf(alarm.deviceId)
      return { ts: Date.parse(alarm.at), deviceId: device.id, model: device.model, ...alarm }
    })
    .sort((left, right) => left.ts - right.ts)
}

function escapeTagValue(value) {
  return String(value).replace(/\\/g, '\\\\').replace(/,/g, '\\,').replace(/=/g, '\\=').replace(/ /g, '\\ ')
}

function lineProtocolString(value) {
  return `"${String(value).replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`
}

/** InfluxDB 3 line protocol lines, timestamp in seconds. */
export function readingLines() {
  return buildReadings().map((row) => (
    `${INFLUX_READINGS_TABLE},device_id=${escapeTagValue(row.deviceId)},location=${escapeTagValue(row.location)},thing_model_code=${escapeTagValue(row.model)} `
    + `voltage=${row.voltage},current=${row.current},power=${row.power},temperature=${row.temperature} ${Math.floor(row.ts / 1000)}`
  ))
}

export function alarmLines() {
  return alarmRows().map((row) => (
    `${INFLUX_ALARMS_TABLE},device_id=${escapeTagValue(row.deviceId)},thing_model_code=${escapeTagValue(row.model)},property_code=${escapeTagValue(row.propertyCode)},level=${escapeTagValue(row.level)},status=${escapeTagValue(row.status)} `
    + `message=${lineProtocolString(row.message)} ${Math.floor(row.ts / 1000)}`
  ))
}

function sqlString(value) {
  return `'${String(value).replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`
}

/** `METER-01` -> `meter_01`; used for TDengine child table names. */
export function tdChildName(deviceId) {
  return String(deviceId).toLowerCase().replace(/[^a-z0-9]+/g, '_')
}

/** TDengine DDL: recreate the throwaway demo database and its two super tables. */
export function tdSetupStatements() {
  return [
    `DROP DATABASE IF EXISTS ${DB_NAME}`,
    `CREATE DATABASE IF NOT EXISTS ${DB_NAME}`,
    `CREATE STABLE IF NOT EXISTS ${DB_NAME}.${TD_READINGS_TABLE} (ts TIMESTAMP, voltage FLOAT, current FLOAT, power FLOAT, temperature FLOAT, thing_model_code VARCHAR(32)) TAGS (device_id VARCHAR(16), location VARCHAR(32))`,
    `CREATE STABLE IF NOT EXISTS ${DB_NAME}.${TD_ALARMS_TABLE} (ts TIMESTAMP, property_code VARCHAR(32), thing_model_code VARCHAR(32), level VARCHAR(8), status VARCHAR(8), message VARCHAR(128)) TAGS (device_id VARCHAR(16))`,
  ]
}

function chunk(items, size) {
  const batches = []
  for (let index = 0; index < items.length; index += size) batches.push(items.slice(index, index + size))
  return batches
}

/** TDengine INSERT statements with millisecond timestamps; first batch per device creates its child table. */
export function tdInsertStatements(batchSize = 200) {
  const statements = []
  const readings = buildReadings()
  for (const device of DEVICES) {
    const rows = readings.filter((row) => row.deviceId === device.id)
    const child = `${DB_NAME}.${tdChildName(device.id)}`
    chunk(rows, batchSize).forEach((batch, index) => {
      const values = batch
        .map((row) => `(${row.ts},${row.voltage},${row.current},${row.power},${row.temperature},${sqlString(row.model)})`)
        .join(' ')
      const head = index === 0
        ? `INSERT INTO ${child} USING ${DB_NAME}.${TD_READINGS_TABLE} (device_id, location) TAGS (${sqlString(device.id)}, ${sqlString(device.location)}) (ts, voltage, current, power, temperature, thing_model_code)`
        : `INSERT INTO ${child} (ts, voltage, current, power, temperature, thing_model_code)`
      statements.push(`${head} VALUES ${values}`)
    })
  }
  for (const device of DEVICES) {
    const rows = alarmRows().filter((row) => row.deviceId === device.id)
    if (rows.length === 0) continue
    const child = `${DB_NAME}.alarm_${tdChildName(device.id)}`
    const values = rows
      .map((row) => `(${row.ts}, ${sqlString(row.propertyCode)}, ${sqlString(row.model)}, ${sqlString(row.level)}, ${sqlString(row.status)}, ${sqlString(row.message)})`)
      .join(' ')
    statements.push(
      `INSERT INTO ${child} USING ${DB_NAME}.${TD_ALARMS_TABLE} (device_id) TAGS (${sqlString(device.id)}) `
      + `(ts, property_code, thing_model_code, level, status, message) VALUES ${values}`
    )
  }
  return statements
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function stripTrailingSlash(url) {
  return String(url).replace(/\/+$/, '')
}

async function waitForInflux(baseUrl, timeoutMs) {
  const deadline = Date.now() + timeoutMs
  let lastError
  while (Date.now() < deadline) {
    try {
      const response = await fetch(`${baseUrl}/health`, { signal: AbortSignal.timeout(3000) })
      if (response.ok) return
      lastError = new Error(`HTTP ${response.status}`)
    } catch (error) {
      lastError = error
    }
    await sleep(500)
  }
  throw new Error(`InfluxDB 3 未就绪（${baseUrl}）：${lastError?.cause?.code || lastError?.message || 'timeout'}`)
}

async function writeInfluxLines(baseUrl, lines, batchSize = 1000) {
  const url = `${baseUrl}/api/v3/write_lp?db=${encodeURIComponent(DB_NAME)}&precision=second`
  for (const batch of chunk(lines, batchSize)) {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      body: `${batch.join('\n')}\n`,
    })
    if (!response.ok) {
      const text = await response.text()
      throw new Error(`InfluxDB 3 写入失败（HTTP ${response.status}）：${text.slice(0, 500)}`)
    }
  }
}

async function queryInflux(baseUrl, sql) {
  const response = await fetch(`${baseUrl}/api/v3/query_sql`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ db: DB_NAME, q: sql, format: 'json' }),
  })
  const text = await response.text()
  if (!response.ok) throw new Error(`InfluxDB 3 查询失败（HTTP ${response.status}）：${text.slice(0, 500)}`)
  return JSON.parse(text)
}

async function seedInflux(baseUrl, verify, timeoutMs) {
  await waitForInflux(baseUrl, timeoutMs)
  await writeInfluxLines(baseUrl, readingLines())
  await writeInfluxLines(baseUrl, alarmLines())
  if (!verify) return
  const [readingCount] = await queryInflux(baseUrl, `SELECT COUNT(*) AS n FROM ${INFLUX_READINGS_TABLE}`)
  const [alarmCount] = await queryInflux(baseUrl, `SELECT COUNT(*) AS n FROM ${INFLUX_ALARMS_TABLE}`)
  const expectedReadings = DEVICES.length * READING_ROWS_PER_DEVICE
  if (Number(readingCount?.n) !== expectedReadings) {
    throw new Error(`InfluxDB 3 读数行数不符：期望 ${expectedReadings}，实际 ${readingCount?.n}`)
  }
  if (Number(alarmCount?.n) !== ALARMS.length) {
    throw new Error(`InfluxDB 3 告警行数不符：期望 ${ALARMS.length}，实际 ${alarmCount?.n}`)
  }
}

function tdAuthHeader(user, password) {
  return `Basic ${Buffer.from(`${user}:${password}`, 'utf8').toString('base64')}`
}

async function tdRequest(baseUrl, sql, authorization) {
  const response = await fetch(`${baseUrl}/rest/sql`, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain; charset=utf-8', Accept: 'application/json', Authorization: authorization },
    body: sql,
  })
  const text = await response.text()
  let payload
  try {
    payload = JSON.parse(text)
  } catch {
    throw new Error(`TDengine 返回了无法解析的内容（HTTP ${response.status}）：${text.slice(0, 200)}`)
  }
  if (!response.ok || Number(payload?.code) !== 0) {
    throw new Error(`TDengine 执行失败（${payload?.desc || `HTTP ${response.status}`}）：${sql.slice(0, 120)}`)
  }
  return payload
}

async function waitForTd(baseUrl, authorization, timeoutMs) {
  const deadline = Date.now() + timeoutMs
  let lastError
  while (Date.now() < deadline) {
    try {
      await tdRequest(baseUrl, 'SHOW DATABASES', authorization)
      return
    } catch (error) {
      lastError = error
    }
    await sleep(1000)
  }
  throw new Error(`TDengine 未就绪（${baseUrl}）：${lastError?.message || 'timeout'}`)
}

async function seedTd(baseUrl, user, password, verify, timeoutMs) {
  const authorization = tdAuthHeader(user, password)
  await waitForTd(baseUrl, authorization, timeoutMs)
  for (const statement of tdSetupStatements()) await tdRequest(baseUrl, statement, authorization)
  await sleep(500)
  for (const statement of tdInsertStatements()) await tdRequest(baseUrl, statement, authorization)
  if (!verify) return
  const readings = await tdRequest(baseUrl, `SELECT COUNT(*) AS n FROM ${DB_NAME}.${TD_READINGS_TABLE}`, authorization)
  const alarms = await tdRequest(baseUrl, `SELECT COUNT(*) AS n FROM ${DB_NAME}.${TD_ALARMS_TABLE}`, authorization)
  const expectedReadings = DEVICES.length * READING_ROWS_PER_DEVICE
  if (Number(readings?.data?.[0]?.[0]) !== expectedReadings) {
    throw new Error(`TDengine 读数行数不符：期望 ${expectedReadings}，实际 ${readings?.data?.[0]?.[0]}`)
  }
  if (Number(alarms?.data?.[0]?.[0]) !== ALARMS.length) {
    throw new Error(`TDengine 告警行数不符：期望 ${ALARMS.length}，实际 ${alarms?.data?.[0]?.[0]}`)
  }
}

const HELP = `用法：node demo/seed.mjs [选项]

把固定演示数据集（4 台电表 × 7 天 × 每 5 分钟 = ${DEVICES.length * READING_ROWS_PER_DEVICE} 行读数 + ${ALARMS.length} 行告警）
写入本地 InfluxDB 3 和/或 TDengine 3.x，校验行数后打印要填进插件的连接参数。

选项：
  --engine all|influx|tdengine   写入哪个引擎（默认 all：写入所有可连接的引擎）
  --influx-url <地址>            InfluxDB 3 地址（默认 http://127.0.0.1:8181）
  --td-url <地址>                TDengine 地址（默认 http://127.0.0.1:6041）
  --td-user <用户名>             TDengine 用户名（默认 root）
  --td-password <密码>           TDengine 密码（默认 taosdata）
  --no-verify                    跳过写入后的行数校验
  -h, --help                     显示本帮助

注意：TDengine 模式会先 DROP 并重建名为 ${DB_NAME} 的数据库；InfluxDB 模式会覆盖相同时间戳的点。`

function parseArgs(argv) {
  const options = {
    engine: 'all',
    influxUrl: 'http://127.0.0.1:8181',
    tdUrl: 'http://127.0.0.1:6041',
    tdUser: 'root',
    tdPassword: 'taosdata',
    verify: true,
    help: false,
  }
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index]
    const next = () => {
      index += 1
      if (index >= argv.length) throw new Error(`参数 ${arg} 需要一个值`)
      return argv[index]
    }
    if (arg === '--engine') options.engine = next()
    else if (arg === '--influx-url') options.influxUrl = next()
    else if (arg === '--td-url') options.tdUrl = next()
    else if (arg === '--td-user') options.tdUser = next()
    else if (arg === '--td-password') options.tdPassword = next()
    else if (arg === '--no-verify') options.verify = false
    else if (arg === '--help' || arg === '-h') options.help = true
    else throw new Error(`未知参数：${arg}`)
  }
  if (!['all', 'influx', 'tdengine'].includes(options.engine)) {
    throw new Error(`--engine 只支持 all、influx、tdengine，收到：${options.engine}`)
  }
  options.influxUrl = stripTrailingSlash(options.influxUrl)
  options.tdUrl = stripTrailingSlash(options.tdUrl)
  return options
}

function printConnectionCard(options, seeded) {
  console.log('\n演示数据已就绪，在 DSH「数据库工作台 → 连接 → 添加连接」填写：')
  if (seeded.includes('influx')) {
    console.log(`\n  InfluxDB 3（连接类型选 InfluxDB 3）
    连接地址  ${options.influxUrl}
    数据库    ${DB_NAME}
    Token     留空（演示容器未启用鉴权）`)
  }
  if (seeded.includes('tdengine')) {
    console.log(`\n  TDengine 3.x（连接类型选 TDengine 3.x）
    连接地址  ${options.tdUrl}
    数据库    ${DB_NAME}
    超级表    ${TD_READINGS_TABLE}
    用户名    ${options.tdUser}
    密码      ${options.tdPassword}`)
  }
  console.log(`\n下一步：
  1. 在「连接」页照上面的参数添加连接，点「测试连接」。
  2. 在「报表」页点「AI 推荐报表」，或直接对 AI 说：
     「用数据库工作台看一下配置好的电表连接，按小时统计 12 月 20 日到 23 日的平均电压并画趋势」
  3. 想看物模型中文名：另开终端运行 node demo/thing-model-server.mjs，按 demo/README.md 配置物模型源并同步到字典。`)
}

export async function main(argv = process.argv.slice(2)) {
  const options = parseArgs(argv)
  if (options.help) {
    console.log(HELP)
    return
  }
  console.log(`生成固定演示数据：${DEVICES.length} 台电表 · ${DAYS} 天 · 每 ${STEP_MINUTES} 分钟 · ${READING_ROWS_PER_DEVICE} 行/台 + ${ALARMS.length} 行告警`)
  const probeTimeoutMs = options.engine === 'all' ? 15000 : 60000
  const seeded = []
  if (options.engine !== 'tdengine') {
    try {
      await seedInflux(options.influxUrl, options.verify, probeTimeoutMs)
      seeded.push('influx')
      console.log(`✓ InfluxDB 3 ${options.influxUrl}：写入 ${INFLUX_READINGS_TABLE} ${DEVICES.length * READING_ROWS_PER_DEVICE} 行、${INFLUX_ALARMS_TABLE} ${ALARMS.length} 行${options.verify ? '，校验通过' : ''}`)
    } catch (error) {
      if (options.engine === 'influx') throw error
      console.warn(`! 跳过 InfluxDB 3（${options.influxUrl}）：${error.message}`)
    }
  }
  if (options.engine !== 'influx') {
    try {
      await seedTd(options.tdUrl, options.tdUser, options.tdPassword, options.verify, probeTimeoutMs)
      seeded.push('tdengine')
      console.log(`✓ TDengine ${options.tdUrl}：重建 ${DB_NAME} 库，写入 ${TD_READINGS_TABLE} ${DEVICES.length * READING_ROWS_PER_DEVICE} 行、${TD_ALARMS_TABLE} ${ALARMS.length} 行${options.verify ? '，校验通过' : ''}`)
    } catch (error) {
      if (options.engine === 'tdengine') throw error
      console.warn(`! 跳过 TDengine（${options.tdUrl}）：${error.message}`)
    }
  }
  if (seeded.length === 0) {
    throw new Error('没有可连接的演示数据库。请先运行 docker compose -f demo/docker-compose.yml up -d（TDengine 加 --profile tdengine），再重试。')
  }
  printConnectionCard(options, seeded)
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href
if (isMain) {
  main().catch((error) => {
    console.error(`\n演示数据写入失败：${error.message}`)
    process.exitCode = 1
  })
}
