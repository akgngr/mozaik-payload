import test from 'node:test'
import assert from 'node:assert/strict'
import { acceptsIftarRequest, iftarOrigin } from '../src/lib/iftar-origin.ts'

test('Iftar accepts the official website with legacy configuration and rejects other origins', () => {
  const site = 'https://mosaik-ruesselsheim.de/'
  const url = 'https://mosaik-russelsheim.de'
  const check = (origin, type = 'application/json') =>
    acceptsIftarRequest(new Headers({ origin, 'content-type': type }), site)
  assert.equal(iftarOrigin(site), url)
  assert.ok(check(url))
  assert.ok(check('https://www.mosaik-russelsheim.de', 'application/json; charset=utf-8'))
  assert.ok(!check(url + '.example.org'))
  assert.ok(!check('null'))
  assert.ok(!check(url, 'text/plain'))
})
