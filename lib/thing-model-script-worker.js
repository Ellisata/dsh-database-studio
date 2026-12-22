import { parentPort, workerData } from 'node:worker_threads'
import jsonata from 'jsonata'

try {
  const expression = jsonata(workerData.script)
  const result = await expression.evaluate(workerData.input)
  parentPort.postMessage({ ok: true, result })
} catch (error) {
  parentPort.postMessage({
    ok: false,
    error: {
      message: error && error.message ? String(error.message) : String(error),
      code: error && error.code ? String(error.code) : '',
      position: error && Number.isInteger(error.position) ? error.position : undefined,
    },
  })
}
