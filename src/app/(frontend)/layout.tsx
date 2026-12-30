import { association } from '@/lib/legal'
import type { Metadata } from "next"
import React from "react"
import "@fontsource-variable/nunito-sans"
import "@fontsource-variable/source-sans-3"
import { getPayload } from "@/lib/payload"
import { Header } from "@/components/Header"
import { Footer } from "@/components/Footer"
import { NewsletterSection } from "@/components/NewsletterSection"
import { organizationSchema, websiteSchema, jsonLdGraph, resolveOgImage } from "@/lib/seo"
import { SITE_URL, SITE_NAME, SITE_DESCRIPTION, SITE_LOCALE } from "@/lib/site"
import "./globals.css"

export const dynamic = "force-dynamic"

export async function generateMetadata(): Promise<Metadata> {
  let siteName = SITE_NAME
  let siteDescription = SITE_DESCRIPTION
  let iconUrl = "/favicon.png"
  let seoMedia: unknown = null

  try {
    const payload = await getPayload()
    const settings = await payload.findGlobal({ slug: "site-settings" })
    if (settings?.siteName) siteName = settings.siteName
    if (settings?.siteDescription) siteDescription = settings.siteDescription
    if (typeof settings?.siteIcon === "object" && settings.siteIcon?.url) {
      iconUrl = settings.siteIcon.url
    }
    seoMedia =
      (typeof settings?.defaultSeoImage === "object" && settings.defaultSeoImage?.url
        ? settings.defaultSeoImage
        : null) ??
      (typeof settings?.logo === "object" && settings.logo?.url ? settings.logo : null)
  } catch {
    // Veritabanı bağlantısı derleme (build) sırasında henüz aktif değilse varsayılan değerleri kullan
  }

  const ogImage = resolveOgImage(seoMedia, siteName)

  return {
    metadataBase: new URL(SITE_URL),
    title: {
      default: siteName,
      template: `%s | ${siteName}`,
    },
    description: siteDescription,
    authors: [{ name: siteName }],
    creator: siteName,
    publisher: siteName,
    category: "Verein",
    icons: {
      icon: iconUrl,
      shortcut: iconUrl,
      apple: iconUrl,
    },
    openGraph: {
      type: "website",
      locale: SITE_LOCALE,
      url: SITE_URL,
      siteName,
      title: siteName,
      description: siteDescription,
      images: [ogImage],
    },
    twitter: {
      card: "summary_large_image",
      title: siteName,
      description: siteDescription,
      images: [ogImage.url],
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-image-preview": "large",
        "max-snippet": -1,
      },
    },
  }
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const org = await association()
  const organization = {...organizationSchema(undefined, org), name:org.organisation}
  const website = websiteSchema()

  return (
    <html
      lang="de"
      data-scroll-behavior="smooth"

    >
      <body className="font-sans antialiased">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(jsonLdGraph(organization, website)),
          }}
        />
        <div className="mosaic-strip h-1 w-full opacity-70" />
        <Header />
        <main>{children}</main>
        {process.env.SMTP_HOST && <NewsletterSection />}
        <Footer />
      </body>
    </html>
  )
}
