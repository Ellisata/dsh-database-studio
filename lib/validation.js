import { StudioError } from './store.js'

export function fail(code, message, status = 400) {
  throw new StudioError(code, message, status)
}

export function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

export function requiredText(value, label, max = 200) {
  const text = typeof value === 'string' ? value.trim() : ''
  if (text === '') fail('connection-invalid', `请填写${label}。`, 400)
  if (text.length > max) fail('connection-invalid', `${label}不能超过 ${max} 个字符。`, 400)
  return text
}

export function optionalText(value, label, max = 500) {
  if (value === undefined || value === null) return ''
  if (typeof value !== 'string') fail('invalid-input', `${label}必须是文本。`, 400)
  const text = value.trim()
  if (text.length > max) fail('invalid-input', `${label}不能超过 ${max} 个字符。`, 400)
  return text
}

export function optionalFiniteNumber(value, label, fallback = null) {
  if (value === undefined || value === null || value === '') return fallback
  const number = Number(value)
  if (!Number.isFinite(number)) fail('report-invalid', `${label}必须是数字。`, 400)
  return number
}

export function optionalInteger(value, label, fallback, min, max) {
  if (value === undefined || value === null || value === '') return fallback
  const number = Number(value)
  if (!Number.isInteger(number) || number < min || number > max) {
    fail('report-invalid', `${label}必须是 ${min} 到 ${max} 的整数。`, 400)
  }
  return number
}

export function identifierText(value, label) {
  const text = requiredText(value, label, 256)
  if (/[\u0000-\u001f\u007f]/.test(text)) fail('connection-invalid', `${label}不能包含控制字符。`, 400)
  if (text.includes('.')) fail('connection-invalid', `${label}只需填写对象名称本身，不要带数据库前缀。`, 400)
  return text
}
