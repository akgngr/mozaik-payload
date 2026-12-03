import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getPayload } from '@/lib/payload'
import { SITE_URL, SITE_NAME, SITE_LOCALE } from '@/lib/site'
import { eventSchema, breadcrumbSchema, jsonLdGraph } from '@/lib/seo'
import { Container } from '@/components/Container'
import { PageHero } from '@/components/PageHero'
import { EventCalendarButtons } from '@/components/EventCalendarButtons'
import { ClockIcon, PinIcon } from '@/components/icons'
import type { Event as EventType, Media } from '@/payload-types'

type Args = { params: Promise<{ slug: string }> }

export const dynamic = 'force-dynamic'

const categoryLabels: Record<string, string> = {
  education: 'Sprache & Bildung',
  culture: 'Kultur & Fest',
  youth: 'Jugend & Familie',
  dialog: 'Dialog & Treffpunkt',
  workshop: 'Workshop & Kurs',
}

async function getEvent(slugOrId: string): Promise<EventType | null> {
  try {
    const payload = await getPayload()
    const bySlug = await payload.find({
      collection: 'events',
      where: { slug: { equals: slugOrId } },
      limit: 1,
    })
    if (bySlug.docs[0]) return bySlug.docs[0]

    if (/^\d+$/.test(slugOrId)) {
      const byId = await payload.find({
        collection: 'events',
        where: { id: { equals: Number(slugOrId) } },
        limit: 1,
      })
      if (byId.docs[0]) return byId.docs[0]
    }

    return null
  } catch {
    return null
  }
}

export async function generateMetadata({ params }: Args): Promise<Metadata> {
  const { slug } = await params
  const event = await getEvent(slug)
  if (!event) return {}

  const image =
    typeof event.image === 'object' && event.image !== null ? (event.image as Media) : null
  const title = event.title
  const description = event.excerpt || undefined
  const canonical = `/aktivitaet/${event.slug || event.id}`

  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      type: 'website',
      locale: SITE_LOCALE,
      url: `${SITE_URL}${canonical}`,
      siteName: SITE_NAME,
      title,
      ...(description ? { description } : {}),
      ...(image?.url ? { images: [{ url: image.url }] } : {}),
    },
    twitter: {
      card: 'summary_large_image',
      title,
      ...(description ? { description } : {}),
    },
  }
}

export default async function EventDetailPage({ params }: Args) {
  const { slug } = await params
  const event = await getEvent(slug)
  if (!event) notFound()

  const image =
    typeof event.image === 'object' && event.image !== null ? (event.image as Media) : null
  const imageUrl = image?.sizes?.hero?.url || image?.url || null
  const categoryLabel = categoryLabels[event.category || 'workshop'] || 'Veranstaltung'

  const startDate = new Date(event.eventDate)
  const formattedDate = startDate.toLocaleDateString('de-DE', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
  const formattedTime = startDate.toLocaleTimeString('de-DE', {
    hour: '2-digit',
    minute: '2-digit',
  })

  const endDate = event.endDate ? new Date(event.endDate) : null
  const formattedEndTime = endDate
    ? endDate.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })
    : null

  const schema = eventSchema({
    title: event.title,
    description: event.excerpt || undefined,
    startDate: event.eventDate,
    endDate: event.endDate || undefined,
    location: event.location || undefined,
    imageUrl: image?.url || undefined,
  })

  const breadcrumbs = breadcrumbSchema([
    { name: 'Startseite', path: '/' },
    { name: 'Aktivitäten', path: '/aktivitaet' },
    { name: event.title, path: `/aktivitaet/${event.slug || event.id}` },
  ])

  const jsonLd = jsonLdGraph(breadcrumbs, schema)

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <PageHero eyebrow={categoryLabel} title={event.title} subtitle={event.excerpt || undefined} />

      <section className="section">
        <Container className="max-w-4xl space-y-8">
          {imageUrl && (
            <div className="overflow-hidden rounded-3xl border border-ocean-100 shadow-lg">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={imageUrl}
                alt={image?.alt?.trim() ? image.alt : event.title}
                className="max-h-[480px] w-full object-cover"
              />
            </div>
          )}

          <div className="rounded-3xl border border-ocean-100 bg-white p-6 sm:p-8 shadow-sm space-y-6">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-ocean-100/80 px-3 py-1 text-xs font-extrabold text-ocean-800">
                {categoryLabel}
              </span>
              {event.isHighlight && (
                <span className="rounded-full bg-citrus-300 px-3 py-1 text-xs font-extrabold text-ocean-900">
                  ★ Highlight
                </span>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2 border-y border-ocean-100 py-5 text-sm text-ocean-800">
              <div className="flex items-start gap-3">
                <ClockIcon className="mt-0.5 h-5 w-5 shrink-0 text-brand-500" />
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-ocean-500">
                    Datum &amp; Uhrzeit
                  </p>
                  <p className="font-semibold">
                    {formattedDate}
                  </p>
                  <p className="text-ocean-600">
                    {formattedTime} Uhr{formattedEndTime ? ` – ${formattedEndTime} Uhr` : ''}
                  </p>
                </div>
              </div>

              {event.location && (
                <div className="flex items-start gap-3">
                  <PinIcon className="mt-0.5 h-5 w-5 shrink-0 text-salmon-500" />
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-ocean-500">
                      Veranstaltungsort
                    </p>
                    <p className="font-semibold">{event.location}</p>
                  </div>
                </div>
              )}
            </div>

            {event.excerpt && (
              <div className="prose prose-ocean max-w-none text-ocean-800 leading-relaxed whitespace-pre-line">
                {event.excerpt}
              </div>
            )}

            <EventCalendarButtons
              event={{
                title: event.title,
                description: event.excerpt || undefined,
                location: event.location || undefined,
                startDate: event.eventDate,
                endDate: event.endDate || undefined,
              }}
            />
          </div>

          <div>
            <Link
              href="/aktivitaet"
              className="inline-flex items-center gap-2 rounded-full border border-ocean-200 bg-white px-5 py-2.5 text-xs font-bold text-ocean-800 shadow-sm transition-all hover:border-brand-500 hover:text-brand-600"
            >
              ← Alle Aktivitäten anzeigen
            </Link>
          </div>
        </Container>
      </section>
    </>
  )
}
