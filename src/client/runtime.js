/**
 * React is supplied by the DSH client loader when the plugin factory runs.
 * Live ESM bindings let feature modules import the hooks normally while the
 * bundle still initializes React lazily, after the loader calls `factory`.
 */
export let React
export let h
export let useState
export let useEffect
export let useRef
export let useMemo
export let useCallback

export function initRuntime(react) {
  React = react
  h = react.createElement
  useState = react.useState
  useEffect = react.useEffect
  useRef = react.useRef
  useMemo = react.useMemo
  useCallback = react.useCallback
}
