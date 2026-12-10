'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import {
  analyticsPreferenceEvent,
  analyticsPreferenceKey,
  analyticsSettingsEvent,
  getAnalyticsPreference,
  productionAnalyticsEnabled,
  saveAnalyticsPreference,
  type AnalyticsPreference,
} from '@/lib/analytics'

export function AnalyticsSettingsButton() {
  if (!productionAnalyticsEnabled) return null

  return (
    <button
      type="button"
      className="btn-secondary mb-8"
      onClick={() => window.dispatchEvent(new Event(analyticsSettingsEvent))}
    >
      Change analytics preferences
    </button>
  )
}

export function AnalyticsPreferences() {
  const [ready, setReady] = useState(false)
  const [choice, setChoice] = useState<AnalyticsPreference | null>(null)
  const [editing, setEditing] = useState(false)
  const [storageError, setStorageError] = useState(false)

  useEffect(() => {
    if (!productionAnalyticsEnabled) return

    function updatePreference() {
      setChoice(getAnalyticsPreference())
    }

    function updateFromOtherTab(event: StorageEvent) {
      if (event.key === analyticsPreferenceKey || event.key === null) updatePreference()
    }

    function openSettings() {
      setEditing(true)
    }

    updatePreference()
    setReady(true)
    window.addEventListener(analyticsPreferenceEvent, updatePreference)
    window.addEventListener(analyticsSettingsEvent, openSettings)
    window.addEventListener('storage', updateFromOtherTab)
    return () => {
      window.removeEventListener(analyticsPreferenceEvent, updatePreference)
      window.removeEventListener(analyticsSettingsEvent, openSettings)
      window.removeEventListener('storage', updateFromOtherTab)
    }
  }, [])

  if (!ready || (choice && !editing)) return null

  function choose(next: AnalyticsPreference) {
    try {
      saveAnalyticsPreference(next)
      setEditing(false)
      setStorageError(false)
    } catch {
      setStorageError(true)
    }
  }

  return (
    <section aria-label="Optional analytics" className="fixed inset-x-3 bottom-3 z-50 mx-auto max-w-2xl rounded-2xl border border-slate-200 bg-white p-4 shadow-xl sm:p-5">
      <h2 className="font-semibold text-slate-900">Optional analytics</h2>
      <p className="mt-1 text-sm text-slate-700">
        We use Google Analytics to understand how people use Interquis.
        You can use Interquis either way and change your choice in our{' '}
        <Link href="/privacy" className="underline underline-offset-2">privacy policy</Link>.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className="btn-secondary" onClick={() => choose('allow')}>Allow analytics</button>
        <button type="button" className="btn-secondary" onClick={() => choose('decline')}>Decline analytics</button>
        {editing && choice && (
          <button type="button" className="btn-secondary" onClick={() => setEditing(false)}>Cancel</button>
        )}
      </div>
      {storageError && <p role="alert" className="mt-2 text-sm text-red-700">Your browser did not save this choice.</p>}
    </section>
  )
}
