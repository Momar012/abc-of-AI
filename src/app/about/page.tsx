import type { Metadata } from 'next'
import SiteHeader from '@/components/site/SiteHeader'
import SiteFooter from '@/components/site/SiteFooter'
import AboutPage from '@/components/site/AboutPage'

export const metadata: Metadata = {
  title: { absolute: 'About ABITA: Learn AI by Building AI' },
  alternates: { canonical: '/about' },
  description:
    'Why we built ABITA, how children learn with it, and the team behind it. An AI learning playground for ages 9–16, shaped by real classrooms.',
}

/** abita.app/about */
export default function About() {
  return (
    <>
      <SiteHeader />
      <AboutPage />
      <SiteFooter />
    </>
  )
}
