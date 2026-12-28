import type { Metadata } from 'next'
import SiteHeader from '@/components/site/SiteHeader'
import Hero from '@/components/site/Hero'
import LearningPathSection from '@/components/site/LearningPathSection'
import MethodSection from '@/components/site/MethodSection'
import CurriculumSection from '@/components/site/CurriculumSection'
import ProjectsSection from '@/components/site/ProjectsSection'
import SafetySection from '@/components/site/SafetySection'
import FinalCta from '@/components/site/FinalCta'
import SiteFooter from '@/components/site/SiteFooter'
import { HomeStructuredData } from '@/components/site/StructuredData'

export const metadata: Metadata = {
  title: { absolute: 'ABITA: Learn AI by Building AI' },
  alternates: { canonical: '/' },
  description:
    'An AI learning playground for ages 9–16. Children understand how AI works by building their own AI systems: no coding experience needed.',
  openGraph: {
    title: 'ABITA: Learn AI by Building AI',
    description: 'An AI learning playground for ages 9–16. Kids build, train and test their own AI.',
    type: 'website',
    url: '/',
  },
}

/** abita.app: the website. The app itself lives at /dataset-builder. */
export default function Home() {
  return (
    <>
      <HomeStructuredData />
      <SiteHeader />
      <main>
        <Hero />
        <LearningPathSection />
        <MethodSection />
        <CurriculumSection mode="teaser" />
        <ProjectsSection />
        <SafetySection />
        <FinalCta />
      </main>
      <SiteFooter />
    </>
  )
}
