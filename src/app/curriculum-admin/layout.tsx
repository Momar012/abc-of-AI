import type { Metadata } from 'next'

// Internal tool: never in search results.
export const metadata: Metadata = {
  title: { absolute: 'ABITA curriculum admin' },
  robots: { index: false, follow: false },
}

export default function CurriculumAdminLayout({ children }: { children: React.ReactNode }) {
  return children
}
