import { association } from './legal'
import { iftarOrigin } from './iftar-origin'
import type { Payload } from 'payload'
import { sendMailjetEmail } from './mailjet'
import { SITE_NAME, SITE_URL, SITE_CONTACT } from './site'

// PostgreSQL is the durable queue. Re-evaluate the event date and capacity on every pass.
const due = `SELECT b.*, e.title,e.location,e.start,e.description,e.change_until,
 CASE WHEN b.confirmation_sent_at IS NULL THEN 'confirmation_sent_at'
 WHEN b.state='waiting' AND e.waitlist AND NOT e.closed AND b.vacancy_sent IS NULL
 AND (e.change_until IS NULL OR e.change_until>now())
 AND b.portions <= e.capacity-(SELECT COALESCE(sum(portions),0) FROM iftar_bookings WHERE state='confirmed' AND event_id=e.id) THEN 'vacancy_sent'
 WHEN b.state='confirmed' AND b.three_sent IS DISTINCT FROM e.start AND
 (e.start AT TIME ZONE 'Europe/Berlin')::date-(now() AT TIME ZONE 'Europe/Berlin')::date=3
 AND (now() AT TIME ZONE 'Europe/Berlin')::time >= '09:00' THEN 'three_sent'
 WHEN b.state='confirmed' AND b.one_sent IS DISTINCT FROM e.start AND
 (e.start AT TIME ZONE 'Europe/Berlin')::date-(now() AT TIME ZONE 'Europe/Berlin')::date=1
 AND (now() AT TIME ZONE 'Europe/Berlin')::time >= '09:00' THEN 'one_sent'
 END AS kind
 FROM iftar_bookings b JOIN ramadan_events e ON e.id=b.event_id
 WHERE e.published AND e.start>now() AND b.contact_accepted_at IS NOT NULL AND b.email IS NOT NULL
 AND b.state!='cancelled' AND (b.mail_after IS NULL OR b.mail_after<=now())`

export async function deliver(payload: Payload, code: string) {
  const pool = payload.db.pool
  try {
    const {
      rows: [ticket],
    } = await pool.query(
      `WITH due AS (${due} AND b.code=$1)
 UPDATE iftar_bookings b SET mail_after=now()+interval '10 minutes' FROM due
 WHERE b.id=due.id AND b.revision=due.revision AND due.kind IS NOT NULL
 AND (b.mail_after IS NULL OR b.mail_after<=now()) RETURNING due.*`,
      [code],
    )
    if (!ticket) return false
    const kind = ticket.kind
    const subject =
      kind === 'vacancy_sent'
        ? 'Plätze sind frei – bitte Teilnahme bestätigen'
        : kind === 'three_sent'
          ? 'In drei Tagen ist unser Iftarabend!'
          : kind === 'one_sent'
            ? 'Bis morgen beim Iftarabend!'
            : ticket.state === 'waiting'
              ? 'Ihr Platz auf der Warteliste'
              : 'Ihre Anmeldung zum Iftar ist bestätigt'
    const when = new Intl.DateTimeFormat('de-DE', {
      dateStyle: 'full',
      timeStyle: 'short',
      timeZone: 'Europe/Berlin',
    })
    const text = [
      'Guten Tag ' + ticket.first_name + ',',
      subject,
      ticket.state === 'waiting'
        ? 'Es ist noch kein Platz reserviert. Nutzen Sie den Link, um bei Verfügbarkeit verbindlich zu buchen.'
        : 'Wir freuen uns auf die Begegnung mit Ihnen!',
      ticket.title,
      when.format(ticket.start) + ' Uhr (Ortszeit Rüsselsheim)',
      ticket.location,
      ticket.description,
      'Personen einschließlich Kinder: ' + ticket.portions,
      'Buchungscode: ' + ticket.code,
      'Anmeldung verwalten, Personenzahl ändern oder stornieren:\n' +
        iftarOrigin(SITE_URL) +
        '/ramadan/anmeldung#' +
        ticket.manage_key,
      'Änderungen bis ' +
        when.format(
          ticket.change_until && ticket.change_until < ticket.start ? ticket.change_until : ticket.start,
        ) +
        ' Uhr. Bitte geben Sie den persönlichen Link nicht weiter.',
      SITE_NAME,
    ]
      .filter(Boolean)
      .join('\n\n')
    await send(payload, ticket.email, subject, text)
    const mark =
      kind === 'three_sent'
        ? 'three_sent=$3'
        : kind === 'one_sent'
          ? 'one_sent=$3'
          : kind === 'vacancy_sent'
            ? 'vacancy_sent=now()'
            : 'confirmation_sent_at=now()'
    await pool.query(
      'UPDATE iftar_bookings SET mail_after=null,' + mark + ' WHERE code=$1 AND revision=$2',
      mark.includes('$3') ? [code, ticket.revision, ticket.start] : [code, ticket.revision],
    )
    return true
  } catch {
    payload.logger.warn('Iftar mail failed. Retry scheduled.')
    return false
  }
}

