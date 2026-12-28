'use client'

import Link from 'next/link'
import { motion, useReducedMotion } from 'framer-motion'
import { CURRICULUM } from '@/lib/site/curriculumData'

/*
 * The curriculum, chapter by chapter, each with its questions and what children come away with.
 * The chapter numbers shift from violet to teal to show the journey moving forward.
 * Home shows a teaser (the first chapters + a link); /curriculum shows them all.
 */

const EASE = [0.22, 1, 0.36, 1] as const
const TEASER = 6 // chapters shown on the home page

export { CURRICULUM, LAB_TOTALS, type Chapter } from '@/lib/site/curriculumData'

/** Small amber chip for chapters that aren't in the app yet. */
export function SoonChip() {
  return (
    <span className="inline-flex items-center rounded-full bg-amber-300/12 px-2.5 py-0.5 text-[11.5px] font-bold uppercase tracking-[0.08em] text-amber-200 ring-1 ring-amber-200/30">
      Coming soon
    </span>
  )
}

/** Violet (#a78bfa) → teal (#5eead4) across the chapters. */
export function stepColor(i: number, n: number) {
  const t = n <= 1 ? 0 : i / (n - 1)
  const a = [167, 139, 250]
  const b = [94, 234, 212]
  const c = a.map((v, k) => Math.round(v + (b[k] - v) * t))
  return `rgb(${c[0]}, ${c[1]}, ${c[2]})`
}

export default function CurriculumSection({ mode = 'teaser' }: { mode?: 'teaser' | 'full' }) {
  const reduce = !!useReducedMotion()
  const shown = mode === 'full' ? CURRICULUM : CURRICULUM.slice(0, TEASER)
  const Heading = mode === 'full' ? 'h1' : 'h2'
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
    <section id="curriculum" aria-labelledby="curriculum-title" className={`relative ${mode === 'full' ? 'pb-[clamp(56px,10svh,104px)] pt-[calc(64px+clamp(40px,10svh,104px))]' : 'py-[clamp(72px,14svh,140px)]'}`}>
      <div className="mx-auto max-w-[1120px] px-6">
        <div className="mx-auto max-w-[780px] text-center">
          <motion.div {...reveal()} className="text-[13px] font-bold uppercase tracking-[0.16em] text-teal-200/80">
            A purposefully designed learning journey
          </motion.div>
          <motion.div {...reveal(0.05)}>
          <Heading
            id="curriculum-title"
            className="mt-4 font-heading font-extrabold text-white"
            style={{ fontSize: 'clamp(32px, 5vw, 56px)', lineHeight: 1.06, letterSpacing: '-0.03em' }}
          >
            Learning AI, <span className="bg-gradient-to-r from-violet-300 via-fuchsia-200 to-teal-200 bg-clip-text text-transparent">one concept at a time.</span>
          </Heading>
          </motion.div>
          <motion.p {...reveal(0.1)} className="mx-auto mt-6 max-w-[42rem] text-[clamp(17px,1.6vw,20px)] leading-[1.6] text-white/65">
            ABITA comes with a structured AI curriculum designed for children aged 9–16. Each concept builds on the previous one, taking children
            from understanding the fundamentals of intelligence to building their own AI systems.
          </motion.p>
        </div>

        <ol className="mt-[clamp(40px,8svh,72px)] grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((c, i) => {
            const color = stepColor(i, CURRICULUM.length)
            return (
              <motion.li
                key={c.title}
                {...reveal(0.05 + (i % 3) * 0.08)}
                className="group flex flex-col rounded-[22px] bg-white/[0.04] p-5 ring-1 sm:rounded-[24px] sm:p-6 ring-white/[0.08] transition-colors duration-300 hover:bg-white/[0.06]"
              >
                <div className="flex items-center gap-3">
                  <span className="font-heading text-[26px] font-extrabold leading-none tabular-nums tracking-[-0.03em] sm:text-[34px]" style={{ color }}>
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  {/* phones: the title sits beside the number */}
                  <h3 className="font-heading text-[19px] font-extrabold leading-snug tracking-[-0.01em] text-white sm:hidden">{c.title}</h3>
                  <span className="hidden h-px flex-1 sm:block" style={{ background: `linear-gradient(to right, ${color}55, transparent)` }} aria-hidden />
                  {c.soon && <span className="ml-auto sm:ml-0"><SoonChip /></span>}
                </div>
                <h3 className="mt-5 hidden font-heading text-[20px] font-extrabold leading-snug tracking-[-0.01em] text-white sm:block">{c.title}</h3>
                <p className="mt-2.5 text-[15px] leading-[1.6] text-white/60">{c.questions}</p>
                <div className="mt-auto flex items-center gap-2 pt-4 text-[13px] sm:pt-5 font-semibold" style={{ color }}>
                  <span aria-hidden>→</span>
                  {c.outcome}
                </div>
              </motion.li>
            )
          })}
        </ol>

        {mode === 'teaser' && (
          <motion.div {...reveal(0.1)} className="mt-10 flex justify-center">
            <Link
              href="/curriculum"
              className="inline-flex h-12 items-center gap-2 rounded-full bg-white/[0.08] px-6 text-[15px] font-semibold text-white ring-1 ring-white/15 outline-none transition-colors hover:bg-white/[0.12] focus-visible:ring-2 focus-visible:ring-teal-300/70"
            >
              <span className="sm:hidden">See all {CURRICULUM.length} chapters</span>
              <span className="hidden sm:inline">See the full curriculum: all {CURRICULUM.length} chapters</span>
              <span aria-hidden>→</span>
            </Link>
          </motion.div>
        )}
      </div>
    </section>
  )
}
