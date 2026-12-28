import type { Metadata } from 'next'
import SiteHeader from '@/components/site/SiteHeader'
import SiteFooter from '@/components/site/SiteFooter'
import CurriculumSection from '@/components/site/CurriculumSection'
import ProjectsTable from '@/components/site/ProjectsTable'
import ConnectedSection from '@/components/site/ConnectedSection'
import FinalCta from '@/components/site/FinalCta'
import { CurriculumStructuredData } from '@/components/site/StructuredData'

export const metadata: Metadata = {
  title: 'AI Literacy Curriculum for Kids and Schools (Ages 9–16)',
  alternates: { canonical: '/curriculum' },
  description:
    'A hands-on AI curriculum for schools and parents: 11 chapters, 31 guided labs and 32 challenge labs, from rule-based AI to machine learning and using AI responsibly. No coding needed.',
}

/** abita.app/curriculum */
export default function CurriculumPage() {
  return (
    <>
      <CurriculumStructuredData />
      <SiteHeader />
      <main>
        <CurriculumSection mode="full" />
        <ProjectsTable />
        <ConnectedSection />
        <FinalCta />
      </main>
      <SiteFooter />
    </>
  )
}
