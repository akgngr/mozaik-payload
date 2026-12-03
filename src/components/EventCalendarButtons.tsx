'use client'

import React from 'react'
import {
  getGoogleCalendarUrl,
  getOutlookCalendarUrl,
  downloadIcsFile,
  type CalendarEventData,
} from '@/lib/calendar'

export function EventCalendarButtons({ event }: { event: CalendarEventData }) {
  return (
    <div className="rounded-2xl border border-ocean-100 bg-ocean-50/50 p-6 space-y-3">
      <p className="text-xs font-bold uppercase tracking-wider text-ocean-600">
        Termin im Kalender speichern
      </p>
      <div className="grid gap-3 sm:grid-cols-3">
        <a
          href={getGoogleCalendarUrl(event)}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-between rounded-xl border border-ocean-200/80 bg-white px-4 py-3 text-sm font-bold text-ocean-900 shadow-sm transition-all hover:border-brand-400 hover:text-brand-600"
        >
          <span>Google Calendar</span>
          <span className="text-ocean-400">→</span>
        </a>

        <button
          type="button"
          onClick={() => downloadIcsFile(event)}
          className="flex items-center justify-between rounded-xl border border-ocean-200/80 bg-white px-4 py-3 text-left text-sm font-bold text-ocean-900 shadow-sm transition-all hover:border-brand-400 hover:text-brand-600"
        >
          <span>Apple Kalender (.ics)</span>
          <span className="text-ocean-400">↓</span>
        </button>

        <a
          href={getOutlookCalendarUrl(event)}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-between rounded-xl border border-ocean-200/80 bg-white px-4 py-3 text-sm font-bold text-ocean-900 shadow-sm transition-all hover:border-brand-400 hover:text-brand-600"
        >
          <span>Outlook / Office 365</span>
          <span className="text-ocean-400">→</span>
        </a>
      </div>
    </div>
  )
}
