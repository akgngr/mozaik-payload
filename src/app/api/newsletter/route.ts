import { EncryptJWT, jwtDecrypt } from 'jose'
import { createSecretKey, createHash } from 'node:crypto'
import { getPayload } from '@/lib/payload'
import { SITE_URL } from '@/lib/site'

const sent = new Map<string, number>()
const accepted = () =>
  Response.json({
    message: 'Bitte prüfen Sie Ihr Postfach und bestätigen Sie Ihre Auswahl innerhalb von 24 Stunden.',
  })
const failed = (status: number) =>
  Response.json(
    { error: 'Bitte versuchen Sie es später erneut oder fordern Sie einen neuen Link an.' },
    { status },
  )

export async function POST(req: Request) {
  if (req.headers.get('origin') !== SITE_URL || req.headers.get('content-type') !== 'application/json')
    return failed(403)
  const data = await req.json().catch(() => null)
  if (!data || !process.env.PAYLOAD_SECRET) return failed(400)
  const key = createSecretKey(
    createHash('sha256')
      .update('newsletter-v1:' + process.env.PAYLOAD_SECRET)
      .digest(),
  )
  const payload = await getPayload()
  if (typeof data.token === 'string') {
    const decoded = await jwtDecrypt(data.token, key, {
      audience: 'newsletter',
      keyManagementAlgorithms: ['dir'],
      contentEncryptionAlgorithms: ['A256GCM'],
    }).catch(() => null)
    if (!decoded) return failed(400)
    const { sub, action, issued } = decoded.payload
    if (action !== data.action || !sub || typeof issued !== 'number') return failed(400)
    // An older confirmation cannot undo a later unsubscribe.
    if (action === 'subscribe') {
      await payload.db.pool.query(
        `INSERT INTO subscribers(email,status,source)
        VALUES ($1,'active','Website DOI v1 · ' || to_char(now() AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS"Z"'))
        ON CONFLICT(email) DO UPDATE SET status='active', source=EXCLUDED.source, updated_at=now()
        WHERE subscribers.updated_at < to_timestamp($2/1000.0)`,
        [sub, issued],
      )
    } else if (action === 'unsubscribe') {
      await payload.db.pool.query(
        "UPDATE subscribers SET status='unsubscribed', updated_at=now() WHERE email=$1 AND updated_at < to_timestamp($2/1000.0)",
        [sub, issued],
      )
    } else return failed(400)
    return Response.json({ message: 'Ihre Anfrage wurde verarbeitet.' })
  }
  if (!process.env.SMTP_HOST) return failed(503)
  const email = typeof data.email === 'string' ? data.email.trim().toLowerCase() : ''
  if (
    email.length > 254 ||
    !/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email) ||
    data.consent !== true
  )
    return failed(400)
  const now = Date.now()
  for (const [address, time] of sent) if (now - time > 60000) sent.delete(address)
  if (sent.has(email)) return accepted()
  if (sent.size >= 60) return failed(429)
  sent.set(email, now)
  const action = data.unsubscribe ? 'unsubscribe' : 'subscribe'
  const token = await new EncryptJWT({ action, issued: now })
    .setSubject(email)
    .setAudience('newsletter')
    .setProtectedHeader({ alg: 'dir', enc: 'A256GCM' })
    .setIssuedAt()
    .setExpirationTime('24h')
    .encrypt(key)
  const label = data.unsubscribe ? 'Abmeldung' : 'Anmeldung'
  try {
    await payload.sendEmail({
      to: email,
      subject: 'Newsletter – ' + label + ' bestätigen',
      text: `Bitte bestätigen Sie Ihre Auswahl für den Mosaik-Newsletter (${label}) innerhalb von 24 Stunden:\n${SITE_URL}/newsletter#${action}/${token}\nFalls Sie dies nicht angefordert haben, ignorieren Sie diese E-Mail.`,
    })
    return accepted()
  } catch {
    sent.delete(email)
    return failed(503)
  }
}
