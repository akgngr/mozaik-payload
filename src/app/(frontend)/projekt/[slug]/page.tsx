import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getPayload } from '@/lib/payload'
import { SITE_URL, SITE_NAME, SITE_LOCALE } from '@/lib/site'
import { projectArticleSchema, breadcrumbSchema, jsonLdGraph, resolveOgImage } from '@/lib/seo'
import { Container } from '@/components/Container'
import { PageHero } from '@/components/PageHero'
import { RichText } from '@/components/RichText'

type Args = { params: Promise<{ slug: string }> }

export const dynamic = 'force-dynamic'

const getProject = async (slug: string) => {
  try {
    const payload = await getPayload()
    const result = await payload.find({
      collection: 'projects',
      where: { slug: { equals: slug } },
      limit: 1,
    })
    return result.docs[0] || null
  } catch {
    return null
  }
}

export async function generateMetadata({ params }: Args): Promise<Metadata> {
  const { slug } = await params
  const project = await getProject(slug)
  if (!project) return {}
  const title = project.title
  const description = project.excerpt || undefined
  const canonical = `/projekt/${slug}`
  const primaryImage = project.coverImage ?? project.gallery?.[0]?.image
  const ogImage = resolveOgImage(primaryImage, title)

  return {
    title,
    ...(description ? { description } : {}),
    alternates: { canonical },
    openGraph: {
      type: 'article',
      locale: SITE_LOCALE,
      url: `${SITE_URL}${canonical}`,
      siteName: SITE_NAME,
      title,
      ...(description ? { description } : {}),
      ...(typeof project.publishedDate === 'string'
        ? { publishedTime: project.publishedDate }
        : {}),
      ...(typeof project.updatedAt === 'string' ? { modifiedTime: project.updatedAt } : {}),
      images: [ogImage],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      ...(description ? { description } : {}),
      images: [ogImage.url],
    },
  }
}

export default async function ProjectDetailPage({ params }: Args) {
  const { slug } = await params
  const project = await getProject(slug)
  if (!project) notFound()

  const image = typeof project.coverImage === 'object' ? project.coverImage : null
  const date =
    typeof project.publishedDate === 'string'
      ? new Date(project.publishedDate).toLocaleDateString('de-DE', {
          day: 'numeric',
          month: 'long',
          year: 'numeric',
        })
      : null
  const gallery = (project.gallery || [])
    .map((item) => (typeof item.image === 'object' ? item.image : null))
    .filter((img): img is NonNullable<typeof img> => img !== null && Boolean(img.url))
    // dedupe by media id (the same image can appear twice in the CMS list)
    .filter((img, i, all) => all.findIndex((other) => other.id === img.id) === i)

  const article = projectArticleSchema({
    title: project.title,
    slug: project.slug,
    excerpt: project.excerpt,
    publishedDate: project.publishedDate,
    updatedAt: project.updatedAt,
    imageUrl: image?.url,
    authorName: project.partner || undefined,
  })

  const breadcrumbs = breadcrumbSchema([
    { name: 'Startseite', path: '/' },
    { name: 'Projekte', path: '/projekt' },
    { name: project.title, path: `/projekt/${project.slug}` },
  ])

  const jsonLd = jsonLdGraph(breadcrumbs, article)

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <PageHero eyebrow={project.partner} title={project.title} subtitle={project.excerpt} />
      <section className="section">
        <Container>
          <div className="mx-auto max-w-3xl">
            {image?.url && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={image.url}
                alt={image.alt || `Titelbild zum Projekt: ${project.title}`}
                className="mb-10 h-80 w-full rounded-3xl border-8 border-white object-cover shadow-[var(--shadow-card)]"
              />
            )}
            {(date || project.partner) && (
              <p className="mb-8 flex flex-wrap items-center gap-3 text-sm font-semibold uppercase tracking-[0.14em] text-ocean-600">
                {date && <span>{date}</span>}
              </p>
            )}
            <div className="mosaic-strip mb-10 h-1 w-20 rounded-full opacity-70" aria-hidden />
            <RichText data={project.content} />

            {gallery.length > 0 && (
              <div className="mt-14">
                <h2 className="mb-6 font-display text-2xl text-ocean-900">Galerie</h2>
                <div className="grid gap-5 sm:grid-cols-2">
                  {gallery.map((img, i) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      key={`${img.id ?? 'img'}-${i}`}
                      src={img.url || ''}
                      alt={img.alt || `Impression aus dem Projekt ${project.title} (Bild ${i + 1})`}
                      className={`w-full rounded-2xl object-cover shadow-[var(--shadow-card)] ${
                        gallery.length % 3 === 1 && i === gallery.length - 1
                          ? 'sm:col-span-2 aspect-[2/1]'
                          : 'aspect-[4/3]'
                      }`}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        </Container>
      </section>
    </>
  )
}
