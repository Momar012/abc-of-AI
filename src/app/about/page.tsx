import type { Metadata } from 'next'
import SiteHeader from '@/components/site/SiteHeader'
import SiteFooter from '@/components/site/SiteFooter'
import AboutPage from '@/components/site/AboutPage'

export const metadata: Metadata = {
  title: { absolute: 'About ABITA: Why We Teach AI Literacy by Building AI' },
  alternates: { canonical: '/about' },
  description:
    'Why we built ABITA: what we learned teaching AI in classrooms in Attock, Pakistan, what we believe about AI literacy, and the team behind it.',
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
