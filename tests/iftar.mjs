import test from 'node:test'
import assert from 'node:assert/strict'
import pg from 'pg'
import { reserve as book } from '../src/lib/iftar.ts'

const details = {
  firstName: 'Ömer',
  lastName: 'Şen',
  email: 'test@example.invalid',
  phone: '+49 123 456789',
}
const party = {
  source: 'Test',
  address: '',
  allergy: 'nein',
  food: 'nein',
  photo: true,
  allergens: '',
  wish: '',
  note: '',
  guests: [],
}
const contact = { ...details, accepted: true, details: party }
const reserve = (...args) => book(...args, contact)
test(
  'Postgres | parallel bookings, retry, input validation, closure',
  { skip: !process.env.TEST_DATABASE_URI },
  async (t) => {
    const pool = new pg.Pool({ connectionString: process.env.TEST_DATABASE_URI })
    t.after(() => pool.end())
    const {
      rows: [{ id }],
    } = await pool.query(
      "INSERT INTO ramadan_events(title,location,start,published,capacity) VALUES ('Test','Test',now()+interval '1 day',true,5) RETURNING id",
    )
    try {
      for (const n of [0, 11, -1, 1.5, '1'])
        assert.equal((await reserve(pool, id, n, crypto.randomUUID())).status, 400)
      for (const bad of [
        null,
        details,
        { ...contact, details: { ...party, allergy: '' } },
        { ...contact, details: { ...party, allergy: undefined } },
        { ...contact, details: { ...party, allergy: 'ja', health: true } },
        { ...contact, details: { ...party, allergy: 'ja', allergens: 'Milch', health: false } },
        { ...contact, details: { ...party, photo: false } },
        { ...contact, details: { ...party, photo: undefined } },
        { ...contact, accepted: false },
        { ...contact, accepted: 'true' },
        { ...contact, email: 'bad' },
        { ...contact, firstName: ' ' },
        { ...contact, phone: 'bad' },
      ]) {
        assert.equal((await book(pool, id, 1, crypto.randomUUID(), bad)).status, 400)
      }
      const message = 'Danke!\nWir freuen uns auf Sie.'
      await pool.query('UPDATE ramadan_events SET thank_you_message=$1 WHERE id=$2', [message, id])
      const groups = await Promise.all(
        Array.from({ length: 25 }, () =>
          book(pool, id, 2, crypto.randomUUID(), {
            ...contact,
            email: crypto.randomUUID() + '@example.invalid',
            details: { ...party, guests: [{ name: 'Test', age: 5 }] },
          }),
        ),
      )
      assert.equal(groups.filter((g) => g.status === 201).length, 2)
      assert.equal(groups.filter((g) => g.status === 409).length, 23)
      assert.equal(groups.find((g) => g.status === 201).thankYouMessage, message)
      const code = crypto.randomUUID()
      const created = await reserve(pool, id, 1, code)
      assert.equal(created.remaining, 0)
      assert.ok(created.editKey)
      assert.notEqual(created.editKey, code)
      const retry = await reserve(pool, id, 1, code)
      assert.equal(retry.status, 200)
      assert.equal(retry.editKey, undefined)
      assert.equal(retry.thankYouMessage, message)
      const stored = await pool.query(
        'SELECT first_name AS "firstName",last_name AS "lastName",email,phone FROM iftar_bookings WHERE code=$1 AND contact_accepted_at IS NOT NULL',
        [code],
      )
      assert.deepEqual(stored.rows, [details])
      assert.equal((await reserve(pool, id, 1, crypto.randomUUID())).status, 409)
      assert.equal(
        (
          await pool.query('SELECT sum(portions)::int AS count FROM iftar_bookings WHERE event_id=$1', [
            id,
          ])
        ).rows[0].count,
        5,
      )
      await pool.query('UPDATE ramadan_events SET waitlist=true WHERE id=$1', [id])
      const next = crypto.randomUUID()
      const guest = { ...contact, email: 'waiting@example.invalid' }
      const waiting = await book(pool, id, 1, next, guest, 'wait')
      assert.equal(waiting.state, 'waiting')
      assert.equal(waiting.thankYouMessage, undefined)
      const getKey = async (value) =>
        (await pool.query('SELECT manage_key FROM iftar_bookings WHERE code=$1', [value])).rows[0]
          .manage_key
      const key = await getKey(code)
      assert.equal(created.editKey, key)
      const other = await getKey(next)
      const claim = () => book(pool, id, 1, next, guest, 'update', other, 1)
      assert.equal((await claim()).status, 409)
      assert.equal((await book(pool, id, 1, code, contact, 'cancel', key, 1)).state, 'cancelled')
      assert.equal((await claim()).state, 'confirmed')
      assert.equal((await claim()).reason, 'stale')
      const pair = {
        ...guest,
        details: {
          ...party,
          allergy: 'ja',
          allergens: 'Milch',
          health: true,
          guests: [{ name: 'Test', age: 5 }],
        },
      }
      const grow = () => book(pool, id, 2, next, pair, 'update', other, 2)
      assert.equal((await grow()).status, 409)
      await pool.query('UPDATE ramadan_events SET capacity=6 WHERE id=$1', [id])
      assert.equal((await grow()).remaining, 0)
      assert.equal((await book(pool, id, 1, next, guest, 'update', other, 3)).remaining, 1)
      await pool.query('UPDATE ramadan_events SET closed=true, capacity=10 WHERE id=$1', [id])
      assert.equal((await reserve(pool, id, 1, crypto.randomUUID())).status, 409)
    } finally {
      await pool.query('DELETE FROM iftar_bookings WHERE event_id=$1', [id])
      await pool.query('DELETE FROM ramadan_events WHERE id=$1', [id])
    }
  },
)
