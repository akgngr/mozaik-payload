'use client'
import { useState } from 'react'
import { impulses } from '@/lib/impulses'
export function Impulses({ initial }: { initial: number }) {
  const [i, set] = useState(initial)
  const [title, sura, verse, book, hadith] = impulses[i]
  return (
    <section
      className="relative mx-auto -mt-7 mb-10 rounded-3xl border border-[#eee5cf] bg-white p-6 shadow-sm md:p-9"
      aria-label="29 Tage Ramadan"
    >
      <div className="flex items-center justify-between gap-3">
        <button
          className="size-11 shrink-0 rounded-full bg-[#edf6f2] text-2xl"
          aria-label="Zurückblättern"
          onClick={() => set((i + 28) % 29)}
        >
          ←
        </button>
        <div aria-live="polite" className="text-center">
          <span className="text-xs font-bold uppercase tracking-[.2em] text-[#906029]">
            Tag {i + 1} / 29
          </span>
          <h2 className="font-serif text-2xl md:text-3xl">{title}</h2>
        </div>
        <button
          className="size-11 shrink-0 rounded-full bg-[#edf6f2] text-2xl"
          aria-label="Weiterblättern"
          onClick={() => set((i + 1) % 29)}
        >
          →
        </button>
      </div>
      <div className="mt-6 grid gap-5 md:grid-cols-2 md:divide-x md:divide-[#ddd5bd]">
        {[
          [verse, 'Koran · ' + sura],
          [hadith, 'Hadith · ' + book],
        ].map(([v, s]) => (
          <div className="px-3 md:px-6" key={s}>
            <p className="text-lg">{v}</p>
            <small className="mt-2 block font-semibold text-[#086c57]">{s} · sinngemäß</small>
          </div>
        ))}
      </div>
    </section>
  )
}
