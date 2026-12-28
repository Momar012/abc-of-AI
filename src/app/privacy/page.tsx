import type { Metadata } from 'next'
import SiteHeader from '@/components/site/SiteHeader'
import SiteFooter from '@/components/site/SiteFooter'
import { CONTACT_EMAIL } from '@/lib/site/forms'

export const metadata: Metadata = {
  title: 'Privacy | ABITA',
  description: 'What ABITA collects, and what it doesn’t.',
}

/*
 * Plain-language privacy policy. Keep it true: update it BEFORE adding analytics, accounts, payments or any new
 * place where data goes. (Draft written for the founders to review; not legal advice.)
 */
const UPDATED = '28 December 2026'

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-t border-white/[0.08] py-8">
      <h2 className="font-heading text-[22px] font-extrabold tracking-[-0.015em] text-white">{title}</h2>
      <div className="mt-3 space-y-3 text-[16.5px] leading-[1.7] text-white/70">{children}</div>
    </section>
  )
}

export default function PrivacyPage() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-[760px] px-6 pb-[clamp(72px,14svh,140px)] pt-[calc(64px+clamp(40px,10svh,96px))]">
        <div className="text-[13px] font-bold uppercase tracking-[0.16em] text-teal-200/80">Privacy</div>
        <h1 className="mt-4 font-heading font-extrabold text-white" style={{ fontSize: 'clamp(34px, 5vw, 52px)', lineHeight: 1.06, letterSpacing: '-0.03em' }}>
          Your privacy, in plain words.
        </h1>
        <p className="mt-4 text-[15px] text-white/50">Last updated {UPDATED}</p>
        <p className="mt-6 text-[17.5px] leading-[1.7] text-white/75">
          ABITA is made for children, so we keep things simple: children&apos;s work stays on their device, and we only collect what adults choose
          to send us.
        </p>

        <Section title="Children using ABITA">
          <p>Children don&apos;t need an account, an email address or a password to use ABITA.</p>
          <p>
            We don&apos;t collect children&apos;s names or personal details. Their projects are saved in the web browser on their own device, not
            on our servers. Clearing the browser&apos;s data removes them.
          </p>
          <p>There are no adverts in ABITA, and no generative AI chatbots: nothing inside ABITA chats with children.</p>
        </Section>

        <Section title="Early access sign-ups">
          <p>
            The early access form is for adults (18 or over). If you join, we collect your name, email address, whether you&apos;re a parent,
            teacher or school leader, your country, and optionally your children&apos;s age range or your school&apos;s name.
          </p>
          <p>
            We use this to run early access: to send you a welcome email and a guide to get started, to reply to you, and to understand who ABITA
            is helping. If you tick the box, we&apos;ll also send occasional updates and new challenges, and you can unsubscribe at any time.
          </p>
          <p>We never sell your details or share them for advertising.</p>
        </Section>

        <Section title="Feedback">
          <p>
            The feedback button inside ABITA sends us your message, whether you&apos;re a student, teacher or parent, and which part of ABITA you
            were using. It doesn&apos;t ask for names or email addresses, so please don&apos;t include personal details in your message.
          </p>
        </Section>

        <Section title="Where it’s stored">
          <p>
            Sign-ups and feedback are stored in a private spreadsheet used only by the ABITA team, kept in Google Sheets. Welcome emails are
            sent from our team&apos;s email account.
          </p>
        </Section>

        <Section title="Videos">
          <p>
            Some pages show YouTube videos. They use YouTube&apos;s privacy-enhanced mode and only load from YouTube when you press play.
          </p>
        </Section>

        <Section title="Analytics">
          <p>
            We don&apos;t use analytics today. If we add them to help improve ABITA, we&apos;ll update this page first and explain exactly what is
            collected.
          </p>
        </Section>

        <Section title="Your choices">
          <p>
            You can ask us to see, correct or delete anything you&apos;ve sent us, or to stop emails, at any time. Just write to{' '}
            <a href={`mailto:${CONTACT_EMAIL}`} className="font-semibold text-white underline decoration-white/30 underline-offset-4">
              {CONTACT_EMAIL}
            </a>
            .
          </p>
        </Section>

        <Section title="Who we are">
          <p>ABITA is made by AImySchool. Questions about this policy? Email us at the address above.</p>
        </Section>
      </main>
      <SiteFooter />
    </>
  )
}
