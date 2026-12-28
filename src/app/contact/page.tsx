import type { Metadata } from 'next'
import SiteHeader from '@/components/site/SiteHeader'
import SiteFooter from '@/components/site/SiteFooter'
import { CONTACT_EMAIL } from '@/lib/site/forms'

export const metadata: Metadata = {
  title: 'Contact',
  alternates: { canonical: '/contact' },
  description: 'Talk to the team behind ABITA about hands-on AI literacy for your school, your class or your child.',
}

const GRAD = 'bg-gradient-to-r from-violet-300 via-fuchsia-200 to-teal-200 bg-clip-text text-transparent'
const LINKEDIN = 'https://www.linkedin.com/in/omarafzal1/'
const MAIL = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent('Hello from the ABITA website')}`

/** abita.app/contact: one person, one email, simple. */
export default function ContactPage() {
  return (
    <>
      <SiteHeader />
      <main className="relative overflow-hidden">
        <div aria-hidden className="pointer-events-none absolute inset-0">
          <div className="absolute -left-40 -top-56 h-[640px] w-[640px] rounded-full bg-violet-500/25 blur-[140px]" />
          <div className="absolute right-[-200px] top-[40%] h-[520px] w-[720px] rounded-full bg-teal-400/[0.12] blur-[160px]" />
        </div>
        <div className="relative mx-auto max-w-[760px] px-6 pb-[clamp(72px,14svh,140px)] pt-[calc(64px+clamp(40px,10svh,104px))] text-center">
          <div className="text-[13px] font-bold uppercase tracking-[0.16em] text-teal-200/80">Contact</div>
          <h1 className="mt-5 font-heading font-extrabold text-white" style={{ fontSize: 'clamp(38px, 6vw, 64px)', lineHeight: 1.04, letterSpacing: '-0.035em' }}>
            Let&apos;s <span className={GRAD}>talk.</span>
          </h1>
          <p className="mx-auto mt-5 max-w-[32rem] text-[clamp(17px,1.6vw,19px)] leading-[1.6] text-white/65">
            A question, an idea, or ABITA for your school? Write to us. We read every message.
          </p>

          <div className="mx-auto mt-12 max-w-[520px] rounded-[28px] bg-white/[0.05] p-8 ring-1 ring-white/[0.1]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/team/omar.jpg" alt="Omar Afzal" width={112} height={112} className="mx-auto h-28 w-28 rounded-full object-cover ring-2 ring-white/15" />
            <h2 className="mt-5 font-heading text-[26px] font-extrabold tracking-[-0.02em] text-white">Omar Afzal</h2>
            <p className="mt-1 text-[15px] text-white/55">Co-creator of ABITA</p>

            <a
              href={MAIL}
              className="mt-7 inline-flex h-[52px] w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-violet-500 to-teal-400 px-7 text-[17px] font-semibold text-white shadow-[0_10px_30px_-8px_rgba(124,58,237,0.65)] outline-none transition-[filter] hover:brightness-110 focus-visible:ring-2 focus-visible:ring-white/80"
            >
              <span aria-hidden>✉️</span> Email us
            </a>
            <a href={MAIL} className="mt-2.5 block break-all py-1.5 text-[15.5px] font-semibold text-white/80 underline decoration-white/25 underline-offset-4 hover:decoration-white/70">
              {CONTACT_EMAIL}
            </a>
            <a
              href={LINKEDIN}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-white/[0.06] px-4 py-2 text-[14px] font-semibold text-white/85 ring-1 ring-white/10 outline-none transition-colors hover:bg-white/[0.12] hover:text-white focus-visible:ring-2 focus-visible:ring-teal-300/70"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" aria-hidden fill="currentColor">
                <path d="M20.45 20.45h-3.56v-5.57c0-1.33-.03-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28ZM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13ZM7.12 20.45H3.56V9h3.56v11.45ZM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0Z" />
              </svg>
              Connect on LinkedIn
              <span className="sr-only">(opens in a new tab)</span>
            </a>
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  )
}
