'use client'

import { useEffect, useRef } from 'react'
import { useSession } from 'next-auth/react'
import { usePathname } from 'next/navigation'
import {
  analyticsRoute,
  mayTrackAnalytics,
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
    if (previousPath.current === pathname) return
    previousPath.current = pathname
    track('page_view')
  }, [pathname])

  useEffect(() => {
    if (!mayTrackAnalytics()) return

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
