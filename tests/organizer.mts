import { test } from 'node:test'
import assert from 'node:assert/strict'
import pg from 'pg'
import { reserve } from '../src/lib/iftar'
import { notifyOrganizers } from '../src/lib/iftar-mail'
import type { Payload } from 'payload'

test(
  'Organizer notifications are opt-in and claimed once',
  { skip: !process.env.TEST_DATABASE_URI },
  async (t) => {
    const pool = new pg.Pool({ connectionString: process.env.TEST_DATABASE_URI })
    t.after(() => pool.end())
    delete process.env.MAILJET_API_KEY
    process.env.SMTP_HOST = 'localhost'
    process.env.SMTP_TO_ADDRESS = 'team@example.invalid'
    const sent: { to: string; text: string }[] = []
    const payload = {
      db: { pool },
      sendEmail: (m: (typeof sent)[number]) => sent.push(m),
      logger: console,
    } as unknown as Payload
    const {
      rows: [{ id }],
    } = await pool.query(
      "INSERT INTO ramadan_events(title,location,start,published,capacity) VALUES ('Test','Test',now()+interval '1 day',true,6) RETURNING id",
    )
    const book = (code: string) =>
      reserve(pool, id, 1, code, {
        firstName: 'Test',
        lastName: 'Guest',
        phone: '',
        email: code + '@example.invalid',
        accepted: true,
        details: {
          address: '',
          source: 'Test',
          food: 'ja',
          allergy: 'nein',
          health: false,
          allergens: '',
          wish: '',
          note: '',
          photo: false,
          guests: [],
        },
      })
    try {
      assert.equal((await book(crypto.randomUUID())).status, 201)
      await pool.query('UPDATE ramadan_events SET notify_on_booking=true WHERE id=$1', [id])
      const code = crypto.randomUUID()
      assert.equal((await book(code)).status, 201)
      assert.equal((await book(code)).status, 200)
      await Promise.all([notifyOrganizers(payload), notifyOrganizers(payload)])
      assert.equal(sent.length, 1)
      assert.equal(sent[0].to, process.env.SMTP_TO_ADDRESS)
      assert.ok(sent[0].text.includes('/ramadan/team?event=' + id))
      assert.ok(!sent[0].text.includes(code))
      assert.equal((await book(crypto.randomUUID())).status, 201)
      await pool.query('UPDATE ramadan_events SET notify_on_booking=false WHERE id=$1', [id])
      await notifyOrganizers(payload)
      assert.equal(sent.length, 1)
    } finally {
      await pool.query('DELETE FROM iftar_bookings WHERE event_id=$1', [id])
      await pool.query('DELETE FROM ramadan_events WHERE id=$1', [id])
    }
  },
)
