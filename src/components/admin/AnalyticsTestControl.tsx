'use client'

import { useEffect, useState } from 'react'
import { setStaffAnalyticsTest, staffAnalyticsDeadline } from '@/lib/analytics'

export function AnalyticsTestControl() {
  const [active, setActive] = useState(false)
  const [error, setError] = useState(false)

  useEffect(() => {
    const remaining = staffAnalyticsDeadline() - Date.now()
    if (remaining <= 0) return
    setActive(true)
    const timer = setTimeout(() => setActive(false), remaining)
    return () => clearTimeout(timer)
  }, [])

  function toggleTest() {
    try {
      setStaffAnalyticsTest(!active)
      if (active) {
        setActive(false)
      } else {
        window.location.assign('/dashboard')
      }
      setError(false)
    } catch {
      setError(true)
    }
  }

  return (
    <section aria-label="Analytics test" className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 pt-4">
      <button type="button" className="btn-secondary" onClick={toggleTest}>
        {active ? 'Stop analytics test' : 'Start analytics test'}
      </button>
      <p className="text-sm text-slate-600">
        {active ? 'Analytics test is active in this tab.' : 'Send GA4 debug events from this tab for up to 30 minutes.'}
      </p>
      {error && <p role="alert" className="text-sm text-red-700">Browser storage is unavailable.</p>}
    </section>
  )
}
