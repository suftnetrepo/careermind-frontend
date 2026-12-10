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

export const analyticsEnabled = process.env.NEXT_PUBLIC_ANALYTICS_TEST_MODE === 'true'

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
  const analytics = sdk.initializeAnalytics(app, {
    config: {
      send_page_view: false,
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      page_location: window.location.origin + '/',
      page_referrer: '',
      page_title: 'CareerMind',
    },
  })
  return { analytics, logEvent: sdk.logEvent }
}

let client: ReturnType<typeof initAnalytics> | undefined

export function track(name: string, fields: EventFields = {}) {
  if (!analyticsEnabled || typeof window === 'undefined') return
  const step = analyticsRoute(window.location.pathname)
  if (!step) return

  client ??= initAnalytics()
  void client.then(sdk => {
    sdk?.logEvent(sdk.analytics, name, {
      ...fields,
      journey_step: step,
      page_location: window.location.origin + window.location.pathname,
      page_title: step,
      page_referrer: '',
    })
  }).catch(() => {})
}

export async function trackOutcome<T>(action: string, operation: () => Promise<T>): Promise<T> {
  if (!analyticsEnabled || typeof window === 'undefined') return operation()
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
