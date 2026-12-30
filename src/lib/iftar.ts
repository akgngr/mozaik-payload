import type { Payload } from 'payload'

export async function reserve(
  pool: Payload['db']['pool'],
  id: number,
  portions: number,
  code: string,
  contact: Record<string, unknown> | null,
) {
  const clean = (v: unknown) => (typeof v === 'string' ? v.trim() : '')
  const firstName = clean(contact?.firstName)
  const lastName = clean(contact?.lastName)
  const email = clean(contact?.email)
  const phone = clean(contact?.phone)
  const validName = (s: string) => s.length <= 80 && /\p{L}/u.test(s) && !/\p{Cc}/u.test(s)
  if (
    !validName(firstName) ||
    !validName(lastName) ||
    email.length > 254 ||
    !/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email) ||
    (phone &&
      (phone.length > 32 ||
        !/^\+?[0-9 ()/.-]+$/.test(phone) ||
        !/^\d{6,15}$/.test(phone.replace(/\D/g, ''))))
  ) {
    return { status: 400 }
  }
  if (
    !Number.isSafeInteger(id) ||
    id < 1 ||
    id > 2147483647 ||
    !Number.isInteger(portions) ||
    portions < 1 ||
    portions > 10 ||
    typeof code !== 'string' ||
    !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(code)
  ) {
    return { status: 400 }
  }

  const client = await pool.connect()
  try {
    await client.query('BEGIN ISOLATION LEVEL READ COMMITTED')
    // Serialize registrations per event. Read the total after acquiring the lock
    // so the statement sees the previous transaction's committed tickets.
    const {
      rows: [event],
    } = await client.query(
      'SELECT capacity, published, closed, start FROM ramadan_events WHERE id=$1 FOR UPDATE',
      [id],
    )
    const {
      rows: [total],
    } = await client.query(
      'SELECT coalesce(sum(portions),0) AS used, max(portions) FILTER (WHERE code=$2) AS retry FROM iftar_bookings WHERE event_id=$1',
      [id, code],
    )
    const remaining =
      event?.published && !event.closed && event.start > new Date()
        ? Math.max(0, Number(event.capacity) - Number(total.used))
        : 0
    if (total.retry || remaining < portions) {
      await client.query('ROLLBACK')
      return { status: Number(total.retry) === portions ? 200 : 409, remaining }
    }
    await client.query(
      'INSERT INTO iftar_bookings(event_id, portions, code, first_name, last_name, email, phone) VALUES ($1,$2,$3,$4,$5,$6,$7)',
      [id, portions, code, firstName, lastName, email, phone || null],
    )
    await client.query('COMMIT')
    return { status: 201, remaining: remaining - portions }
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
}
