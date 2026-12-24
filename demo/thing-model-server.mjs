#!/usr/bin/env node
/**
 * Mock thing-model OpenAPI endpoint for the demo.
 *
 * Serves demo/fixtures/thing-model.json on GET /openApi/thingModel/sync with
 * the same cursor-pagination envelope as the example in docs/guide.md
 * (`size` / `after` query parameters, `data.records` / `data.nextAfter` /
 * `data.hasMore`, `X-Api-Key` header), so the plugin's thing-model source can
 * be configured without a real IoT platform.
 *
 * Usage: node demo/thing-model-server.mjs [--port 19085] [--api-key demo-key]
 */
import http from 'node:http'
import { readFile } from 'node:fs/promises'
import { fileURLToPath, pathToFileURL } from 'node:url'

const FIXTURE_URL = new URL('./fixtures/thing-model.json', import.meta.url)

function parseArgs(argv) {
  const options = { port: 19085, apiKey: 'demo-key' }
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index]
    const next = () => {
      index += 1
      if (index >= argv.length) throw new Error(`参数 ${arg} 需要一个值`)
      return argv[index]
    }
    if (arg === '--port') options.port = Number(next())
    else if (arg === '--api-key') options.apiKey = next()
    else if (arg === '--help' || arg === '-h') options.help = true
    else throw new Error(`未知参数：${arg}`)
  }
  if (!Number.isInteger(options.port) || options.port < 1 || options.port > 65535) {
    throw new Error(`端口无效：${options.port}`)
  }
  return options
}

function sendJson(res, status, payload) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' })
  res.end(JSON.stringify(payload))
}

export async function startThingModelServer({ port = 19085, apiKey = 'demo-key' } = {}) {
  const { models } = JSON.parse(await readFile(FIXTURE_URL, 'utf8'))
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://localhost')
    if (url.pathname !== '/openApi/thingModel/sync') {
      sendJson(res, 404, { code: '404', msg: 'not found', isSuccess: false, data: null })
      return
    }
    if (req.method !== 'GET') {
      sendJson(res, 405, { code: '405', msg: 'method not allowed', isSuccess: false, data: null })
      return
    }
    if (req.headers['x-api-key'] !== apiKey) {
      sendJson(res, 401, { code: '38004', msg: '开放接口密钥无效', isSuccess: false, data: null })
      return
    }
    const size = Number(url.searchParams.get('size') ?? 2)
    if (!Number.isInteger(size) || size < 1 || size > 100) {
      sendJson(res, 400, { code: '10001', msg: 'size 需要是 1-100 的整数', isSuccess: false, data: null })
      return
    }
    const after = url.searchParams.get('after') ?? ''
    const offset = after === '' ? 0 : Number(after)
    if (!Number.isInteger(offset) || offset < 0 || offset > models.length) {
      sendJson(res, 400, { code: '10001', msg: '游标不合法', isSuccess: false, data: null })
      return
    }
    const records = models.slice(offset, offset + size)
    const nextOffset = offset + records.length
    const hasMore = nextOffset < models.length
    sendJson(res, 200, {
      code: '0',
      msg: 'success',
      isSuccess: true,
      data: {
        size: records.length,
        hasMore,
        nextAfter: hasMore ? String(nextOffset) : '',
        records,
      },
    })
  })
  await new Promise((resolve, reject) => {
    server.once('error', reject)
    server.listen(port, '127.0.0.1', resolve)
  })
  return server
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href
if (isMain) {
  const options = parseArgs(process.argv.slice(2))
  if (options.help) {
    console.log('用法：node demo/thing-model-server.mjs [--port 19085] [--api-key demo-key]')
  } else {
    startThingModelServer(options).then(
      () => {
        console.log(`物模型演示接口已启动：http://127.0.0.1:${options.port}/openApi/thingModel/sync`)
        console.log(`请求头 X-Api-Key: ${options.apiKey}；配置方法见 demo/README.md`)
      },
      (error) => {
        console.error(`物模型演示接口启动失败：${error.message}`)
        process.exitCode = 1
      },
    )
  }
}
