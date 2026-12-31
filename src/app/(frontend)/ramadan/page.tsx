import { IftarMusic } from '@/components/IftarMusic'
import { getPayload } from '@/lib/payload'
import { Impulses } from '@/components/Impulses'
import { IftarForm } from '@/components/IftarForm'
export const dynamic = 'force-dynamic'
export const metadata = { title: 'Ramadan in Rüsselsheim', alternates: { canonical: '/ramadan' } }
export default async function Ramadan() {
  const payload = await getPayload()
  const day = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Berlin' }).format(new Date())
  const { rows: events } = await payload.db.pool
    .query(`SELECT e.id,e.title,e.location,e.start,e.description,e.capacity,e.closed,e.waitlist,
 GREATEST(0,e.capacity-(SELECT coalesce(sum(portions),0) FROM iftar_bookings WHERE event_id=e.id AND state='confirmed'))::int free
 FROM ramadan_events e WHERE published AND start>now() AND capacity>0 ORDER BY start,id`)
  const { rows } = await payload.db.pool.query(
    `SELECT $1::date - ramadan_start AS day_index FROM ramadan_events
     WHERE published AND ramadan_start BETWEEN $1::date - 28 AND $1::date
     ORDER BY ramadan_start DESC LIMIT 1`,
    [day],
  )
  return (
    <div className="bg-[#f8f5ed] pb-16 text-[#153e42]">
      <div className="relative isolate bg-[#071226]">
        <img
          src="/iftar.png"
          alt=""
          className="absolute inset-0 -z-10 size-full object-cover object-[70%_55%]"
        />
        <div className="bg-gradient-to-r from-[#03132a]/90 via-[#03132a]/45 to-transparent">
          <div className="mx-auto max-w-[1200px] px-6 py-20 text-white md:py-28">
            <p className="text-xs font-bold uppercase tracking-[.3em] text-amber-200">
              Mosaik · Rüsselsheim
            </p>
            <h1 className="my-4 font-serif text-6xl md:text-8xl">Ramadan</h1>
            <p className="mb-7 font-serif text-2xl italic text-amber-100">Vielfalt an einem Tisch</p>
            <div className="flex flex-wrap items-center gap-3">
              <a
                href="#anmeldung"
                className="inline-block rounded-full bg-[#f5ce89] px-6 py-3 font-bold text-[#103e45]"
              >
                Zum Iftar anmelden ↓
              </a>
              <IftarMusic />
            </div>
          </div>
        </div>
      </div>
      <div className="mx-auto max-w-[1220px] px-3 md:px-6">
        <Impulses dayIndex={rows[0]?.day_index ?? 0} />
        <div id="anmeldung">
          {events.length ? (
            <IftarForm
              siteKey={process.env.TURNSTILE_SITE_KEY?.trim()}
              events={JSON.parse(JSON.stringify(events))}
            />
          ) : (
            <p className="rounded-2xl bg-white p-8 text-center">
              Die Anmeldung ist derzeit geschlossen. Bitte wenden Sie sich an die Person, die Sie
              eingeladen hat.
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
