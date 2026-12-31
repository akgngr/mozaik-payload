import { getPayload } from './payload'
import type { Details } from './iftar'

export async function report(headers: Headers, id: number) {
  const payload = await getPayload()
  const { user } = await payload.auth({ headers })
  if (!user || user.collection !== 'users') return null
  const { rows: events } = await payload.db.pool.query(
    'SELECT id,title,start,capacity FROM ramadan_events WHERE capacity>0 ORDER BY start DESC',
  )
  const event = id ? events.find((e) => e.id === id) : events[0]
  if (!event) return { events, event, sheets: [], used: 0 }
  const { rows } = await payload.db.pool.query(
    `SELECT first_name,last_name,email,phone,portions,details,state,code FROM iftar_bookings WHERE event_id=$1 ORDER BY last_name,first_name`,
    [event.id],
  )
  const guests = [['Name', 'Alter', 'Gruppe', 'Buchungscode']]
  const groups = [['Gruppe', 'Personen', 'E-Mail', 'Telefon', 'Adresse', 'Einladung', 'Fotos', 'Code']]
  const waiting = [['Gruppe', 'Personen', 'E-Mail', 'Telefon']]
  const food = [['Gruppe', 'Personen', 'Vegan', 'Allergene', 'Wünsche', 'Nachricht']]
  let used = 0
  for (const b of rows) {
    if (b.state === 'cancelled') continue
    const d = b.details as Details | null
    const group = [b.first_name, b.last_name].filter(Boolean).join(' ') || '–'
    const info = [group, String(b.portions), b.email || '', b.phone || '']
    if (b.state === 'waiting') {
      waiting.push(info)
      continue
    }
    used += Number(b.portions)
    groups.push([...info, d?.address || '', d?.source || '', d?.photo ? 'Ja' : 'Nein', b.code])
    guests.push([group, 'Erwachsen', group, b.code])
    for (let i = 0; i < Number(b.portions) - 1; i++) {
      const g = d?.guests[i]
      guests.push([
        g?.name || 'Begleitperson',
        g ? (g.age === null ? 'Erwachsen' : String(g.age)) : '–',
        group,
        b.code,
      ])
    }
    food.push([
      group,
      String(b.portions),
      d?.food || '',
      d?.allergens || '',
      d?.wish || '',
      d?.note || '',
    ])
  }
  return {
    event,
    events,
    used,
    sheets: [
      { sheet: 'Gästeliste', data: guests },
      { sheet: 'Gruppen', data: groups },
      { sheet: 'Warteliste', data: waiting },
      { sheet: 'Verpflegung', data: food },
    ],
  }
}
