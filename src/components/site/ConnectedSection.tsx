'use client'

import { motion, useReducedMotion } from 'framer-motion'

/*
 * Section 5: how the curriculum connects, as one calm centred chain. The second half mirrors the first:
 * the limits of rules lead to machine learning; the limits of machine learning lead to using AI responsibly.
 * Amber dot = a limit children run into; teal dot = what they discover because of it.
 */

const EASE = [0.22, 1, 0.36, 1] as const

type Kind = 'build' | 'limit' | 'discover'
const STEPS: { title: string; body: string; kind: Kind }[] = [
  { title: 'Build rule-based systems', body: 'Children learn to solve problems using rules.', kind: 'build' },
  { title: 'Experience their limitations', body: 'Children encounter problems where writing rules becomes increasingly difficult.', kind: 'limit' },
  { title: 'Discover the need for machine learning', body: 'Children understand why machines need to learn from data.', kind: 'discover' },
  { title: 'Build machine learning systems', body: 'Children apply their understanding to build AI models.', kind: 'build' },
  { title: "Discover AI's limits", body: 'Children test their models, see AI make mistakes and learn how to improve it.', kind: 'limit' },
  { title: 'Use AI responsibly', body: 'Children learn to question AI, recognise bias and use it fairly, safely and honestly.', kind: 'discover' },
]

const DOT: Record<Kind, string> = {
  build: 'bg-violet-300 shadow-[0_0_0_5px_rgba(196,181,253,0.12)]',
  limit: 'bg-amber-300 shadow-[0_0_0_5px_rgba(252,211,77,0.14)]',
  discover: 'bg-teal-300 shadow-[0_0_0_5px_rgba(94,234,212,0.14)]',
}

export default function ConnectedSection() {
  const reduce = !!useReducedMotion()
  const reveal = (delay = 0) =>
    reduce
      ? {}
      : {
          initial: { opacity: 0, y: 20 },
          whileInView: { opacity: 1, y: 0 },
          viewport: { once: true, margin: '-10% 0px' },
          transition: { duration: 0.7, delay, ease: EASE },
        }

  return (
    <section id="connected" aria-labelledby="connected-title" className="relative py-[clamp(72px,14svh,140px)]">
      <div className="mx-auto max-w-[1120px] px-6">
        <div className="mx-auto max-w-[800px] text-center">
          <motion.h2
            {...reveal()}
            id="connected-title"
            className="font-heading font-extrabold text-white"
            style={{ fontSize: 'clamp(32px, 5vw, 56px)', lineHeight: 1.06, letterSpacing: '-0.03em' }}
          >
            It&apos;s not just the topics.{' '}
            <span className="bg-gradient-to-r from-violet-300 via-fuchsia-200 to-teal-200 bg-clip-text text-transparent">It&apos;s how they connect.</span>
          </motion.h2>
          <motion.p {...reveal(0.08)} className="mx-auto mt-6 max-w-[44rem] text-[clamp(17px,1.6vw,20px)] leading-[1.6] text-white/65">
            We don&apos;t simply introduce machine learning because it is an important AI topic. We first let children build rule-based systems,
            experience their limitations and discover why an alternative approach is needed.
          </motion.p>
        </div>

        <motion.div
          {...reveal(0.1)}
          className="mx-auto mt-[clamp(40px,8svh,64px)] max-w-[760px] rounded-[28px] bg-white/[0.03] px-6 py-10 ring-1 ring-white/[0.08] sm:px-12 sm:py-12"
        >
          <ol className="flex flex-col items-center text-center">
            {STEPS.map((s, i) => (
              <li key={s.title} className="flex flex-col items-center">
                <motion.div {...reveal(reduce ? 0 : 0.05 + i * 0.1)} className="flex flex-col items-center">
                  <span className={`mb-3 h-2.5 w-2.5 rounded-full ${DOT[s.kind]}`} aria-hidden />
                  <h3 className="font-heading text-[20px] font-extrabold tracking-[-0.01em] text-white">{s.title}</h3>
                  <p className="mt-1.5 max-w-[30rem] text-[16px] leading-[1.55] text-white/60">{s.body}</p>
                </motion.div>
                {i < STEPS.length - 1 && (
                  <span className="my-4 text-[15px] leading-none text-white/30" aria-hidden>
                    ↓
                  </span>
                )}
              </li>
            ))}
          </ol>

          <div className="mt-10 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 border-t border-white/[0.07] pt-6 text-[12.5px] font-semibold text-white/45">
            <span className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-amber-300" />A limit children run into
            </span>
            <span className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-teal-300" />
              What they discover because of it
            </span>
          </div>
        </motion.div>
      </div>
    </section>
  )
}
