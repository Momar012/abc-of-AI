import type { Metadata } from 'next'
import SiteHeader from '@/components/site/SiteHeader'
import SiteFooter from '@/components/site/SiteFooter'
import CurriculumSection from '@/components/site/CurriculumSection'
import ProjectsTable from '@/components/site/ProjectsTable'
import ConnectedSection from '@/components/site/ConnectedSection'
import FinalCta from '@/components/site/FinalCta'
import { CurriculumStructuredData } from '@/components/site/StructuredData'

export const metadata: Metadata = {
  title: 'Curriculum',
  alternates: { canonical: '/curriculum' },
  description:
    'ABITA’s AI curriculum for ages 9–16: 11 chapters, 31 guided labs and 32 challenge labs, from rules to machine learning to using AI responsibly.',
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
