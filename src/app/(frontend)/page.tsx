import { association } from '@/lib/legal'
import Image from 'next/image'
import Link from 'next/link'
import type { Metadata } from 'next'
import { getPayload } from '@/lib/payload'
import { Container } from '@/components/Container'
import { Card } from '@/components/Card'
import { Button } from '@/components/Button'
import { Slideshow } from '@/components/Slideshow'
import { MosaicPattern } from '@/components/MosaicPattern'
import { Animated } from '@/components/Animated'
import { HomeEventsSection } from '@/components/HomeEventsSection'
import { FaqAccordion, type FaqItem } from '@/components/FaqAccordion'
import { jsonLdGraph, faqSchema, organizationSchema, websiteSchema, resolveOgImage } from '@/lib/seo'
import { SITE_URL, SITE_NAME, SITE_DESCRIPTION, SITE_LOCALE } from '@/lib/site'
import {
  ArrowRightIcon,
  iconMap,
  HandshakeIllustIcon,
  GlobeIllustIcon,
  DialogIllustIcon,
  SproutIllustIcon,
  SolidarityIllustIcon,
  CreativityIllustIcon,
} from '@/components/icons'
import type { Media, Event as EventType } from '@/payload-types'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  let heroTitle = SITE_NAME
  let description = SITE_DESCRIPTION
  let heroImage: unknown = null

  try {
    const payload = await getPayload()
    const [home, settings] = await Promise.all([
      payload.findGlobal({ slug: 'homepage' }),
      payload.findGlobal({ slug: 'site-settings' }),
    ])
    if (home?.heroTitle) heroTitle = home.heroTitle
    if (home?.heroSubtitle) description = home.heroSubtitle
    heroImage = home?.heroImages?.[0]?.image ?? settings?.defaultSeoImage ?? null
  } catch {
    // Build time or database unreachable fallback
  }

  const title = `${heroTitle} | Bildung & Integration`
  const ogImage = resolveOgImage(heroImage, title)

  return {
    title,
    description,
    alternates: { canonical: '/' },
    openGraph: {
      type: 'website',
      locale: SITE_LOCALE,
      url: SITE_URL,
      siteName: SITE_NAME,
      title,
      description,
      images: [ogImage],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [ogImage.url],
    },
  }
}

// FAQ based on the organisation's real data (no fabricated facts)
const getFaq = (org: Awaited<ReturnType<typeof association>>): FaqItem[] => [
  {
    question: 'Was ist Mosaik Dialog und Kultur e.V.?',
    answer:
      'Mosaik Dialog und Kultur e.V. ist ein eingetragener gemeinnütziger Verein mit Sitz in Rüsselsheim. Sein Ziel ist die Förderung von Bildung, Jugendarbeit und interkulturellem Dialog.',
  },
  {
    question: 'Welche Angebote und Programme gibt es?',
    answer:
      'Der Verein bietet Sprachkurse, Nachhilfe, Sprachcafés, interkulturelle Kochabende, Familien-Kreativnachmittage, Bewerbungstrainings und Nachbarschaftsdialoge an. Das Angebot richtet sich an Kinder, Jugendliche und Erwachsene.',
  },
  {
    question: 'Wo ist der Verein tätig?',
    answer:
      'Der Standort ist in der Bahnhofstraße 20 in 65428 Rüsselsheim. Der Wirkungskreis umfasst den Kreis Groß-Gerau und den Main-Taunus-Kreis.',
  },
  {
    question: 'Wann ist das Büro geöffnet?',
    answer:
      'Das Büro ist von Montag bis Freitag zwischen 10:00 und 17:00 Uhr erreichbar. Am Wochenende bleibt es geschlossen.',
  },
  {
    question: 'Wie kann ich den Verein unterstützen?',
    answer:
      'Sie können den Verein mit einer Spende unterstützen. Überweisen Sie dazu an IBAN DE10 5085 2553 0016 0896 58 (Kreissparkasse Groß-Gerau) mit dem Verwendungszweck „Spende“.',
  },
  {
    question: 'Seit wann besteht der Verein?',
    answer: 'Der Verein Mosaik Dialog und Kultur e.V. wurde im Jahr 2015 gegründet.',
  },
  {
    question: 'Wie erreiche ich den Verein?',
    answer:
      `Sie erreichen uns unter ${org.email} oder telefonisch unter ${org.phone}.`,
  },
]


