import { h, useState, useEffect, useRef, useCallback } from './runtime.js'
import { en } from './locales.js'
import { T, cx, errorMessage } from './utils.js'
import { fetchState } from './api.js'
import { focusElement, requestFrame } from './host-adapter.js'
import {
  DASHBOARD_SUGGESTIONS_FOCUS,
  REPORT_SUGGESTIONS_FOCUS,
  consumeStudioIntent,
  subscribeStudioIntents,
  takePendingStudioIntent,
} from './studio-navigation.js'
import { Icon, StudioGlyph, Spinner, Banner } from './ui.js'
import { ConnectionsView } from './connections.js'
import { ThingModelsView } from './thing-models.js'
import { ReportsView } from './reports.js'
import { DashboardsView } from './dashboard.js'
import { CSS } from './style.js'

export function chooseInitialTab(snapshot) {
  if (!snapshot || !Array.isArray(snapshot.connections) || snapshot.connections.length === 0) return 'connections'
  if (Array.isArray(snapshot.dashboards) && snapshot.dashboards.length > 0) return 'dashboards'
  if (Array.isArray(snapshot.reports) && snapshot.reports.length > 0) return 'reports'
  return 'connections'
}

export function StudioPage(props) {
  const fallbackT = useCallback((key) => en[key] || key, [])
  const t = typeof props.t === 'function' ? props.t : fallbackT
  const [activeTab, setActiveTab] = useState('dashboards')
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [initialized, setInitialized] = useState(false)
  const [pageCockpit, setPageCockpit] = useState(false)
  const [focusSuggestionsTick, setFocusSuggestionsTick] = useState(0)
  const [focusDashboardSuggestionsTick, setFocusDashboardSuggestionsTick] = useState(0)
  const leaveGuardRef = useRef(null)
  const pageRef = useRef(null)
  const pendingIntentRef = useRef(null)
  const intentSeqRef = useRef(0)
  const aliveRef = useRef(true)
  const focusRefreshAtRef = useRef(0)
  const setLeaveGuard = useCallback((guard) => { leaveGuardRef.current = guard }, [])

  const loadInitial = useCallback(async () => {
    if (pendingIntentRef.current === null) pendingIntentRef.current = takePendingStudioIntent()
    setLoading(true)
    setLoadError('')
    try {
      const snapshot = await fetchState()
      setData(snapshot)
      if (!initialized) {
        const latest = takePendingStudioIntent()
        const intent = latest || pendingIntentRef.current
        pendingIntentRef.current = null
        setActiveTab(intent && typeof intent.tab === 'string' && intent.tab ? intent.tab : chooseInitialTab(snapshot))
        if (intent && intent.focus === REPORT_SUGGESTIONS_FOCUS) setFocusSuggestionsTick((tick) => tick + 1)
        if (intent && intent.focus === DASHBOARD_SUGGESTIONS_FOCUS) setFocusDashboardSuggestionsTick((tick) => tick + 1)
        setInitialized(true)
      }
    } catch (err) {
      setLoadError(errorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [initialized])

  useEffect(() => { loadInitial() }, [])
  useEffect(() => {
    // Re-arm on mount as well: StrictMode runs setup, cleanup, setup again.
    aliveRef.current = true
    return () => { aliveRef.current = false }
  }, [])

  const refresh = useCallback(async () => {
    const snapshot = await fetchState()
    setData(snapshot)
    return snapshot
  }, [])

  // Suggestions submitted from the AI conversation appear without a manual
  // refresh when the user returns to the Database Studio page.
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return undefined
    const refreshOnFocus = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return
      // focus and visibilitychange fire together when returning to the tab;
      // coalesce them and rapid focus flips into one state request.
      const now = Date.now()
      if (now - focusRefreshAtRef.current < 1000) return
      focusRefreshAtRef.current = now
      refresh().catch(() => {})
    }
    window.addEventListener('focus', refreshOnFocus)
    if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
      document.addEventListener('visibilitychange', refreshOnFocus)
    }
    return () => {
      window.removeEventListener('focus', refreshOnFocus)
      if (typeof document !== 'undefined' && typeof document.removeEventListener === 'function') {
        document.removeEventListener('visibilitychange', refreshOnFocus)
      }
    }
  }, [refresh])

  const switchTab = useCallback((next) => {
    if (next === activeTab) return true
    const guard = leaveGuardRef.current
    if (guard && !guard()) return false
    setActiveTab(next)
    if (next !== 'dashboards') setPageCockpit(false)
    requestFrame(() => {
      if (pageRef.current) pageRef.current.scrollTop = 0
    })
    return true
  }, [activeTab])

  // AI suggestions submitted from a conversation ask the page to show the
  // matching tab and focus its suggestions section. The pending intent covers
  // this page mounting after `selectPanel`; this subscription covers a page
  // that is already mounted.
  useEffect(() => {
    const unsubscribe = subscribeStudioIntents((intent) => {
      consumeStudioIntent(intent)
      if (!intent) return
      if (!initialized) {
        pendingIntentRef.current = intent
        return
      }
      const seq = ++intentSeqRef.current
      const targetTab = typeof intent.tab === 'string' && intent.tab ? intent.tab : 'reports'
      const focus = intent.focus
      refresh()
        .catch(() => {})
        .then(() => {
          if (!aliveRef.current || seq !== intentSeqRef.current) return
          if (!switchTab(targetTab)) return
          if (focus === REPORT_SUGGESTIONS_FOCUS) setFocusSuggestionsTick((tick) => tick + 1)
          else if (focus === DASHBOARD_SUGGESTIONS_FOCUS) setFocusDashboardSuggestionsTick((tick) => tick + 1)
        })
    })
    return unsubscribe
  }, [initialized, refresh, switchTab])

  // A focus request applies once; drop it shortly after so a later manual
  // remount of a view does not pull focus again.
  useEffect(() => {
    if (!focusSuggestionsTick && !focusDashboardSuggestionsTick) return undefined
    const timer = setTimeout(() => {
      setFocusSuggestionsTick(0)
      setFocusDashboardSuggestionsTick(0)
    }, 4000)
    return () => clearTimeout(timer)
  }, [focusSuggestionsTick, focusDashboardSuggestionsTick])

  const tabs = data
    ? [
      { id: 'dashboards', label: T(t, 'tab.dashboards'), icon: 'dashboard', count: data.dashboards.length },
      { id: 'reports', label: T(t, 'tab.reports'), icon: 'chart', count: data.reports.length },
      { id: 'connections', label: T(t, 'tab.connections'), icon: 'database', count: data.connections.length },
      { id: 'thingModels', label: T(t, 'tab.thingModels'), icon: 'cube', count: (data.thingSources || []).length },
    ]
    : []

  const onTabKeyDown = (event) => {
    if (!data) return
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return
    event.preventDefault()
    const order = ['dashboards', 'reports', 'connections', 'thingModels']
    const index = order.indexOf(activeTab)
    const next = order[(index + (event.key === 'ArrowRight' ? 1 : order.length - 1)) % order.length]
    if (switchTab(next)) {
      requestFrame(() => focusElement(`ts-tab-${next}`))
    }
  }

  const brand = h('div', { className: 'tsHeaderBrand' },
    h('div', { className: 'tsBrandIcon' }, h(StudioGlyph, { size: 25 })),
    h('div', null,
      h('h1', { className: 'tsPageTitle' }, T(t, 'title')),
      h('p', { className: 'tsPageSubtitle' }, T(t, 'subtitle')),
    ),
  )
  const tabBar = data
    ? h('nav', { className: 'tsTabs', role: 'tablist', 'aria-label': T(t, 'title'), onKeyDown: onTabKeyDown },
      tabs.map((tab) => h('button', {
        key: tab.id,
        id: `ts-tab-${tab.id}`,
        type: 'button',
        role: 'tab',
        className: cx('tsTab', activeTab === tab.id && 'tsTabActive'),
        'aria-selected': activeTab === tab.id,
        'aria-controls': activeTab === tab.id ? `ts-panel-${tab.id}` : undefined,
        tabIndex: activeTab === tab.id ? 0 : -1,
        onClick: () => switchTab(tab.id),
      },
      h(Icon, { name: tab.icon, size: 15 }),
      h('span', null, tab.label),
      h('span', { className: 'tsTabCount' }, tab.count),
      )))
    : null

  let content
  if (loading && !data) {
    content = h('div', { className: 'tsPageState', role: 'status' },
      h(Spinner), h('p', null, T(t, 'loading')))
  } else if (!data) {
    content = h('div', { className: 'tsPageState' },
      h(Banner, { variant: 'error' }, loadError || T(t, 'loadFailed')),
      h('button', { type: 'button', className: 'ts-btn ts-btnPrimary', onClick: loadInitial },
        h(Icon, { name: 'refresh', size: 14 }), T(t, 'retry')))
  } else {
    const viewProps = {
      data,
      onRefresh: refresh,
      t,
      setLeaveGuard,
      setActiveTab: switchTab,
      setPageCockpit,
      focusSuggestionsTick,
      focusDashboardSuggestionsTick,
    }
    content = h('div', {
      className: 'tsTabPanel',
      id: `ts-panel-${activeTab}`,
      role: 'tabpanel',
      'aria-labelledby': `ts-tab-${activeTab}`,
    },
    activeTab === 'dashboards'
      ? h(DashboardsView, viewProps)
      : activeTab === 'reports'
        ? h(ReportsView, viewProps)
        : activeTab === 'thingModels'
          ? h(ThingModelsView, viewProps)
          : h(ConnectionsView, viewProps),
    )
  }

  return h('div', {
    className: cx('tsPage', pageCockpit && 'tsPageCockpit'), 'data-cockpit-theme': pageCockpit || undefined, ref: pageRef,
  },
    h('style', null, CSS),
    h('header', { className: 'tsPageHeader' }, brand, tabBar),
    h('main', { className: 'tsPageMain' }, content),
  )
}

export function StudioIcon({ size = 20 }) {
  return h('span', { style: { display: 'inline-flex', alignItems: 'center', justifyContent: 'center' } },
    h(StudioGlyph, { size: size || 20 }))
}
