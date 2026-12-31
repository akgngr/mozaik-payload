'use client'
import Script from 'next/script'
import { useEffect, useRef, useState } from 'react'

type Api = {
  render: (node: HTMLElement, options: Record<string, unknown>) => string
  remove: (id: string) => void
}

export function IftarCaptcha({
  siteKey,
  onToken,
}: {
  siteKey: string
  onToken: (value: string) => void
}) {
  const node = useRef<HTMLDivElement>(null)
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    if (!ready || !node.current) return
    const api = (window as Window & { turnstile?: Api }).turnstile
    if (!api) {
      setFailed(true)
      return
    }
    const id = api.render(node.current, {
      sitekey: siteKey,
      action: 'iftar',
      language: 'de',
      size: 'flexible',
      callback: (token: string) => {
        setFailed(false)
        onToken(token)
      },
      'expired-callback': () => onToken(''),
      'error-callback': () => {
        onToken('')
        setFailed(true)
      },
    })
    return () => {
      api.remove(id)
      onToken('')
    }
  }, [ready, siteKey, onToken])
  return (
    <div className="mt-4">
      <Script
        src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
        onReady={() => setReady(true)}
        onError={() => setFailed(true)}
      />
      <div ref={node} />
      {failed && (
        <p role="alert">
          Sicherheitsprüfung nicht verfügbar. Bitte erlauben Sie challenges.cloudflare.com und laden Sie
          die Seite neu.
        </p>
      )}
    </div>
  )
}
