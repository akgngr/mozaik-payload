import { getPayload } from '@/lib/payload'

export async function IftarReports() {
  const payload = await getPayload()
  const { rows } = await payload.db.pool.query(
    'SELECT id, title, start FROM ramadan_events WHERE capacity > 0 ORDER BY start DESC, id DESC',
  )
  return (
    <div style={{ padding: '1rem 5%' }}>
      <form
        method="get"
        action="/api/iftar/export"
        style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '1rem' }}
      >
        <label htmlFor="iftar-export-event">Iftar-Termin</label>
        <select
          id="iftar-export-event"
          name="event"
          disabled={!rows.length}
          style={{ padding: '0.75rem', maxWidth: '100%', borderRadius: 6 }}
        >
          {!rows.length && <option>Kein Termin mit Plätzen vorhanden</option>}
          {rows.map((event) => (
            <option key={event.id} value={event.id}>
              {event.title} · {event.start.toLocaleDateString('de-DE', { timeZone: 'Europe/Berlin' })}
            </option>
          ))}
        </select>
        <button
          type="submit"
          disabled={!rows.length}
          style={{
            background: '#086c57',
            color: 'white',
            padding: '0.85rem 1.4rem',
            fontWeight: 600,
            border: 0,
            borderRadius: 6,
            cursor: rows.length ? 'pointer' : 'not-allowed',
            opacity: rows.length ? 1 : 0.55,
          }}
        >
          ↓ Excel herunterladen (.xlsx)
        </button>
        <button type="submit" formAction="/ramadan/team" className="btn btn--style-secondary">
          Gästeübersicht →
        </button>
      </form>
    </div>
  )
}
