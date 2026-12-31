export async function start() {
  if (process.env.NODE_ENV === 'production' && process.env.NEXT_PHASE !== 'phase-production-build') {
    const { getPayload } = await import('./lib/payload')
    const { sendDue } = await import('./lib/iftar-mail')
    async function run() {
      try {
        await sendDue(await getPayload())
      } catch {
        console.error('Iftar mail queue unavailable')
      } finally {
        setTimeout(run, 60000).unref()
      }
    }
    setTimeout(run, 15000).unref()
  }
}
