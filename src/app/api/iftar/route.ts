import { deliver } from '@/lib/iftar-mail'
import { getPayload } from '@/lib/payload'
import { reserve, isKey } from '@/lib/iftar'
import { SITE_URL } from '@/lib/site'

export async function POST(request: Request) {
  if (
    request.headers.get('origin') !== SITE_URL ||
    request.headers.get('content-type') !== 'application/json'
  )
    return new Response(null, { status: 403 })
  const b = await request.json().catch(() => null)
  if (!b) return new Response(null, { status: 400 })
  const payload = await getPayload()
  const headers = { 'Cache-Control': 'private, no-store' }
  try {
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
  } catch {
    return new Response(null, { status: 503 })
  }
}
