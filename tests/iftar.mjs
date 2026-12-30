import test from 'node:test'
import assert from 'node:assert/strict'
import pg from 'pg'
import { reserve as book } from '../src/lib/iftar.ts'

const contact = {
  firstName: 'Ömer',
  lastName: 'Şen',
  email: 'test@example.invalid',
  phone: '+49 123 456789',
}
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
        { ...contact, email: 'bad' },
        { ...contact, firstName: ' ' },
        { ...contact, phone: 'bad' },
      ]) {
        assert.equal((await book(pool, id, 1, crypto.randomUUID(), bad)).status, 400)
      }
      const groups = await Promise.all(
        Array.from({ length: 25 }, () => reserve(pool, id, 2, crypto.randomUUID())),
      )
      assert.equal(groups.filter((g) => g.status === 201).length, 2)
      assert.equal(groups.filter((g) => g.status === 409).length, 23)
      const code = crypto.randomUUID()
      assert.equal((await reserve(pool, id, 1, code)).remaining, 0)
      assert.equal((await reserve(pool, id, 1, code)).status, 200)
      const stored = await pool.query(
        'SELECT first_name AS "firstName",last_name AS "lastName",email,phone FROM iftar_bookings WHERE code=$1',
        [code],
      )
      assert.deepEqual(stored.rows, [contact])
      assert.equal((await reserve(pool, id, 1, crypto.randomUUID())).status, 409)
      assert.equal(
        (
          await pool.query('SELECT sum(portions)::int AS count FROM iftar_bookings WHERE event_id=$1', [
            id,
          ])
        ).rows[0].count,
        5,
      )
      await pool.query('UPDATE ramadan_events SET closed=true, capacity=10 WHERE id=$1', [id])
      assert.equal((await reserve(pool, id, 1, crypto.randomUUID())).status, 409)
    } finally {
      await pool.query('DELETE FROM iftar_bookings WHERE event_id=$1', [id])
      await pool.query('DELETE FROM ramadan_events WHERE id=$1', [id])
    }
  },
)
