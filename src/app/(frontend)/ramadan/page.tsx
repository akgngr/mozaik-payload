import { getPayload } from '@/lib/payload'
import { Impulses } from '@/components/Impulses'
import { IftarForm } from '@/components/IftarForm'
import { RichText } from '@/components/RichText'
export const dynamic = 'force-dynamic'
export const metadata = { title: 'Ramadan in Rüsselsheim', alternates: { canonical: '/ramadan' } }
export default async function Ramadan() {
  const payload = await getPayload()
  const day = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Berlin' }).format(new Date())
  const { rows: events } = await payload.db.pool
    .query(`SELECT e.id,e.title,e.location,e.start,e.description,e.capacity,e.closed,e.waitlist,e.ramadan_start::text,
 GREATEST(0,e.capacity-(SELECT coalesce(sum(portions),0) FROM iftar_bookings WHERE event_id=e.id AND state='confirmed'))::int free
 FROM ramadan_events e WHERE published AND start>now() AND capacity>0 ORDER BY start,id`)
  const start =
    events[0]?.ramadan_start ??
    (
      await payload.db.pool.query(
        'SELECT ramadan_start::text FROM ramadan_events WHERE published AND ramadan_start BETWEEN $1::date - 28 AND $1::date ORDER BY ramadan_start DESC LIMIT 1',
        [day],
      )
    ).rows[0]?.ramadan_start
  const initial = start ? Math.min(28, Math.max(0, (Date.parse(day) - Date.parse(start)) / 86400000)) : 0
  const days = await payload.find({
    collection: 'ramadan-days',
    sort: '-publishAt',
    limit: 29,
    where: { published: { equals: true }, publishAt: { less_than_equal: new Date().toISOString() } },
  })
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
            <a
              href="#anmeldung"
              className="inline-block rounded-full bg-[#f5ce89] px-6 py-3 font-bold text-[#103e45]"
            >
              Zum Iftar anmelden ↓
            </a>
          </div>
        </div>
      </div>
      <div className="mx-auto max-w-[1220px] px-3 md:px-6">
        <Impulses initial={initial} />
        <div id="anmeldung">
          {events.length ? (
            <IftarForm events={JSON.parse(JSON.stringify(events))} />
          ) : (
            <p className="rounded-2xl bg-white p-8 text-center">
              Die Anmeldung ist derzeit geschlossen. Bitte wenden Sie sich an die Person, die Sie
              eingeladen hat.
            </p>
          )}
        </div>
        {days.docs.map((d) => (
          <details key={d.id} className="mt-6 rounded-xl bg-white p-6">
            <summary className="cursor-pointer text-xl font-bold">
              Tag {d.day} · {d.title}
            </summary>
            <p className="my-4">{d.verse}</p>
            <p className="mb-4">{d.hadith}</p>
            <RichText data={d.article} />
          </details>
        ))}
      </div>
    </div>
  )
}
