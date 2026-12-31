import { getPayload } from '@/lib/payload'
export async function Impulses({ dayIndex }: { dayIndex: number }) {
  const payload = await getPayload()
  const { docs } = await payload.find({
    collection: 'ramadan-reflections',
    where: { day: { equals: dayIndex + 1 } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  if (!docs[0]) return null
  const { title, sura, verse, book, hadith } = docs[0]
  return (
    <section
      className="relative mx-auto -mt-7 mb-10 rounded-3xl border border-[#eee5cf] bg-white p-6 shadow-sm md:p-9"
      aria-label="29 Tage Ramadan"
    >
      <div className="text-center">
        <span className="text-xs font-bold uppercase tracking-[.2em] text-[#906029]">
          Tag {dayIndex + 1} / 29
        </span>
        <h2 className="font-serif text-2xl md:text-3xl">{title}</h2>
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
