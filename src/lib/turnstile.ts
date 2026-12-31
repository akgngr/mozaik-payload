export async function verifyIftar(token: unknown, origin: string) {
  const secret = process.env.TURNSTILE_SECRET_KEY?.trim()
  const site = process.env.TURNSTILE_SITE_KEY?.trim()
  if (!secret && !site) return true
  if (!secret || !site) throw new Error('Incomplete Turnstile configuration')
  if (typeof token !== 'string' || !token.trim() || token.length > 2048) return false
  const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    body: new URLSearchParams({ secret, response: token }),
    signal: AbortSignal.timeout(8000),
    cache: 'no-store',
  })
  if (!response.ok) throw new Error('Turnstile unavailable')
  const result = await response.json()
  return (
    result.success === true && result.action === 'iftar' && result.hostname === new URL(origin).hostname
  )
}
