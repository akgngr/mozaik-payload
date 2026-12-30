import { association } from '@/lib/legal'
import { ConsentSettings } from './MapConsent'
import Image from 'next/image'
import Link from 'next/link'
import type { ReactElement } from 'react'
import { getPayload } from '@/lib/payload'
import type { Footer as FooterType, SiteSetting } from '@/payload-types'
import { Container } from './Container'
import { MosaicPattern } from './MosaicPattern'
import {
  FacebookIcon,
  InstagramIcon,
  MailIcon,
  PhoneIcon,
  PinIcon,
  TwitterIcon,
  YoutubeIcon,
} from './icons'

const socialIcons: Record<string, (props: { className?: string }) => ReactElement> = {
  facebook: FacebookIcon,
  instagram: InstagramIcon,
  youtube: YoutubeIcon,
  twitter: TwitterIcon,
}

export const Footer = async () => {
  const org = await association()
  let footer: FooterType | null = null
  let siteSettings: SiteSetting | null = null

  try {
    const payload = await getPayload()
    const [f, s] = await Promise.all([
      payload.findGlobal({ slug: 'footer' }),
      payload.findGlobal({ slug: 'site-settings' }),
    ])
    footer = f
    siteSettings = s
  } catch {
    // fallback if database is not available
  }

  const logoLightUrl =
    (typeof siteSettings?.logoLight === 'object' && siteSettings.logoLight?.url) ||
    (typeof siteSettings?.logo === 'object' && siteSettings.logo?.url) ||
    '/mosaik-logo-light.png'
  const logoAlt =
    (typeof siteSettings?.logoLight === 'object' && siteSettings.logoLight?.alt) ||
    (typeof siteSettings?.logo === 'object' && siteSettings.logo?.alt) ||
    siteSettings?.siteName ||
    'Mosaik Dialog und Kultur e.V.'
  const logoWidth =
    (typeof siteSettings?.logoLight === 'object' && siteSettings.logoLight?.width) || 1024
  const logoHeight =
    (typeof siteSettings?.logoLight === 'object' && siteSettings.logoLight?.height) || 353

  return (
    <footer className="relative overflow-hidden bg-ocean-950 text-white">
      <div className="mosaic-strip h-1 w-full opacity-80" />
      <MosaicPattern className="pointer-events-none absolute bottom-0 right-0 w-48 select-none opacity-15 md:w-72" />
      <Container className="relative max-w-7xl">
        <div className="grid gap-12 py-16 md:grid-cols-12 md:py-20">
          <div className="md:col-span-5">
            <div className="mb-6 flex items-center">
              <Image
                src={logoLightUrl}
                alt={logoAlt}
                width={logoWidth}
                height={logoHeight}
                className="h-12 sm:h-14 w-auto object-contain"
              />
            </div>
            <p className="max-w-md leading-relaxed text-white/70">{footer?.aboutText}</p>
            {footer?.officeHours && (
              <div className="mt-8">
                <h3 className="mb-2 font-display text-base font-bold text-amber-400">Bürozeiten</h3>
                <p className="text-sm text-white/70">{footer.officeHours}</p>
              </div>
            )}
          </div>

          <div className="md:col-span-3">
            <h3 className="mb-5 font-display text-lg text-white">Offiziell</h3>
            <ul className="space-y-3 text-sm text-white/70">
              {[
                ...(footer?.links || []).filter(
                  (l) => !['/impressum', '/datenschutzerklarung'].includes(l.url),
                ),
                { label: 'Impressum', url: '/impressum' },
                { label: 'Datenschutzerklärung', url: '/datenschutzerklarung' },
              ].map((link) => {
                let label = link.label
                if (label === 'Über Uns') label = 'Über uns'
                if (label === 'Projekt') label = 'Projekte'
                if (label === 'Aktivität') label = 'Aktivitäten'
                return (
                  <li key={link.url}>
                    <Link href={link.url} className="transition-colors hover:text-brand-300">
                      {label}
                    </Link>
                  </li>
                )
              })}
            </ul>
          </div>

          <div className="md:col-span-4">
            <h3 className="mb-5 font-display text-lg text-white">Kontakt</h3>
            <ul className="space-y-4 text-sm text-white/70">
              <li className="flex items-center gap-3">
                <PhoneIcon className="h-4 w-4 shrink-0 text-blue-300" />{' '}
                <a href={`tel:${org.phone.replace(/[^+0-9]/g, '')}`}>{org.phone}</a>
              </li>
              <li className="flex items-center gap-3">
                <MailIcon className="h-4 w-4 shrink-0 text-blue-300" />{' '}
                <a className="break-all" href={`mailto:${org.email}`}>
                  {org.email}
                </a>
              </li>
              <li className="flex items-start gap-3">
                <PinIcon className="mt-0.5 h-4 w-4 shrink-0 text-blue-300" />{' '}
                {org.addressLine1 + ', ' + org.addressLine2}
              </li>
            </ul>
            <div className="mt-8 flex gap-3">
              {(footer?.socialLinks || []).map((social) => {
                const Icon = socialIcons[social.platform]
                if (!Icon) return null
                return (
                  <a
                    key={social.platform}
                    href={social.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex h-11 w-11 items-center justify-center rounded-full border border-white/15 text-white/70 transition hover:border-white hover:text-white"
                  >
                    <Icon className="h-5 w-5" />
                  </a>
                )
              })}
            </div>
          </div>
        </div>

        <div className="flex flex-col items-center justify-between gap-3 border-t border-white/10 py-7 text-xs text-white/50 md:flex-row">
          <ConsentSettings />
          <p>
            © {new Date().getFullYear()} {org.organisation} — Alle Rechte vorbehalten.
          </p>
          <p className="font-medium tracking-wide text-white/70">Gemeinsam. Verstehen. Verbinden.</p>
        </div>
      </Container>
    </footer>
  )
}
