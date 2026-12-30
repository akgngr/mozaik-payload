'use client'
import { useEffect, useState } from 'react'
import { Container } from '@/components/Container'

export default function Newsletter() {
  const [link, setLink] = useState<string[]>([])
  const [message, setMessage] = useState('')
  useEffect(() => {
    setLink(location.hash.slice(1).split('/'))
    history.replaceState(null, '', location.pathname)
  }, [])
  return (
    <Container className="py-20">
      <h1 className="mb-6 font-display text-4xl">Newsletter</h1>
      {message ? (
        <p role="status">{message}</p>
      ) : link[1] ? (
        <button
          className="btn-glass btn-primary"
          onClick={async () => {
            try {
              const res = await fetch('/api/newsletter', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: link[0], token: link[1] }),
              })
              const body = await res.json()
              setMessage(body.message || body.error)
            } catch {
              setMessage('Bitte öffnen Sie den Link erneut.')
            }
          }}
        >
          {link[0] === 'unsubscribe' ? 'Abmeldung' : 'Anmeldung'} bestätigen
        </button>
      ) : (
        <p>Bitte öffnen Sie den Link aus Ihrer E-Mail.</p>
      )}
    </Container>
  )
}
