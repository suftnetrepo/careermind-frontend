'use client'

import { useEffect, useRef } from 'react'
import { useSession } from 'next-auth/react'
import { usePathname } from 'next/navigation'
import {
  analyticsRoute,
  analyticsPreferenceEvent,
  analyticsPreferenceKey,
  mayTrackAnalytics,
  syncAnalyticsCollection,
  setStaffAnalyticsTest,
  staffAnalyticsDeadline,
  track,
} from '@/lib/analytics'

export function JourneyAnalytics() {
  const pathname = usePathname()
  const { status, data: session } = useSession()
  const previousPath = useRef<string | null>(null)

  useEffect(() => {
    if ((status === 'unauthenticated' || session?.error) && staffAnalyticsDeadline()) {
      setStaffAnalyticsTest(false)
    }
  }, [status, session?.error])

  useEffect(() => {
    if (!mayTrackAnalytics() || previousPath.current === pathname) return
    previousPath.current = pathname
    track('page_view')
  }, [pathname])

  useEffect(() => {
    function updateCollection() {
      syncAnalyticsCollection()
      if (!mayTrackAnalytics()) {
        previousPath.current = null
      } else if (previousPath.current !== window.location.pathname) {
        previousPath.current = window.location.pathname
        track('page_view')
      }
    }

    function updateFromOtherTab(event: StorageEvent) {
      if (event.key === analyticsPreferenceKey || event.key === null) updateCollection()
    }

    window.addEventListener(analyticsPreferenceEvent, updateCollection)
    window.addEventListener('storage', updateFromOtherTab)
    return () => {
      window.removeEventListener(analyticsPreferenceEvent, updateCollection)
      window.removeEventListener('storage', updateFromOtherTab)
    }
  }, [])

  useEffect(() => {
    function trackNavigation(event: MouseEvent) {
      if (!(event.target instanceof Element)) return
      const link = event.target.closest<HTMLAnchorElement>('a[href]')
      if (!link || link.origin !== window.location.origin) return
      if (link.pathname === window.location.pathname) return
      const destination = analyticsRoute(link.pathname)
      if (destination) track('journey_navigation', { destination_step: destination })
    }

    document.addEventListener('click', trackNavigation, { capture: true })
    return () => document.removeEventListener('click', trackNavigation, { capture: true })
  }, [])

  return null
}
