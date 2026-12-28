'use client'

import { motion, useReducedMotion } from 'framer-motion'
import { EarlyAccessUpdatesButton, TryAbitaButton } from '@/components/site/SiteButtons'

const EASE = [0.22, 1, 0.36, 1] as const

/** The home page's closing call to action, right after the safety section. */
export default function FinalCta() {
  const reduce = !!useReducedMotion()
  const reveal = (delay = 0) =>
    reduce
      ? {}
      : {
          initial: { opacity: 0, y: 24 },
          whileInView: { opacity: 1, y: 0 },
          viewport: { once: true, margin: '-10% 0px' },
          transition: { duration: 0.8, delay, ease: EASE },
        }

  return (
    <section aria-labelledby="start-title" className="relative overflow-hidden py-[clamp(72px,14svh,140px)]">
      <div aria-hidden className="pointer-events-none absolute left-1/2 top-1/2 h-[480px] w-[860px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-violet-500/[0.16] blur-[150px]" />
      <div className="relative mx-auto max-w-[820px] px-6 text-center">
        <motion.div {...reveal()} className="inline-flex items-center gap-2 rounded-full bg-teal-200/[0.07] px-3.5 py-1.5 text-[13px] font-semibold text-teal-100/90 ring-1 ring-teal-200/25">
          <span className="h-1.5 w-1.5 rounded-full bg-teal-300" /> Free · No sign-up needed
        </motion.div>
        <motion.h2
          {...reveal(0.05)}
          id="start-title"
          className="mt-5 font-heading font-extrabold text-white"
          style={{ fontSize: 'clamp(32px, 5vw, 56px)', lineHeight: 1.06, letterSpacing: '-0.03em' }}
        >
          Ready to build <span className="bg-gradient-to-r from-violet-300 via-fuchsia-200 to-teal-200 bg-clip-text text-transparent">your first AI?</span>
        </motion.h2>
        <motion.p {...reveal(0.1)} className="mx-auto mt-6 max-w-[34rem] text-[clamp(17px,1.6vw,20px)] leading-[1.6] text-white/65">
          Open ABITA in your browser and start building straight away. Want to hear about new chapters first? Join early access updates.
        </motion.p>
        <motion.div {...reveal(0.15)} className="mt-10 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
          <TryAbitaButton />
          <EarlyAccessUpdatesButton />
        </motion.div>
        <motion.p {...reveal(0.2)} className="mt-6 text-[14.5px] text-white/50">
          A school or teacher?{' '}
          <a href="/early-access?role=school-leader" className="font-semibold text-white/80 underline decoration-white/30 underline-offset-4 hover:decoration-white/70">
            Join as a pilot school
          </a>
        </motion.p>
      </div>
    </section>
  )
}
