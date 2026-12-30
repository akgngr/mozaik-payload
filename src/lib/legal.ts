import { cache } from 'react'
import { getPayload } from './payload'
import { SITE_ADDRESS, SITE_CONTACT, SITE_NAME } from './site'

type Node = { text?: string; children?: Node[] }
function plain(node: Node): string {
  return node.text ?? node.children?.map(plain).join(' ') ?? ''
}

// Preserve the published register and board details. Do not copy the seed placeholders.
export const association = cache(async () => {
  const payload = await getPayload()
  const { docs } = await payload
    .find({ collection: 'pages', where: { slug: { equals: 'impressum' } }, limit: 1 })
    .catch(() => ({ docs: [] }))
  const text = docs[0]?.content?.root.children.map((n) => plain(n as Node)).join('\n') ?? ''
  const organisation = text.match(/Mosaik[^\n,]{0,60}?e\.\s*V\./i)?.[0] ?? SITE_NAME
  const email = text.match(/[\w.+-]+@[\w.-]+\.[a-z]{2,}/i)?.[0] ?? SITE_CONTACT.email
  const phone =
    text.match(/(?:Telefon|Tel\.?|Mobil)\s*:?\s*([+\d][\d ()/-]{6,})/i)?.[1]?.trim() ??
    SITE_CONTACT.phone
  const streetAddress =
    text
      .match(/Bahnhof(?:str\.?|straße)\s*\d+[a-z]?/i)?.[0]
      ?.replace(/Bahnhofstr\.?\s*(?=\d)/i, 'Bahnhofstraße ') ?? SITE_ADDRESS.streetAddress
  const postalCode = text.match(/(\d{5})\s+Rüsselsheim/i)?.[1] ?? SITE_ADDRESS.postalCode
  return {
    organisation,
    email,
    phone,
    streetAddress,
    postalCode,
    addressLine1: streetAddress,
    addressLine2: postalCode + ' ' + SITE_ADDRESS.addressLocality,
  }
})

export function modernize(node: Node): Node {
  if (node.text)
    return {
      ...node,
      text: node.text
        .replace(/§\s*5\s*TMG/g, '§ 5 DDG')
        .replace(
          /Die Europäische Kommission stellt[^.]*Online-Streitbeilegung[^:]*:\s*https?:\/\/ec\.europa\.eu\/consumers\/odr\/?\.?/gi,
          '',
        )
        .replace(/https?:\/\/ec\.europa\.eu\/consumers\/odr\/?/gi, ''),
    }
  if (!node.children) return node
  return {
    ...node,
    children: node.children
      .filter(
        (child) =>
          !/^https?:\/\/ec\.europa\.eu\/consumers\/odr/i.test(
            (child as { fields?: { url?: string } }).fields?.url ?? '',
          ),
      )
      .map(modernize),
  }
}
