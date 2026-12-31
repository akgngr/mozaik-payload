const canonical = 'https://mosaik-russelsheim.de'

// The old .env.example used the mail domain for the website as well.
export function iftarOrigin(site: string) {
  const origin = new URL(site.trim()).origin
  return origin === 'https://mosaik-ruesselsheim.de' ? canonical : origin
}

export function acceptsIftarRequest(headers: Headers, site: string) {
  const origin = headers.get('origin')
  const type = headers.get('content-type')?.split(';')[0].trim().toLowerCase()
  return (
    type === 'application/json' &&
    (origin === iftarOrigin(site) ||
      origin === canonical ||
      origin === 'https://www.mosaik-russelsheim.de')
  )
}
