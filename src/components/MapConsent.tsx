'use client'
import { useEffect, useRef, useState } from 'react'

const key = 'mosaik.maps.v1'
export function ConsentSettings() {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const open = () => dialog.current?.showModal()
    window.addEventListener('maps-settings', open)
    return () => window.removeEventListener('maps-settings', open)
  }, [])
  function decide(allow: boolean) {
    try {
      localStorage.setItem(key, allow ? String(Date.now() + 180 * 86400000) : '0')
    } catch {}
    window.dispatchEvent(new CustomEvent('maps-decision', { detail: allow }))
    dialog.current?.close()
  }
  return (
    <>
      <button className="underline text-white" onClick={() => dialog.current?.showModal()}>
        Cookie-Einstellungen
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="cookie-title"
        className="m-auto w-11/12 max-w-lg rounded-3xl p-7 text-base text-ocean-900 backdrop:bg-black/50"
      >
        <h2 id="cookie-title" className="font-display text-2xl">
          Google Maps
        </h2>
        <p className="my-4">
          Nur mit Ihrer Einwilligung laden wir die Karte. Google erhält Ihre IP-Adresse und Browserdaten,
          kann Cookies setzen und Daten in die USA übertragen. Die Freigabe gilt 180 Tage. Sie können sie
          jederzeit hier widerrufen.
        </p>
        <a className="underline" href="/datenschutzerklarung">
          Datenschutzerklärung
        </a>
        <div className="mt-5 flex flex-wrap gap-3">
          <button className="btn-glass btn-primary" onClick={() => decide(false)}>
            Ablehnen
          </button>
          <button className="btn-glass btn-primary" onClick={() => decide(true)}>
            Erlauben
          </button>
        </div>
      </dialog>
    </>
  )
}

export function ConsentMap({ src }: { src: string }) {
  const [allowed, setAllowed] = useState(false)
  useEffect(() => {
    function read() {
      try {
        setAllowed(Number(localStorage.getItem(key)) > Date.now())
      } catch {
        setAllowed(false)
      }
    }
    const change = (e: Event) => setAllowed((e as CustomEvent<boolean>).detail)
    read()
    window.addEventListener('maps-decision', change)
    window.addEventListener('storage', read)
    return () => {
      window.removeEventListener('maps-decision', change)
      window.removeEventListener('storage', read)
    }
  }, [])
  if (!/^https:\/\/(www\.)?google\.(com|de)\/maps[/?]/i.test(src)) return null
  return allowed ? (
    <iframe
      src={src}
      title="Standort auf Google Maps"
      referrerPolicy="no-referrer"
      className="h-96 w-full"
    />
  ) : (
    <div className="p-8 text-center">
      <button
        className="btn-glass btn-primary"
        onClick={() => window.dispatchEvent(new Event('maps-settings'))}
      >
        Google Maps freigeben
      </button>
    </div>
  )
}