// Refined accents derived from the 4 logo emblem quadrants
const accentColors = [
  { icon: 'bg-blue-50 text-brand-600', bar: 'bg-brand-500', link: 'text-brand-600' },
  { icon: 'bg-amber-50 text-amber-700', bar: 'bg-amber-500', link: 'text-amber-700' },
  { icon: 'bg-emerald-50 text-emerald-700', bar: 'bg-emerald-600', link: 'text-emerald-700' },
  { icon: 'bg-rose-50 text-rose-700', bar: 'bg-rose-600', link: 'text-rose-700' },
]

function makeCleanEventDate(daysAhead: number, hours: number, minutes: number = 0): string {
  const d = new Date()
  d.setDate(d.getDate() + daysAhead)
  d.setHours(hours, minutes, 0, 0)
  return d.toISOString()
}

// Fallback demo events if CMS is empty
const initialDemoEvents: Partial<EventType>[] = [
  {
    id: 1,
    title: 'Interkulturelles Sprachcafé',
    category: 'education',
    eventDate: makeCleanEventDate(3, 15, 0),
    location: 'Mosaik Begegnungszentrum, Bahnhofstraße 20, Rüsselsheim',
    excerpt:
      'Zwangloses Deutsch sprechen bei Kaffee, Tee und Gebäck. Für alle Niveaustufen offen.',
    isHighlight: true,
  },
  {
    id: 2,
    title: 'Familien-Kreativnachmittag',
    category: 'youth',
    eventDate: makeCleanEventDate(7, 14, 0),
    location: 'Mosaik Dialog und Kultur e.V., Bahnhofstraße 20, Rüsselsheim',
    excerpt:
      'Gemeinsam malen, basteln und spielen für Kinder und Eltern. Ein bunter Nachmittag.',
    isHighlight: false,
  },
  {
    id: 3,
    title: 'Interkultureller Kochabend: Rezepte aus aller Welt',
    category: 'culture',
    eventDate: makeCleanEventDate(12, 18, 0),
    location: 'Gemeinschaftsküche Rüsselsheim',
    excerpt:
      'Wir kochen zusammen traditionelle Gerichte und tauschen Geschichten aus.',
    isHighlight: true,
  },
]

const werteList = [
  { Icon: HandshakeIllustIcon, label: 'Begegnung', color: 'text-brand-600', iconBg: 'bg-blue-50' },
  { Icon: GlobeIllustIcon,     label: 'Vielfalt',   color: 'text-amber-700', iconBg: 'bg-amber-50' },
  { Icon: DialogIllustIcon,    label: 'Dialog',     color: 'text-brand-600', iconBg: 'bg-blue-50' },
  { Icon: SproutIllustIcon,    label: 'Wachstum',   color: 'text-emerald-700', iconBg: 'bg-emerald-50' },
  { Icon: SolidarityIllustIcon,label: 'Solidarität',color: 'text-rose-700', iconBg: 'bg-rose-50' },
  { Icon: CreativityIllustIcon,label: 'Kreativität',color: 'text-amber-700', iconBg: 'bg-amber-50' },
]

