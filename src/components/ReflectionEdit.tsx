import Link from 'next/link'

export function ReflectionEdit({ rowData }: { rowData: { id: number; day: number } }) {
  return (
    <Link
      href={'/admin/collections/ramadan-reflections/' + rowData.id}
      style={{
        display: 'inline-block',
        padding: '0.55rem 0.9rem',
        borderRadius: 6,
        background: '#086c57',
        color: 'white',
        fontWeight: 600,
        whiteSpace: 'nowrap',
        textDecoration: 'none',
      }}
    >
      Tag {rowData.day} · Bearbeiten
    </Link>
  )
}
