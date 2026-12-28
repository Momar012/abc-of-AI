import type { Metadata } from 'next'
import SiteHeader from '@/components/site/SiteHeader'
import SiteFooter from '@/components/site/SiteFooter'
import EarlyAccessPage from '@/components/site/EarlyAccessPage'

export const metadata: Metadata = {
  title: 'Join early access | ABITA',
  description: 'Join ABITA early access: free while we’re in early access, for parents, teachers and schools.',
}

export default function Page() {
  return (
    <>
      <SiteHeader />
      <EarlyAccessPage />
      <SiteFooter />
    </>
  )
}
