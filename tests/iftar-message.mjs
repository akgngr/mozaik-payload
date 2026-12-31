import test from 'node:test'
import assert from 'node:assert/strict'
import { iftarMessage } from '../src/lib/iftar-message.ts'

const ticket = {
  first_name: 'Elif',
  title: 'Dialog-Iftar',
  location: 'Mörfelden-Walldorf',
  start: new Date('2027-02-12T16:00:00Z'),
  change_until: null,
  description: 'Einlass ab 16:45 Uhr.\nWir freuen uns auf Sie!',
  state: 'confirmed',
  portions: 3,
  code: '12345678-1234-1234-1234-123456789012',
  manage_key: 'example',
  kind: 'confirmation_sent_at',
}
const message = (extra = {}) =>
  iftarMessage({ ...ticket, ...extra }, 'https://example.invalid', 'Mosaik Dialog und Kultur e.V.')
test('Iftar mail includes Berlin time, private link and group size in both formats', () => {
  const { html, text } = message({ first_name: '<img>', description: 'A&B' })
  assert.ok(html.includes('&lt;img&gt;') && html.includes('A&amp;B'))
  for (const body of [html, text]) {
    for (const item of ['17:00 Uhr', '3 Personen', '/ramadan/anmeldung#example', ticket.code])
      assert.ok(body.includes(item))
  }
})
test('Reminders, waiting and vacancy use distinct messages', () => {
  assert.match(message({ kind: 'three_sent' }).subject, /drei Tagen/)
  assert.match(message({ kind: 'one_sent' }).subject, /morgen/)
  assert.match(message({ state: 'waiting' }).text, /keine Plätze reserviert/)
  assert.match(message({ state: 'waiting', kind: 'vacancy_sent' }).text, /gerade Plätze frei/)
})
