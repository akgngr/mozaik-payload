import type { Payload } from 'payload'
type Pool = Payload['db']['pool']
export type Guest = { name: string; age: number | null }
export type Details = {
  address: string
  source: string
  guests: Guest[]
  food: string
  allergy: string
  allergens: string
  health: boolean
  wish: string
  note: string
  photo: boolean
}
export type Contact = {
  firstName: string
  lastName: string
  email: string
  phone: string
  accepted: boolean
  details: Details
}
const text = (v: unknown, n = 500) => typeof v === 'string' && v.length <= n && !v.includes('\0')
const name = (s: unknown) => text(s, 80) && /\p{L}/u.test(String(s)) && !/\p{Cc}/u.test(String(s))
function valid(d: Details, count: number) {
  return (
    d &&
    text(d.address) &&
    text(d.source, 150) &&
    d.source.trim() &&
    text(d.wish) &&
    text(d.note) &&
    ['ja', 'nein'].includes(d.food) &&
    ['ja', 'nein'].includes(d.allergy) &&
    text(d.allergens) &&
    (d.allergy === 'ja' ? d.health === true && d.allergens.trim() : !d.allergens) &&
    typeof d.photo === 'boolean' &&
    Array.isArray(d.guests) &&
    d.guests.length === count - 1 &&
    d.guests.every(
      (g) => name(g?.name) && (g.age === null || (Number.isInteger(g.age) && g.age >= 0 && g.age < 18)),
    )
  )
}
export const isKey = (s: unknown) =>
  typeof s === 'string' && /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(s)
export async function reserve(
  pool: Pool,
  id: number,
  portions: number,
  code: string,
  c: Contact,
  action = 'book',
  key?: string,
  revision?: number,
) {
  const editing = action === 'update' || action === 'cancel'
  if (
    !['book', 'wait', 'update', 'cancel'].includes(action) ||
    !Number.isSafeInteger(id) ||
    id < 1 ||
    id > 2147483647 ||
    (editing ? !isKey(key) : !isKey(code))
  )
    return { status: 400 }
  if (
    action !== 'cancel' &&
    (!Number.isInteger(portions) ||
      portions < 1 ||
      portions > 10 ||
      c?.accepted !== true ||
      !name(c.firstName) ||
      !name(c.lastName) ||
      !text(c.email, 254) ||
      !/^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>"]+$/.test(c.email) ||
      !text(c.phone, 32) ||
      (c.phone &&
        (!/^\+?[0-9 ()/.-]+$/.test(c.phone) || !/^\d{6,15}$/.test(c.phone.replace(/\D/g, '')))) ||
      !valid(c.details, portions))
  )
    return { status: 400 }
  let committed = false
  const db = await pool.connect()
  try {
    await db.query('BEGIN ISOLATION LEVEL READ COMMITTED')
    const {
      rows: [e],
    } = await db.query('SELECT * FROM ramadan_events WHERE id=$1 FOR UPDATE', [id])
    if (!e?.published || !e.capacity || e.start <= new Date()) return { status: 409, remaining: 0 }
    const {
      rows: [old],
    } = await db.query(
      'SELECT * FROM iftar_bookings WHERE event_id=$1 AND ' +
        (editing ? 'manage_key=$2' : 'code=$2') +
        ' FOR UPDATE',
      [id, editing ? key : code],
    )
    if (
      editing &&
      (!old ||
        old.revision !== revision ||
        old.state === 'cancelled' ||
        (e.change_until && e.change_until <= new Date()))
    )
      return { status: 409, reason: 'stale' }
    if (action === 'cancel') {
      await db.query(
        "UPDATE iftar_bookings SET state='cancelled',details=null,revision=revision+1,updated_at=now() WHERE id=$1",
        [old.id],
      )
      await db.query('COMMIT')
      committed = true
      return { status: 200, state: 'cancelled' }
    }
    const {
      rows: [total],
    } = await db.query(
      "SELECT coalesce(sum(portions),0) AS used FROM iftar_bookings WHERE event_id=$1 AND state='confirmed'",
      [id],
    )
    const credit = old?.state === 'confirmed' ? Number(old.portions) : 0
    const free = Math.max(0, Number(e.capacity) - Number(total.used))
    if (!editing && old)
      return {
        status: old.state !== 'cancelled' && Number(old.portions) === portions ? 200 : 409,
        remaining: free,
        state: old.state,
        thankYouMessage: old.state === 'confirmed' ? e.thank_you_message?.trim() : undefined,
      }
    const waiting = action === 'wait'
    if (
      (e.closed && (!credit || portions > credit)) ||
      (waiting ? !e.waitlist || free >= portions : portions > credit + free)
    )
      return { status: 409, remaining: free + credit }
    if (editing && old.email !== c.email) return { status: 400 }
    const email = c.email.toLowerCase()
    const dup = await db.query(
      "SELECT id FROM iftar_bookings WHERE event_id=$1 AND lower(email)=$2 AND state!='cancelled' AND id<>$3",
      [id, email, old?.id ?? 0],
    )
    if (dup.rowCount) return { status: 409, reason: 'duplicate' }
    const state = waiting ? 'waiting' : 'confirmed'
    const d = c.details
    const details = {
      address: d.address,
      source: d.source,
      food: d.food,
      allergy: d.allergy,
      allergens: d.allergens,
      health: d.allergy === 'ja',
      wish: d.wish,
      note: d.note,
      photo: d.photo,
      guests: d.guests.map(({ name, age }) => ({ name, age })),
    }
    const values = [
      portions,
      c.firstName.trim(),
      c.lastName.trim(),
      email,
      c.phone || null,
      details,
      state,
    ]
    let editKey: string | undefined
    if (editing) {
      await db.query(
        'UPDATE iftar_bookings SET portions=$1,first_name=$2,last_name=$3,email=$4,phone=$5,details=$6,state=$7,revision=revision+1,updated_at=now(),contact_accepted_at=now(),confirmation_sent_at=null,mail_after=null WHERE id=$8',
        [...values, old.id],
      )
    } else {
      const inserted = await db.query(
        'INSERT INTO iftar_bookings(portions,first_name,last_name,email,phone,details,state,event_id,code,contact_accepted_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,now()) RETURNING manage_key',
        [...values, id, code],
      )
      if (!waiting) editKey = inserted.rows[0].manage_key
    }
    if (e.notify_on_booking && !waiting && !credit) {
      await db.query('UPDATE iftar_bookings SET admin_mail_after=now() WHERE code=$1', [code])
    }
    await db.query('COMMIT')
    committed = true
    return {
      status: editing ? 200 : 201,
      editKey,
      revision: editing ? old.revision + 1 : 1,
      changeUntil: e.change_until,
      state,
      thankYouMessage: !waiting && !credit ? e.thank_you_message?.trim() : undefined,
      remaining: Math.max(0, free + credit - (waiting ? 0 : portions)),
    }
  } finally {
    try {
      if (!committed) await db.query('ROLLBACK')
    } finally {
      db.release()
    }
  }
}
