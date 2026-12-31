import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { report } from '@/lib/iftar-report'
export const metadata = { robots: { index: false, follow: false } }
export default async function Team({ searchParams }: { searchParams: Promise<{ event?: string }> }) {
  const result = await report(await headers(), Number((await searchParams).event))
  if (!result) redirect('/admin/login')
  const { events, event, sheets, used } = result
  if (!event) return <p>Noch kein Iftar angelegt.</p>
  return (
    <div className="mx-auto max-w-7xl px-6 py-12">
      <a href="/admin/collections/iftar-bookings">← Payload</a>
      <h1 className="my-5 font-display text-4xl">Gästeübersicht</h1>
      <form>
        <select className="max-w-full rounded-xl border p-3" name="event" defaultValue={event.id}>
          {events.map((e) => (
            <option key={e.id} value={e.id}>
              {e.title} · {e.start.toLocaleDateString('de-DE', { timeZone: 'Europe/Berlin' })}
            </option>
          ))}
        </select>
        <button className="ml-3 underline">Anzeigen</button>
      </form>
      <p className="my-5 text-lg">
        {used} von {event.capacity} Plätzen belegt · {Math.max(0, event.capacity - used)} frei
      </p>
      <a href={'/api/iftar/export?event=' + event.id} className="btn-glass btn-primary">
        Excel herunterladen
      </a>
      {sheets.map(({ sheet, data }) => (
        <details open={sheet === 'Gästeliste'} key={sheet} className="mt-6 rounded-xl bg-white p-5">
          <summary className="cursor-pointer font-bold">
            {sheet} ({data.length - 1})
          </summary>
          <div className="overflow-auto">
            <table className="mt-3 w-full text-left">
              {data.map((row, i) => (
                <tbody key={i}>
                  <tr className={i ? 'border-b' : 'bg-teal-900 font-bold text-white'}>
                    {row.map((v, j) => (
                      <td key={j} className="p-3">
                        {v}
                      </td>
                    ))}
                  </tr>
                </tbody>
              ))}
            </table>
          </div>
        </details>
      ))}
    </div>
  )
}
