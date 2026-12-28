import { h, useState, useEffect } from './runtime.js'
import { cx } from './utils.js'

export function useElementSize(ref) {
  const [size, setSize] = useState({ width: 0, height: 0 })
  useEffect(() => {
    const element = ref.current
    if (!element) return undefined
    const update = () => {
      const rect = element.getBoundingClientRect()
      const next = { width: Math.floor(rect.width), height: Math.floor(rect.height) }
      setSize((previous) => (previous.width === next.width && previous.height === next.height ? previous : next))
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(element)
    return () => observer.disconnect()
  }, [ref])
  return size
}

export const ICON_PATHS = {
  plus: ['M8 3v10M3 8h10'],
  copy: ['M5.5 5.5h7v7h-7z', 'M10.5 5.5V3h-7v7h2'],
  refresh: ['M13 3v4h-4', 'M13 6.8a5.4 5.4 0 1 0 .4 3.1'],
  trash: ['M3 4.5h10', 'M6 4.5v-2h4v2', 'M4.5 4.5l.6 8.5h5.8l.6-8.5', 'M6.5 7v3.8M9.5 7v3.8'],
  edit: ['M3 13l.6-3L10.4 3.1l2.5 2.5L6 12.4 3 13Z', 'M9.2 4.3l2.5 2.5'],
  back: ['M10 3L5 8l5 5'],
  play: ['M5 3.5v9l7-4.5-7-4.5Z'],
  check: ['M3 8.5l3 3 7-7'],
  close: ['M4 4l8 8M12 4l-8 8'],
  database: ['M3 4.2c0-1 2.2-1.7 5-1.7s5 .7 5 1.7-2.2 1.7-5 1.7-5-.7-5-1.7Z', 'M3 4.2v3.4c0 1 2.2 1.7 5 1.7s5-.7 5-1.7V4.2', 'M3 7.6V11c0 1 2.2 1.7 5 1.7s5-.7 5-1.7V7.6'],
  cube: ['M8 2.2 13.5 5.3v5.4L8 13.8 2.5 10.7V5.3L8 2.2Z', 'M2.5 5.3 8 8.4l5.5-3.1', 'M8 8.4v5.4'],
  chart: ['M2.5 12.5h11', 'M3.5 10l2.8-3 2.4 2 3.8-4.8'],
  spark: ['M8 2l1.6 4.4L14 8l-4.4 1.6L8 14l-1.6-4.4L2 8l4.4-1.6L8 2Z'],
  dashboard: ['M2.5 2.5h4.3v4.3H2.5zM9.2 2.5h4.3v7.2H9.2zM2.5 9.2h4.3v4.3H2.5zM9.2 12h4.3v1.5H9.2z'],
  lock: ['M5 7V5a3 3 0 0 1 6 0v2', 'M4 7h8v6H4z'],
  chevron: ['M4 6l4 4 4-4'],
  eye: ['M1.8 8s2.3-4 6.2-4 6.2 4 6.2 4-2.3 4-6.2 4S1.8 8 1.8 8Z', 'M8 6a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z'],
  eyeOff: ['M2 2l12 12', 'M5.2 4.8C3.2 6 1.8 8 1.8 8s2.3 4 6.2 4c1.1 0 2.1-.3 3-.7', 'M9 3.8c1.8.3 3.3 1.4 4.2 2.5.7.8 1 1.7 1 1.7s-2.3 4-6.2 4'],
  arrowRight: ['M3 8h10', 'M9 4l4 4-4 4'],
  resize: ['M3 13L13 3', 'M8 13h5V8'],
  download: ['M8 2.5v8', 'M5 7.5l3 3 3-3', 'M3 13.5h10'],
  upload: ['M8 13.5v-8', 'M5 8.5l3-3 3 3', 'M3 2.5h10'],
}

/**
 * Whether the element behind `ref` has approached the viewport. Falls back to
 * true when IntersectionObserver is unavailable (tests, old webviews) so
 * callers keep eager behavior outside real browsers.
 */
export function useInView(ref, rootMargin = '200px') {
  const [inView, setInView] = useState(() => typeof IntersectionObserver !== 'function')
  useEffect(() => {
    if (inView) return undefined
    const element = ref.current
    if (!element || typeof IntersectionObserver !== 'function') {
      setInView(true)
      return undefined
    }
    let observer
    try {
      observer = new IntersectionObserver((entries) => {
        if (entries.some((entry) => entry.isIntersecting)) setInView(true)
      }, { rootMargin })
      observer.observe(element)
    } catch {
      setInView(true)
      return undefined
    }
    return () => observer.disconnect()
  }, [inView, ref, rootMargin])
  return inView
}

export function Icon({ name, size = 16, className }) {
  const paths = ICON_PATHS[name] || []
  return h('svg', {
    className,
    width: size,
    height: size,
    viewBox: '0 0 16 16',
    fill: 'none',
    'aria-hidden': true,
    focusable: 'false',
  }, paths.map((d, index) => h('path', {
    key: index, d, stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round',
  })))
}

export function GripIcon() {
  const dots = []
  for (let row = 0; row < 3; row += 1) {
    for (let column = 0; column < 2; column += 1) {
      dots.push(h('circle', { key: `${row}-${column}`, cx: 5 + column * 6, cy: 4 + row * 4, r: 1.2, fill: 'currentColor' }))
    }
  }
  return h('svg', { width: 16, height: 16, viewBox: '0 0 16 16', 'aria-hidden': true, focusable: 'false' }, dots)
}

export function StudioGlyph({ size = 20 }) {
  return h('svg', { width: size, height: size, viewBox: '0 0 36 36', fill: 'none', 'aria-hidden': true, focusable: 'false' },
    h('path', { d: 'M6 27.5h24', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', opacity: 0.45 }),
    h('path', { d: 'M7 23l6.4-6.3 5.2 4.2L30 9.5', stroke: 'currentColor', strokeWidth: 2.6, strokeLinecap: 'round', strokeLinejoin: 'round' }),
    h('circle', { cx: 7, cy: 23, r: 2, fill: 'currentColor' }),
    h('circle', { cx: 13.4, cy: 16.7, r: 2, fill: 'currentColor' }),
    h('circle', { cx: 18.6, cy: 20.9, r: 2, fill: 'currentColor' }),
    h('circle', { cx: 30, cy: 9.5, r: 2.4, fill: 'currentColor' }),
  )
}

export function Spinner() {
  return h('span', { className: 'ts-spinner', 'aria-hidden': true })
}

export function Banner({ variant = 'error', children, onClose, closeLabel }) {
  const iconName = variant === 'success' ? 'check' : 'close'
  return h('div', { className: `ts-banner ts-banner-${variant}`, role: variant === 'error' ? 'alert' : 'status' },
    h('span', { className: 'ts-bannerIcon' }, h(Icon, { name: iconName, size: 15 })),
    h('span', { className: 'ts-bannerText' }, children),
    onClose ? h('button', { type: 'button', className: 'ts-iconBtn ts-bannerClose', onClick: onClose, 'aria-label': closeLabel || 'Close' }, h(Icon, { name: 'close', size: 14 })) : null,
  )
}

export function EmptyState({ icon = 'database', title, description, action, extra }) {
  return h('div', { className: 'ts-empty' },
    h('div', { className: 'ts-emptyIcon' }, h(Icon, { name: icon, size: 26 })),
    h('h3', null, title),
    description ? h('p', null, description) : null,
    action ? h('div', { className: 'ts-emptyActions' }, action, extra || null) : null,
  )
}

export function Field({ label, htmlFor, help, children }) {
  return h('div', { className: 'ts-field' },
    h('label', { className: 'ts-label', htmlFor }, label),
    children,
    help ? h('p', { className: 'ts-help' }, help) : null,
  )
}

export function Segmented({ label, value, options, onChange, disabled }) {
  return h('div', { className: 'ts-segmented', role: 'group', 'aria-label': label },
    options.map((option) => h('button', {
      key: option.value,
      type: 'button',
      className: cx('ts-segment', value === option.value && 'ts-segmentActive'),
      'aria-pressed': value === option.value,
      disabled: Boolean(disabled),
      onClick: () => { if (!disabled && value !== option.value) onChange(option.value) },
    }, option.label)),
  )
}
