const routes = new Map([
  ['/', 'landing'],
  ['/register', 'register'],
  ['/login', 'login'],
  ['/verify-email', 'verify_email'],
  ['/dashboard', 'dashboard'],
  ['/setup', 'setup'],
  ['/preview', 'preview'],
  ['/checkout', 'checkout'],
  ['/payment-success', 'payment_return'],
  ['/check', 'device_check'],
  ['/interview', 'interview'],
  ['/feedback', 'feedback'],
  ['/history', 'history'],
  ['/privacy', 'privacy'],
  ['/terms', 'terms'],
])

const siteWideTestMode = process.env.NEXT_PUBLIC_ANALYTICS_TEST_MODE === 'true'
const staffTestKey = 'careermind.analytics.staff-test-until'
const staffTestDurationMs = 30 * 60 * 1000

export function staffAnalyticsDeadline() {
  try {
    const deadline = Number(window.sessionStorage.getItem(staffTestKey))
    const remaining = deadline - Date.now()
    return remaining > 0 && remaining <= staffTestDurationMs ? deadline : 0
  } catch {
    return 0
  }
}

export function setStaffAnalyticsTest(enabled: boolean) {
  if (enabled) {
    window.sessionStorage.setItem(staffTestKey, String(Date.now() + staffTestDurationMs))
  } else {
    window.sessionStorage.removeItem(staffTestKey)
    if (staffTimer) clearTimeout(staffTimer)
    void client?.then(sdk => sdk?.disable()).catch(() => {})
  }
}

export function mayTrackAnalytics() {
  return typeof window !== 'undefined' && (siteWideTestMode || staffAnalyticsDeadline() > 0)
}

export function analyticsRoute(pathname: string) {
  return routes.get(pathname)
}

type EventFields = {
  journey_step?: string
  destination_step?: string
  action?: string
  outcome?: 'started' | 'success' | 'failed' | 'disconnected' | 'pending'
  elapsed_ms?: number
}

async function initAnalytics() {
  const staffDeadline = siteWideTestMode ? 0 : staffAnalyticsDeadline()
  if (!siteWideTestMode) {
    if (!staffDeadline) return
    const response = await fetch('/api/analytics/staff', { cache: 'no-store' })
    if (response.status !== 204) return
  }

  const measurementId = process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY
  const appId = process.env.NEXT_PUBLIC_FIREBASE_APP_ID
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID
  if (!apiKey || !appId || !projectId || !measurementId) return

  const [{ initializeApp, getApps }, sdk] = await Promise.all([
    import('firebase/app'),
    import('firebase/analytics'),
  ])
  if (!await sdk.isSupported()) return
  const name = 'careermind-analytics'
  const app = getApps().find(app => app.name === name)
    ?? initializeApp({ apiKey, appId, projectId, measurementId }, name)
  if (!siteWideTestMode && staffAnalyticsDeadline() !== staffDeadline) return

  const analytics = sdk.initializeAnalytics(app, {
    config: {
      send_page_view: false,
      debug_mode: true,
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      page_location: window.location.origin + '/',
      page_referrer: '',
      page_title: 'CareerMind',
    },
  })
  const disable = () => sdk.setAnalyticsCollectionEnabled(analytics, false)
  if (staffDeadline) {
    staffTimer = setTimeout(disable, Math.max(0, staffDeadline - Date.now()))
  }
  return { analytics, logEvent: sdk.logEvent, disable }
}

let client: ReturnType<typeof initAnalytics> | undefined
let staffTimer: ReturnType<typeof setTimeout> | undefined

export function track(name: string, fields: EventFields = {}) {
  if (!mayTrackAnalytics()) return
  const pathname = window.location.pathname
  const step = analyticsRoute(pathname)
  if (!step) return

  client ??= initAnalytics()
  void client.then(sdk => {
    if (!mayTrackAnalytics()) return
    sdk?.logEvent(sdk.analytics, name, {
      ...fields,
      debug_mode: true,
      journey_step: step,
      page_location: window.location.origin + pathname,
      page_title: step,
      page_referrer: '',
    })
  }).catch(() => {})
}

export async function trackOutcome<T>(action: string, operation: () => Promise<T>): Promise<T> {
  if (!mayTrackAnalytics()) return operation()
  const startedAt = performance.now()
  track('journey_action', { action, outcome: 'started' })
  try {
    const result = await operation()
    track('journey_action', { action, outcome: 'success', elapsed_ms: Math.round(performance.now() - startedAt) })
    return result
  } catch (error) {
    track('journey_action', { action, outcome: 'failed', elapsed_ms: Math.round(performance.now() - startedAt) })
    throw error
  }
}