async function send(payload: Payload, to: string, subject: string, text: string) {
  const { MAILJET_API_KEY: apiKey, MAILJET_API_SECRET: apiSecret } = process.env
  if (apiKey && apiSecret) {
    await sendMailjetEmail({
      apiKey,
      apiSecret,
      fromAddress: process.env.SMTP_FROM_ADDRESS || 'info@mosaik-ruesselsheim.de',
      fromName: process.env.SMTP_FROM_NAME || SITE_NAME,
      replyTo: process.env.SMTP_TO_ADDRESS || SITE_CONTACT.email,
      replyToName: SITE_NAME,
      to,
      subject,
      text,
    })
  } else if (process.env.SMTP_HOST) {
    await payload.sendEmail({ to, subject, text })
  } else throw new Error('Mail service unavailable')
}

export async function notifyOrganizers(payload: Payload) {
  const pool = payload.db.pool
  const { rows } = await pool.query(`
    SELECT id FROM iftar_bookings WHERE admin_mail_after <= now()
    ORDER BY admin_mail_after LIMIT 100`)
  for (const row of rows) {
    try {
      const {
        rows: [ticket],
      } = await pool.query(
        `
        UPDATE iftar_bookings b SET admin_mail_after = CASE
          WHEN e.notify_on_booking AND e.published AND e.start>now() AND b.state='confirmed'
          THEN now()+interval '10 minutes' ELSE NULL END
        FROM ramadan_events e WHERE b.id=$1 AND e.id=b.event_id AND b.admin_mail_after<=now()
        RETURNING b.admin_mail_after,b.portions,e.title,e.start,b.event_id`,
        [row.id],
      )
      if (!ticket?.admin_mail_after) continue
      const to = process.env.SMTP_TO_ADDRESS || (await association()).email
      const when = ticket.start.toLocaleString('de-DE', {
        timeZone: 'Europe/Berlin',
        dateStyle: 'full',
        timeStyle: 'short',
      })
      await send(
        payload,
        to,
        'Neue Iftar-Anmeldung',
        [
          'Eine neue Anmeldung wurde bestätigt.',
          ticket.title,
          when + ' Uhr',
          'Personen: ' + ticket.portions,
          iftarOrigin(SITE_URL) + '/ramadan/team?event=' + ticket.event_id,
        ].join('\n\n'),
      )
      await pool.query('UPDATE iftar_bookings SET admin_mail_after=NULL WHERE id=$1', [row.id])
    } catch {
      payload.logger.warn('Iftar organizer notification failed. Retry scheduled.')
    }
  }
}

export async function sendDue(payload: Payload) {
  await notifyOrganizers(payload)
  const { rows } = await payload.db.pool.query(
    `SELECT code FROM (${due}) q WHERE kind IS NOT NULL ORDER BY created_at LIMIT 100`,
  )
  for (let i = 0; i < rows.length; i += 4)
    await Promise.all(rows.slice(i, i + 4).map((r) => deliver(payload, r.code)))
}
