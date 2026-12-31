import { verifyIftar } from '@/lib/turnstile'
import { acceptsIftarRequest } from '@/lib/iftar-origin'
import { deliver } from '@/lib/iftar-mail'
import { getPayload } from '@/lib/payload'
import { reserve, isKey } from '@/lib/iftar'
import { SITE_URL } from '@/lib/site'

export async function POST(request: Request) {
  if (!acceptsIftarRequest(request.headers, SITE_URL)) {
    return Response.json({ reason: 'origin' }, { status: 403 })
  }
  const b = await request.json().catch(() => null)
  if (!b) return new Response(null, { status: 400 })
  const headers = { 'Cache-Control': 'private, no-store' }
  if (!['view', 'update', 'cancel'].includes(b.action)) {
    try {
      if (!(await verifyIftar(b.captcha, request.headers.get('origin')!)))
        return Response.json({ reason: 'captcha' }, { status: 403, headers })
    } catch {
      return Response.json({ reason: 'captcha' }, { status: 503, headers })
    }
  }
  try {
    const payload = await getPayload()
    let code = b.code
    if (['view', 'update', 'cancel'].includes(b.action)) {
      if (!isKey(b.key)) return new Response(null, { status: 400 })
      const {
        rows: [record],
      } = await payload.db.pool.query(
        `SELECT b.event_id AS id,b.first_name AS "firstName",b.last_name AS "lastName",b.phone,b.email,b.details,b.code,b.state,b.revision,b.portions,e.title,e.location,e.start,e.closed,e.description,e.change_until,
 GREATEST(0,e.capacity-(SELECT coalesce(sum(portions),0) FROM iftar_bookings WHERE event_id=e.id AND state='confirmed'))::int AS free
 FROM iftar_bookings b JOIN ramadan_events e ON e.id=b.event_id WHERE b.manage_key=$1 AND b.state!='cancelled' AND e.published AND e.start>now()`,
        [b.key],
      )
      if (!record) return new Response(null, { status: 404 })
      if (b.action === 'view') return Response.json(record, { headers })
      code = record.code
      b.id = record.id
    }
    const result = await reserve(
      payload.db.pool,
      b.id,
      b.portions,
      code,
      b.contact,
      b.action,
      b.key,
      b.revision,
    )
    const sent =
      (result.status === 201 || (result.status === 200 && b.action === 'update')) &&
      (await deliver(payload, code))
    return Response.json({ ...result, sent }, { status: result.status, headers })
  } catch (error) {
    const ref = crypto.randomUUID().slice(0, 8)
    const code = error instanceof Error && 'code' in error ? String(error.code) : ''
    console.error('Iftar request failed', ref, /^[A-Z0-9_]{5,24}$/.test(code) ? code : 'unknown')
    return Response.json({ ref }, { status: 503, headers })
  }
}
