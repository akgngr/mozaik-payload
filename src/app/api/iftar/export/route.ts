import { report } from '@/lib/iftar-report'
import write from 'write-excel-file/node'
export async function GET(req: Request) {
  const data = await report(req.headers, Number(new URL(req.url).searchParams.get('event')))
  if (!data) return new Response(null, { status: 403 })
  if (!data.event) return new Response(null, { status: 404 })
  const sheets = data.sheets.map(({ sheet, data }) => ({
    sheet,
    data: data.map((row, i) =>
      row.map((value) => ({ value, type: String, fontWeight: i ? undefined : ('bold' as const) })),
    ),
    columns: data[0].map(() => ({ width: 26 })),
  }))
  const bytes = await write(sheets).toBuffer()
  return new Response(new Uint8Array(bytes), {
    headers: {
      'Content-Disposition': 'attachment; filename="Iftar-' + data.event.id + '.xlsx"',
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Cache-Control': 'private, no-store',
    },
  })
}