export default async function HomePage() {
  const org = await association()
  const faqItems = getFaq(org)
  let home: any = {}
  let projects: any = { docs: [] }
  let eventsResult: any = { docs: [] }

  try {
    const payload = await getPayload()
    const nowIso = new Date().toISOString()
    const [h, p, e] = await Promise.all([
      payload.findGlobal({ slug: 'homepage' }),
      payload.find({ collection: 'projects', limit: 3, sort: '-publishedDate' }),
      payload.find({
        collection: 'events',
        limit: 3,
        sort: 'eventDate',
        where: {
          eventDate: {
            greater_than_equal: nowIso,
          },
        },
      }),
    ])
    home = h
    projects = p
    eventsResult = e
  } catch {
    // Database unreachable during build or downtime fallback
  }

  const upcomingEvents =
    eventsResult?.docs?.length > 0
      ? eventsResult.docs
      : (initialDemoEvents as EventType[])

  const media = (home?.heroImages || [])
    .map((item: any) => item.image)
    .filter((img: any): img is Media => typeof img === 'object' && img !== null)
  const slides = media.map((img: any) => ({ url: img.url || '', alt: img.alt || '' }))
  const secondaryImage = media[1] ?? media[0] ?? null

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(faqSchema(faqItems)),
        }}
      />
      {/* ── HERO ── */}
      <section className="relative flex min-h-[calc(100vh-6rem)] items-center overflow-hidden">
        <MosaicPattern className="pointer-events-none absolute bottom-0 right-0 w-48 select-none opacity-20 md:w-72" />
        <Container className="relative max-w-7xl">
          <div className="grid items-center gap-14 py-16 md:py-20 lg:grid-cols-2">
            <div>
              {home.heroEyebrow && (
                <Animated variant="fade-up" delay={0}>
                  <span className="mb-6 inline-flex items-center gap-2.5 rounded-full border-2 border-brand-200 bg-white px-5 py-2 text-xs font-bold uppercase tracking-[0.16em] text-brand-600">
                    <span className="h-2.5 w-2.5 rounded-full bg-brand-400" aria-hidden />
                    {home.heroEyebrow}
                  </span>
                </Animated>
              )}
              <Animated variant="fade-up" delay={80}>
                <h1 className="text-balance font-display text-5xl leading-[1.02] text-ocean-900 md:text-6xl xl:text-7xl">
                  {home.heroTitle || 'Mosaik Dialog und Kultur e.V.'}
                </h1>
              </Animated>
              {home.heroSubtitle && (
                <Animated variant="fade-up" delay={180}>
                  <p className="mt-6 max-w-xl text-lg leading-relaxed text-ocean-700/90">
                    {home.heroSubtitle}
                  </p>
                </Animated>
              )}
              <Animated variant="fade-up" delay={260}>
                <div className="mt-8 flex flex-wrap gap-4">
                  <Button href="/spenden" variant="primary">
                    Jetzt spenden <ArrowRightIcon className="h-4 w-4" />
                  </Button>
                  <Button href="/ueber-uns" variant="secondary">
                    Über uns
                  </Button>
                </div>
              </Animated>
            </div>


            {/* Photo collage */}
            <Animated variant="fade-left" delay={200}>
              <div className="relative mx-auto w-full max-w-lg lg:max-w-none">
                <div className="relative overflow-hidden rounded-[2.5rem] border-8 border-white shadow-[var(--shadow-card-hover)]">
                  <div className="aspect-[4/3]">
                    <Slideshow slides={slides} />
                  </div>
                </div>
                {secondaryImage?.url && slides.length > 1 && (
                  <div className="absolute -bottom-10 -left-4 hidden w-48 rotate-[-6deg] overflow-hidden rounded-3xl border-8 border-white shadow-[var(--shadow-card-hover)] sm:block lg:-left-10 lg:w-56">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={secondaryImage.url}
                      alt={secondaryImage.alt?.trim() ? secondaryImage.alt : 'Mosaik Dialog und Kultur e.V. – Gemeinschaftliches Engagement'}
                      className="aspect-square w-full object-cover"
                    />
                  </div>
                )}
                <div className="absolute -right-5 -top-8 hidden h-24 w-24 items-center justify-center rounded-full bg-white p-2.5 shadow-[var(--shadow-card)] md:flex">
                  <Image src="/mosaik-emblem.png" alt="Mosaik Dialog und Kultur e.V. Emblem" width={564} height={564} className="h-full w-auto object-contain" />
                </div>
              </div>
            </Animated>
          </div>
        </Container>
      </section>

      <div className="mosaic-strip h-1 w-full opacity-70" aria-hidden />

      {/* ── ÜBER UNS TEASER ── Clean split layout with icon row */}
      {(home.introTitle || home.introText) && (
        <section className="section relative overflow-hidden">
          <div
            className="pointer-events-none absolute inset-0"
            aria-hidden
            style={{ background: 'linear-gradient(135deg, #f8fafc 0%, #faf9f6 50%, #f1f5f9 100%)' }}
          />
          <MosaicPattern className="pointer-events-none absolute bottom-0 right-0 w-56 select-none opacity-10" />

          <Container className="relative max-w-7xl">
            <div className="grid items-center gap-16 lg:grid-cols-2">

              {/* Left — text */}
              <div>
                <Animated variant="fade-right">
                  <p className="mb-4 text-xs font-bold uppercase tracking-[0.18em] text-brand-600">
                    Über uns
                  </p>
                </Animated>
                {home.introTitle && (
                  <Animated variant="fade-right" delay={80}>
                    <h2 className="text-balance font-display text-4xl text-ocean-900 md:text-5xl">
                      {home.introTitle === 'Über Uns' ? 'Über uns' : home.introTitle}
                    </h2>
                  </Animated>
                )}
                {home.introText && (
                  <Animated variant="fade-right" delay={160}>
                    <p className="mt-6 text-lg leading-relaxed text-ocean-700/90">
                      {home.introText
                        .replace('dem Main-Taunus-Kreis', 'den Main-Taunus-Kreis')
                        .replace('umfasst jedoch den Kreis', 'umfasst den Kreis')}
                    </p>
                  </Animated>
                )}
                <Animated variant="fade-up" delay={240}>
                  <div className="mt-8 flex flex-wrap gap-2.5">
                    {['Begegnung', 'Vielfalt', 'Dialog', 'Wachstum'].map((v) => (
                      <span
                        key={v}
                        className="rounded-full border border-ocean-200/80 bg-white px-4 py-1.5 text-sm font-semibold text-ocean-800 shadow-sm"
                      >
                        {v}
                      </span>
                    ))}
                  </div>
                </Animated>
                <Animated variant="fade-up" delay={320}>
                  <div className="mt-8">
                    <Link href="/ueber-uns" className="btn-glass btn-primary inline-flex">
                      Mehr über uns <ArrowRightIcon className="h-4 w-4" />
                    </Link>
                  </div>
                </Animated>
              </div>

              {/* Right — 2×3 icon grid, clean light cards */}
              <div className="grid grid-cols-3 gap-4">
                {werteList.map((item, i) => (
                  <Animated key={item.label} variant="scale-up" delay={i * 70}>
                    <div
                      className="flex flex-col items-center gap-3 rounded-2xl bg-white p-5 border border-ocean-100 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-md hover:border-ocean-200"
                    >
                      <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${item.iconBg}`}>
                        <item.Icon className={`h-6 w-6 ${item.color}`} />
                      </div>
                      <span className="text-center text-xs font-bold text-ocean-900">{item.label}</span>
                    </div>
                  </Animated>
                ))}
              </div>

            </div>
          </Container>
        </section>
      )}

      {/* ── UPCOMING EVENTS (Aktivitäten Teaser) ── */}
      <HomeEventsSection events={upcomingEvents} />

      {/* ── HIGHLIGHT CARDS ── */}

      {home.highlightCards && home.highlightCards.length > 0 && (
        <section className="section relative overflow-hidden bg-white">
          <MosaicPattern className="pointer-events-none absolute bottom-0 right-0 w-48 select-none opacity-15 md:w-72" />
          <Container className="max-w-7xl">
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {home.highlightCards.map((card: any, i: number) => {
                const accent = accentColors[i % accentColors.length]
                const Icon = iconMap[card.icon || 'heart']
                const content = (
                  <Animated key={i} variant="fade-up" delay={i * 90}>
                    <Card className="group relative h-full overflow-hidden p-8 border border-ocean-100/90 hover:border-ocean-300">
                      <span className={`absolute inset-x-0 top-0 h-1.5 ${accent.bar}`} aria-hidden />
                      <div className={`mb-6 flex h-14 w-14 items-center justify-center rounded-2xl ${accent.icon}`}>
                        <Icon className="h-7 w-7" />
                      </div>
                      <h3 className="mb-3 font-display text-xl text-ocean-900">{card.title}</h3>
                      {card.text && <p className="leading-relaxed text-ocean-700/85">{card.text}</p>}
                      {card.link && (
                        <span className={`mt-5 inline-flex items-center gap-1.5 text-sm font-bold ${accent.link}`}>
                          Mehr erfahren{' '}
                          <ArrowRightIcon className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                        </span>
                      )}
                    </Card>
                  </Animated>
                )
                return card.link ? (
                  <Link key={i} href={card.link} className="block h-full">
                    {content}
                  </Link>
                ) : (
                  content
                )
              })}
            </div>
          </Container>
        </section>
      )}

      {/* ── PROJECTS ── */}
      {projects.docs.length > 0 && (
        <section className="section relative overflow-hidden">
          <MosaicPattern className="pointer-events-none absolute bottom-0 right-0 w-48 select-none opacity-15 md:w-72" />
          <Container className="max-w-7xl">
            <Animated variant="fade-up">
              <div className="mb-12 flex flex-wrap items-end justify-between gap-6">
                <div>
                  <p className="mb-3 text-xs font-bold uppercase tracking-[0.18em] text-brand-600">
                    Aktuelles
                  </p>
                  <h2 className="font-display text-4xl text-ocean-900 md:text-5xl">
                    Unsere <span className="text-marker">Projekte</span>
                  </h2>
                </div>
                <Link
                  href="/projekt"
                  className="inline-flex items-center gap-1.5 text-sm font-bold text-brand-600 transition-colors hover:text-brand-500"
                >
                  Alle Projekte <ArrowRightIcon className="h-4 w-4" />
                </Link>
              </div>
            </Animated>
            <div className="grid gap-6 md:grid-cols-3">
              {projects.docs.map((project: any, i: number) => {
                const image = typeof project.coverImage === 'object' ? project.coverImage : null
                const accent = accentColors[i % accentColors.length]
                return (
                  <Animated key={project.id} variant="fade-up" delay={i * 100}>
                    <Link href={`/projekt/${project.slug}`} className="group block h-full">
                      <Card className="h-full overflow-hidden border border-ocean-100/80">
                        {image?.url && (
                          <div className="relative overflow-hidden">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={image.url}
                              alt={image.alt?.trim() ? image.alt : (project.title ? `Projekt: ${project.title}` : 'Mosaik Dialog und Kultur e.V. Projekt')}
                              className="h-52 w-full object-cover transition-transform duration-500 group-hover:scale-105"
                            />
                            <span className={`absolute inset-x-0 bottom-0 h-1.5 ${accent.bar}`} aria-hidden />
                          </div>
                        )}
                        <div className="p-7">
                          {project.partner && (
                            <span className={`mb-3 inline-block rounded-full px-3 py-1 text-xs font-bold ${accent.icon}`}>
                              {project.partner}
                            </span>
                          )}
                          <h3 className="mb-2 font-display text-xl text-ocean-900">{project.title}</h3>
                          {project.excerpt && (
                            <p className="leading-relaxed text-ocean-700/85">{project.excerpt}</p>
                          )}
                        </div>
                      </Card>
                    </Link>
                  </Animated>
                )
              })}
            </div>
          </Container>
        </section>
      )}

      {/* ── CTA BAND ── */}
      {(home.ctaTitle || home.ctaText) && (
        <section className="relative overflow-hidden bg-ocean-950">
          <MosaicPattern className="pointer-events-none absolute bottom-0 right-0 w-48 select-none opacity-15 md:w-72" />
          <Container className="relative py-24 text-center md:py-32">
            <Animated variant="scale-up">
              <Image
                src="/mosaik-emblem.png"
                alt="Mosaik Dialog und Kultur e.V. Emblem"
                width={564}
                height={564}
                className="mx-auto mb-8 h-20 w-auto drop-shadow-md object-contain"
              />
            </Animated>
            {home.ctaTitle && (
              <Animated variant="fade-up" delay={120}>
                <h2 className="text-balance font-display text-4xl text-white md:text-5xl">
                  {home.ctaTitle}
                </h2>
              </Animated>
            )}
            {home.ctaText && (
              <Animated variant="fade-up" delay={220}>
                <p className="mx-auto mt-5 max-w-2xl text-lg leading-relaxed text-white/75">
                  {home.ctaText}
                </p>
              </Animated>
            )}
            <Animated variant="fade-up" delay={320}>
              <div className="mt-10">
                <Button href="/spenden">
                  Jetzt spenden <ArrowRightIcon className="h-4 w-4" />
                </Button>
              </div>
            </Animated>
          </Container>
        </section>
      )}

      {/* ── FAQ ── */}
      <section className="section relative overflow-hidden bg-white">
        <MosaicPattern className="pointer-events-none absolute bottom-0 left-0 w-48 -scale-x-100 select-none opacity-15 md:w-64" />
        <Container className="max-w-7xl">
          <div className="mx-auto max-w-3xl">
            <Animated variant="fade-up">
              <p className="mb-3 text-center text-xs font-bold uppercase tracking-[0.18em] text-brand-500">
                Häufige Fragen
              </p>
              <h2 className="text-balance text-center font-display text-4xl text-ocean-900 md:text-5xl">
                Was macht Mosaik Dialog und Kultur e.V.?
              </h2>
            </Animated>
            <Animated variant="fade-up" delay={80}>
              <p className="mt-6 text-center text-lg leading-relaxed text-ocean-700/90">
                Mosaik Dialog und Kultur e.V. ist ein <strong>gemeinnütziger Verein</strong> in
                Rüsselsheim. Er fördert <strong>Bildung, Jugendarbeit und interkulturellen Dialog</strong>{' '}
                im Kreis Groß-Gerau und im Main-Taunus-Kreis.
              </p>
            </Animated>
            <Animated variant="fade-up" delay={160}>
              <div className="mt-10">
                <FaqAccordion items={faqItems} />
              </div>
            </Animated>
          </div>
        </Container>
      </section>
    </>
  )
}


