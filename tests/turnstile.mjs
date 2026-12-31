import test from 'node:test'
import assert from 'node:assert/strict'
import { verifyIftar } from '../src/lib/turnstile.ts'

test('Turnstile requires matching hostname, action and success', async (t) => {
  const origin = 'https://mosaik-russelsheim.de'
  const check = () => verifyIftar('token', origin)
  process.env.TURNSTILE_SITE_KEY = 'site'
  process.env.TURNSTILE_SECRET_KEY = ''
  await assert.rejects(check)
  process.env.TURNSTILE_SECRET_KEY = 'secret'
  assert.equal(await verifyIftar(undefined, origin), false)
  const result = { success: true, hostname: 'mosaik-russelsheim.de', action: 'iftar' }
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, 'https://challenges.cloudflare.com/turnstile/v0/siteverify')
    assert.equal(options.body.get('response'), 'token')
    assert.equal(options.body.get('secret'), 'secret')
    return Response.json(result)
  })
  assert.equal(await check(), true)
  assert.equal(await verifyIftar('token', 'https://other.example'), false)
  result.action = 'contact'
  assert.equal(await check(), false)
  result.action = 'iftar'
  result.success = false
  assert.equal(await check(), false)
})
