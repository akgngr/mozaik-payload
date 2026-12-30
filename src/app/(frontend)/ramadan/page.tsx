import { Container } from '@/components/Container'
import { MosaicPattern } from '@/components/MosaicPattern'
import { RichText } from '@/components/RichText'
import { IftarForm } from '@/components/IftarForm'
import { getPayload } from '@/lib/payload'

export const dynamic = 'force-dynamic'
export const metadata = {
  title: 'Ramadan in Rüsselsheim',
  description: 'Gemeinsam Iftar feiern, Tagesimpulse lesen und Bilder aus dem Ramadan entdecken.',
  alternates: { canonical: '/ramadan' },
}

const date = (value: string, time = false) =>
  new Date(value).toLocaleString('de-DE', {
    timeZone: 'Europe/Berlin',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    ...(time ? { hour: '2-digit', minute: '2-digit' } : {}),
  })

export default async function RamadanPage() {
  const payload = await getPayload()
  const now = new Date().toISOString()
  const published = { published: { equals: true } }
  const [days, events, gallery, totals] = await Promise.all([
    payload.find({
      collection: 'ramadan-days',
      sort: '-publishAt',
      limit: 30,
      where: { ...published, publishAt: { less_than_equal: now } },
    }),
    payload.find({
      collection: 'ramadan-events',
      sort: 'start',
      pagination: false,
      where: { ...published, start: { greater_than: now } },
    }),
    payload.find({
      collection: 'ramadan-gallery',
      sort: '-createdAt',
      pagination: false,
      depth: 1,
      where: { ...published, 'event.published': { equals: true } },
    }),
    payload.db.pool.query(
      'SELECT event_id, sum(portions)::int AS used FROM iftar_bookings GROUP BY event_id',
    ),
  ])
  const used = new Map<number, number>(totals.rows.map((row) => [row.event_id, row.used]))
  const heading = 'font-display text-4xl font-bold text-ocean-900 mb-7'
  return (
    <>
      <section className="relative overflow-hidden bg-gradient-to-br from-brand-950 to-brand-600 text-white">
        <MosaicPattern className="pointer-events-none absolute -left-20 -top-20 w-96 opacity-10" />
        <Container className="relative grid items-center md:grid-cols-2">
          <div className="py-12 lg:py-20">
            <p className="text-sm font-bold uppercase tracking-[.2em] text-citrus-300">
              Mosaik · Rüsselsheim
            </p>
            <h1 className="my-4 font-display text-6xl font-bold !text-white lg:text-8xl">Ramadan</h1>
            <p className="max-w-md text-xl leading-relaxed">
              Gemeinsam fastenbrechen, Geschichten teilen und Menschen aus der Nachbarschaft
              kennenlernen.
            </p>
            <a
              className="mt-7 inline-flex rounded-full bg-citrus-400 px-6 py-3 font-bold text-brand-950 hover:bg-citrus-300"
              href="#programm"
            >
              Programm &amp; Iftar ↓
            </a>
          </div>
          <img
            src="/ramadan.svg"
            width="640"
            height="410"
            alt=""
            className="w-full self-end justify-self-center max-md:-mt-12 max-md:max-w-xs"
          />
        </Container>
      </section>
      <nav aria-label="Ramadan" className="border-b border-cream-dark bg-white">
        <Container className="flex flex-wrap gap-x-7 gap-y-2 py-5 font-bold text-brand-600">
          <a href="#impuls">Tagesimpuls</a>
          <a href="#programm">Termine &amp; Anmeldung</a>
          <a href="#galerie">Fotos &amp; Videos</a>
        </Container>
      </nav>
      <Container className="py-16">
        <h2 id="impuls" className={heading}>
          Tagesimpuls
        </h2>
        {!days.totalDocs && (
          <p>Hier erscheinen im Ramadan täglich ein Koranvers, ein Hadith und ein Artikel.</p>
        )}
        {days.docs.map((day, i) => (
          <details key={day.id} open={i === 0} className="border-t border-ocean-100 py-5">
            <summary className="cursor-pointer text-xl font-bold text-brand-700">
              Tag {day.day} · {date(day.publishAt)} — {day.title}
            </summary>
            <div className="my-7 grid gap-5 md:grid-cols-2">
              {[day.verse, day.hadith].map((text, j) => (
                <blockquote
                  key={j}
                  className={
                    'rounded-3xl p-7 text-lg whitespace-pre-line ' + (j ? 'bg-citrus-50' : 'bg-brand-50')
                  }
                >
                  <strong className="mb-3 block text-sm uppercase tracking-widest">
                    {j ? 'Hadith' : 'Koranvers'}
                  </strong>
                  {text}
                </blockquote>
              ))}
            </div>
            <div className="max-w-3xl">
              <RichText data={day.article} />
            </div>
          </details>
        ))}
      </Container>
      <section className="bg-brand-50 py-16">
        <Container>
          <h2 id="programm" className={heading}>
            Programm &amp; Iftar
          </h2>
          {!events.totalDocs && (
            <p>Neue Termine und die Anmeldung zum Fastenbrechen geben wir hier bekannt.</p>
          )}
          {events.docs.map((e) => (
            <article
              key={e.id}
              className="mb-5 grid gap-6 rounded-3xl bg-white p-6 shadow-sm lg:grid-cols-[1fr_24rem] lg:p-9"
            >
              <div>
                <time className="font-bold text-brand-600" dateTime={e.start}>
                  {date(e.start, true)} Uhr
                </time>
                <h3 className="my-2 font-display text-3xl font-bold">{e.title}</h3>
                <strong>{e.location}</strong>
                <p className="mt-3 whitespace-pre-line">{e.description}</p>
              </div>
              {e.capacity &&
                (e.closed ? (
                  <strong>Anmeldung geschlossen</strong>
                ) : (
                  <IftarForm
                    id={e.id}
                    capacity={e.capacity}
                    free={Math.max(0, e.capacity - (used.get(e.id) ?? 0))}
                  />
                ))}
            </article>
          ))}
        </Container>
      </section>
      <Container className="py-16">
        <h2 id="galerie" className={heading}>
          Fotos &amp; Videos
        </h2>
        {!gallery.totalDocs && <p>Nach den Veranstaltungen teilen wir hier ausgewählte Aufnahmen.</p>}
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {gallery.docs.map(
            ({ id, title, file, event }) =>
              typeof file === 'object' &&
              file?.url &&
              typeof event === 'object' &&
              event?.published && (
                <figure key={id}>
                  {file.mimeType?.startsWith('video/') ? (
                    <video
                      className="w-full rounded-2xl"
                      controls
                      preload="none"
                      aria-label={title}
                      src={file.url}
                    />
                  ) : (
                    <a href={file.url}>
                      <img
                        className="w-full rounded-2xl"
                        loading="lazy"
                        src={file.sizes?.card?.url || file.url}
                        alt={file.alt}
                      />
                    </a>
                  )}
                  <figcaption className="mt-3">
                    <strong>{event.title}</strong> · {title}
                  </figcaption>
                </figure>
              ),
          )}
        </div>
      </Container>
    </>
  )
}
