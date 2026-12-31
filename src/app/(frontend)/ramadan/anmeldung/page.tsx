import { Manage } from '@/components/IftarForm'
export const metadata = { title: 'Anmeldung verwalten', robots: { index: false, follow: false } }
export default function Page() {
  return (
    <div className="mx-auto max-w-6xl px-3 py-12">
      <Manage />
    </div>
  )
}
