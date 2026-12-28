import type { Metadata } from 'next'

// The app itself: open to everyone, but kept out of search results so Google lists the website's pages instead.
export const metadata: Metadata = {
  title: { absolute: 'ABITA playground' },
  robots: { index: false, follow: true },
}

export default function DatasetBuilderLayout({ children }: { children: React.ReactNode }) {
  return children
}
