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
  title: { absolute: 'Learn AI by Building AI: Hands-On AI Literacy for Kids | ABITA' },
  alternates: { canonical: '/' },
  description:
    'A free, hands-on AI literacy playground for kids aged 9–16. Children build, train and test their own AI, step by step. No coding needed.',
  openGraph: {
    title: 'ABITA: Learn AI by Building AI',
    description: 'A free, hands-on AI literacy playground for kids aged 9–16. Children build, train and test their own AI. No coding needed.',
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
