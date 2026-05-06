import { RevisionHub } from '@/components/revision/RevisionHub'

export default function HomePage() {
  return (
    <main className="h-screen overflow-hidden" style={{ background: 'var(--background)' }}>
      <RevisionHub />
    </main>
  )
}
