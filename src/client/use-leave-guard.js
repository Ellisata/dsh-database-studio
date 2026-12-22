import { useEffect } from './runtime.js'
import { confirmDialog } from './host-adapter.js'

/**
 * Ask the parent page to guard tab switches while `active` is true. The guard
 * confirms with the user before dropping unsaved changes.
 */
export function useLeaveGuard(setLeaveGuard, active, message) {
  useEffect(() => {
    if (!setLeaveGuard) return undefined
    setLeaveGuard(() => () => (!active || confirmDialog(message)))
    return () => setLeaveGuard(null)
  }, [setLeaveGuard, active, message])
}
