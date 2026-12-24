// Local verification fixtures. Run manually while exercising the installed plugin.
import http from 'node:http'

const tdPort = Number(process.env.MOCK_TD_PORT || 16041)
const influxPort = Number(process.env.MOCK_INFLUX_PORT || 18181)
const tdUser = 'root'
const tdPass = 'td-secret'
const influxToken = 'influx-token'

function readBody(req) {
  return new Promise((resolve) => {
    const chunks = []
    req.on('data', (chunk) => chunks.push(chunk))
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')))
  })
}

function sendJson(res, payload, status = 200) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' })
  res.end(JSON.stringify(payload))
}

const baseTime = Date.parse('2026-01-01T00:00:00.000Z')
const tdRows = Array.from({ length: 24 }, (_, hour) => [
  new Date(baseTime + hour * 3600_000).toISOString(),
  Number((220 + Math.sin(hour / 3) * 5 + hour * 0.12).toFixed(2)),
  Number((12 + Math.cos(hour / 4) * 2.5).toFixed(2)),
])

const tdServer = http.createServer(async (req, res) => {
  if (!req.url.startsWith('/rest/sql/demo')) {
    sendJson(res, { code: 0x0216, desc: 'unknown database path' })
    return
  }
  if (req.headers.authorization !== `Basic ${Buffer.from(`${tdUser}:${tdPass}`).toString('base64')}`) {
    sendJson(res, { code: 0x0357, desc: 'Authentication failure' }, 401)
    return
  }
  const sql = await readBody(req)
  if (sql.startsWith('DESCRIBE')) {
    sendJson(res, {
      code: 0, rows: 4,
      column_meta: [['field', 'VARCHAR', 64], ['type', 'VARCHAR', 32], ['length', 'INT', 4], ['note', 'VARCHAR', 32]],
      data: [['ts', 'TIMESTAMP', 8, ''], ['voltage', 'FLOAT', 4, ''], ['current', 'FLOAT', 4, ''], ['location', 'VARCHAR', 24, 'TAG']],
    })
    return
  }
  if (sql.includes('SELECT 1 AS ok')) {
    sendJson(res, { code: 0, rows: 1, column_meta: [['ok', 'INT', 4]], data: [[1]] })
    return
  }
  if (sql.trim() === 'SHOW STABLES') {
    sendJson(res, {
      code: 0, rows: 2,
      column_meta: [['name', 'VARCHAR', 64]],
      data: [['meters'], ['meter_alarms']],
    })
    return
  }
  if (sql.includes('FROM meters')) {
    sendJson(res, {
      code: 0, rows: tdRows.length,
      column_meta: [['ts', 'TIMESTAMP', 8], ['voltage', 'FLOAT', 4], ['current', 'FLOAT', 4]],
      data: tdRows,
    })
    return
  }
  sendJson(res, { code: 0, rows: 0, column_meta: [], data: [] })
})
tdServer.listen(tdPort, '127.0.0.1', () => console.log(`mock TDengine http://127.0.0.1:${tdPort}`))

const influxRows = Array.from({ length: 24 }, (_, hour) => ({
  time: new Date(baseTime + hour * 3600_000).toISOString(),
  value: Number((3 + Math.sin(hour / 3) * 0.8 + hour * 0.03).toFixed(2)),
  usage: Number((38 + Math.cos(hour / 5) * 9).toFixed(2)),
}))

const influxServer = http.createServer(async (req, res) => {
  if (req.url !== '/api/v3/query_sql') {
    res.writeHead(404)
    res.end('not found')
    return
  }
  if (req.headers.authorization !== `Bearer ${influxToken}`) {
    sendJson(res, { error: 'unauthorized' }, 401)
    return
  }
  let payload
  try { payload = JSON.parse(await readBody(req)) } catch { payload = null }
  if (!payload || payload.db !== 'metrics') {
    sendJson(res, { error: 'unknown database' }, 400)
    return
  }
  const sql = String(payload.q || '')
  if (sql.includes('SELECT 1 AS ok')) {
    sendJson(res, [{ ok: 1 }])
  } else if (sql.includes('information_schema.tables')) {
    sendJson(res, [{ table_name: 'cpu' }, { table_name: 'memory' }, { table_name: 'sensor' }])
  } else if (sql.includes('information_schema.columns')) {
    let columns
    if (sql.includes("'cpu'")) columns = [['time', 'Timestamp(Nanosecond, None)'], ['value', 'Float64'], ['usage', 'Float64']]
    else if (sql.includes("'memory'")) columns = [['time', 'Timestamp(Nanosecond, None)'], ['used', 'UInt64']]
    else columns = [['time', 'Timestamp(Nanosecond, None)'], ['temperature', 'Float64']]
    sendJson(res, columns.map(([column_name, data_type]) => ({ column_name, data_type })))
  } else if (sql.includes('FROM cpu')) {
    sendJson(res, influxRows)
  } else if (sql.includes('FROM memory')) {
    sendJson(res, influxRows.map((row) => ({ time: row.time, used: Math.round(row.usage * 1e8) })))
  } else {
    sendJson(res, influxRows.map((row) => ({ time: row.time, temperature: row.value })))
  }
})
influxServer.listen(influxPort, '127.0.0.1', () => console.log(`mock InfluxDB http://127.0.0.1:${influxPort}`))

process.on('SIGTERM', () => {
  tdServer.close()
  influxServer.close()
})
