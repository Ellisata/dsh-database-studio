import test from 'node:test'
import assert from 'node:assert/strict'
import { nextCopyName } from '../src/client/utils.js'
import { en, zh } from '../src/client/locales.js'

const enT = (key) => en[key]
const zhT = (key) => zh[key]

test('copy names use the localized suffix and avoid existing names', () => {
  assert.equal(nextCopyName('车间电表', ['车间电表'], enT), '车间电表 (copy)')
  assert.equal(nextCopyName('车间电表', ['车间电表', '车间电表 (copy)'], enT), '车间电表 (copy 2)')
  assert.equal(nextCopyName('车间电表', ['车间电表'], zhT), '车间电表（副本）')
  assert.equal(nextCopyName('车间电表', ['车间电表', '车间电表（副本）'], zhT), '车间电表（副本 2）')
  assert.equal(nextCopyName('Meters', ['meters', 'METERS (copy)'], enT), 'Meters (copy 2)')
})

test('copy names stay within the 100-character field limit', () => {
  const longName = '测'.repeat(100)
  const first = nextCopyName(longName, [longName], zhT)
  assert.equal(first.length, 100)
  assert.ok(first.endsWith('（副本）'))
  const second = nextCopyName(longName, [longName, first], zhT)
  assert.equal(second.length, 100)
  assert.ok(second.endsWith('（副本 2）'))
  assert.notEqual(first, second)
})
