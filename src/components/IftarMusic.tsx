'use client'
import { useRef, useState } from 'react'

export function IftarMusic() {
  const player = useRef<HTMLAudioElement>(null)
  const [playing, setPlaying] = useState(false)
  const [failed, setFailed] = useState(false)
  async function toggle() {
    const audio = player.current
    if (!audio) return
    if (!audio.paused) return audio.pause()
    setFailed(false)
    audio.volume = 0.3
    try {
      await audio.play()
    } catch {
      setFailed(true)
    }
  }
  return (
    <>
      <audio
        ref={player}
        src="/iftar.mp3"
        loop
        preload="none"
        onPlaying={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      />
      <button
        type="button"
        onClick={toggle}
        className="rounded-full border border-amber-100/70 bg-black/40 px-5 py-3 font-semibold text-amber-100 hover:bg-black/60"
      >
        {playing ? 'Ⅱ Musik pausieren' : '♫ Musik starten'}
      </button>
      {failed && <span role="alert">Musik konnte nicht gestartet werden.</span>}
    </>
  )
}
