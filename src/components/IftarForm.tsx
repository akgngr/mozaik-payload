'use client'

import { useRef, useState } from 'react'

export function IftarForm({ id, capacity, free }: { id: number; capacity: number; free: number }) {
  const [remaining, setRemaining] = useState(free)
  const [portions, setPortions] = useState(1)
  const [status, setStatus] = useState<'idle' | 'pending' | 'retry' | 'conflict' | 'done'>('idle')
  const code = useRef('')
  if (status === 'done')
    return (
      <div role="status" className="rounded-2xl bg-leaf-50 p-5 text-leaf-800">
        <strong>
          Bestätigt · {portions} {portions === 1 ? 'Person' : 'Personen'}
        </strong>
        <p>Bitte speichern Sie diesen Code und zeigen Sie ihn am Eingang vor.</p>
        <code className="break-all">{code.current}</code>
      </div>
    )
  if (!remaining) return <strong role="status">Ausgebucht</strong>
  return (
    <form
      className="space-y-4 rounded-2xl bg-brand-50 p-5"
      onSubmit={async (e) => {
        e.preventDefault()
        if (status === 'pending') return
        setStatus('pending')
        try {
          code.current ||= crypto.randomUUID()
          const res = await fetch('/api/iftar', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id, portions, code: code.current }),
          })
          if (!res.ok && res.status !== 409) throw Error()
          const data = await res.json()
          setRemaining(data.remaining)
          if (!res.ok) setPortions(1)
          setStatus(res.ok ? 'done' : 'conflict')
        } catch {
          setStatus('retry')
        }
      }}
    >
      <strong>
        {remaining} von {capacity} Portionen frei
      </strong>
      <label className="block">
        Personen inkl. Kinder
        <select
          className="ml-3 rounded-lg bg-white p-2"
          value={portions}
          disabled={status === 'pending' || status === 'retry'}
          onChange={(e) => setPortions(Number(e.target.value))}
        >
          {Array.from({ length: Math.min(10, remaining) }, (_, i) => (
            <option key={i}>{i + 1}</option>
          ))}
        </select>
      </label>
      <p className="text-sm">
        Eine Portion pro Person. Wir speichern nur den Buchungscode, Termin, Buchungszeit und die Anzahl.{' '}
        <a className="underline" href="/datenschutzerklarung">
          Datenschutz
        </a>
      </p>
      <button disabled={status === 'pending'} className="btn-glass btn-primary">
        {status === 'pending'
          ? 'Wird gebucht …'
          : status === 'retry'
            ? 'Erneut versuchen'
            : 'Verbindlich anmelden'}
      </button>
      <p role="status">
        {status === 'retry'
          ? 'Bestätigung fehlt. Bitte hier erneut versuchen.'
          : status === 'conflict'
            ? 'Bitte wählen Sie eine kleinere Gruppe.'
            : ''}
      </p>
    </form>
  )
}
