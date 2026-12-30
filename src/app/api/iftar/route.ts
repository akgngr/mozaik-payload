import { getPayload } from '@/lib/payload'
import { reserve } from '@/lib/iftar'
import { SITE_URL } from '@/lib/site'

export async function POST(request: Request) {
  if (
    request.headers.get('origin') !== SITE_URL ||
    request.headers.get('content-type') !== 'application/json'
  ) {
    return new Response(null, { status: 403 })
  }
  const body = await request.json().catch(() => null)
  if (!body) return new Response(null, { status: 400 })
  try {
    const payload = await getPayload()
    const result = await reserve(payload.db.pool, body.id, body.portions, body.code, body.contact)
    return Response.json(result, { status: result.status, headers: { 'Cache-Control': 'no-store' } })
  } catch {
    return new Response(null, { status: 503 })
  }
}
