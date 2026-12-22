import { executeQuery } from './adapters.js'
import { StudioError } from './store.js'

function cancelledError() {
  return new StudioError('query-cancelled', '查询已取消。', 400)
}

class InflightQuery {
  constructor(coordinator, key, request) {
    this.coordinator = coordinator
    this.key = key
    this.request = request
    this.controller = new AbortController()
    this.subscribers = new Set()
    this.settled = false
    this.acquired = false
    this.task = null
  }

  start() {
    this.task = this.execute()
  }

  async execute() {
    try {
      await this.coordinator.acquire(this)
      this.acquired = true
      if (this.settled || this.subscribers.size === 0) return
      const value = await this.coordinator.execute(
        this.request.connection,
        this.request.secret,
        this.request.sql,
        {
          maxRows: this.request.maxRows,
          timeoutMs: this.request.timeoutMs,
          signal: this.controller.signal,
        },
      )
      this.settle('resolve', value)
    } catch (error) {
      if (this.settled) return
      const reason = this.subscribers.size === 0 || this.controller.signal.aborted
        ? cancelledError()
        : error
      this.settle('reject', reason)
    } finally {
      if (this.acquired) this.coordinator.release()
      if (!this.settled) this.settle('reject', cancelledError())
    }
  }

  subscribe(signal) {
    return new Promise((resolve, reject) => {
      if (this.settled) {
        reject(new StudioError('query-cancelled', '查询已结束。', 400))
        return
      }
      if (signal?.aborted) {
        reject(cancelledError())
        return
      }
      const subscriber = { resolve, reject, signal, onAbort: null }
      if (signal) {
        subscriber.onAbort = () => this.unsubscribe(subscriber)
        signal.addEventListener('abort', subscriber.onAbort, { once: true })
      }
      this.subscribers.add(subscriber)
    })
  }

  unsubscribe(subscriber) {
    if (!this.subscribers.delete(subscriber)) return
    this.cleanupSubscriber(subscriber)
    subscriber.reject(cancelledError())
    if (this.subscribers.size === 0 && !this.settled) {
      // Detach before aborting so a retry with the same key starts a fresh
      // entry instead of subscribing to a controller that is already aborted.
      if (this.coordinator.entries.get(this.key) === this) this.coordinator.entries.delete(this.key)
      this.controller.abort()
    }
  }

  cleanupSubscriber(subscriber) {
    if (subscriber.signal && subscriber.onAbort) {
      subscriber.signal.removeEventListener('abort', subscriber.onAbort)
    }
  }

  settle(kind, value) {
    if (this.settled) return
    this.settled = true
    if (this.coordinator.entries.get(this.key) === this) this.coordinator.entries.delete(this.key)
    const subscribers = [...this.subscribers]
    this.subscribers.clear()
    for (const subscriber of subscribers) {
      this.cleanupSubscriber(subscriber)
      if (kind === 'resolve') subscriber.resolve(value)
      else subscriber.reject(value)
    }
  }
}

/**
 * One host-side query lane for previews, saved reports and agent tools.
 * Identical in-flight queries share one database request, active work is
 * bounded, and cancellation is reference-counted: one aborted duplicate never
 * cancels the request still awaited by another widget.
 */
export class QueryCoordinator {
  constructor({ limit = 4, execute = executeQuery } = {}) {
    this.limit = Math.max(1, Math.floor(Number(limit) || 1))
    this.execute = execute
    this.active = 0
    this.waiters = []
    this.entries = new Map()
  }

  run({ key, connection, secret, sql, maxRows, timeoutMs, signal }) {
    if (signal?.aborted) return Promise.reject(cancelledError())
    let entry = this.entries.get(key)
    if (!entry) {
      entry = new InflightQuery(this, key, { connection, secret, sql, maxRows, timeoutMs })
      this.entries.set(key, entry)
      entry.start()
    }
    return entry.subscribe(signal)
  }

  acquire(entry) {
    return new Promise((resolve, reject) => {
      if (entry.controller.signal.aborted) {
        reject(cancelledError())
        return
      }
      if (this.active < this.limit) {
        this.active += 1
        resolve()
        return
      }
      const waiter = { resolve, reject, signal: entry.controller.signal, onAbort: null }
      waiter.onAbort = () => {
        const index = this.waiters.indexOf(waiter)
        if (index >= 0) this.waiters.splice(index, 1)
        reject(cancelledError())
      }
      waiter.signal.addEventListener('abort', waiter.onAbort, { once: true })
      this.waiters.push(waiter)
    })
  }

  release() {
    this.active = Math.max(0, this.active - 1)
    while (this.waiters.length > 0) {
      const waiter = this.waiters.shift()
      waiter.signal.removeEventListener('abort', waiter.onAbort)
      if (waiter.signal.aborted) {
        waiter.reject(cancelledError())
        continue
      }
      this.active += 1
      waiter.resolve()
      break
    }
  }
}
