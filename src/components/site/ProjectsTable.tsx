'use client'

import { motion, useReducedMotion } from 'framer-motion'
import { CURRICULUM, LAB_TOTALS, SoonChip, stepColor, type Chapter } from './CurriculumSection'

/*
 * "Projects your students will build": every chapter with its guided and challenge labs.
 * Desktop: a real table. Phones and tablets: one card per chapter. Same data as the curriculum cards.
 */

const EASE = [0.22, 1, 0.36, 1] as const
const GRAD = 'bg-gradient-to-r from-violet-300 via-fuchsia-200 to-teal-200 bg-clip-text text-transparent'

const PILL = {
  guided: 'bg-violet-400/[0.14] text-violet-100 ring-violet-300/25',
  challenge: 'bg-teal-400/[0.13] text-teal-50 ring-teal-300/25',
}

function Pills({ names, more, kind }: { names: string[]; more?: number; kind: 'guided' | 'challenge' }) {
  if (!names.length) return <span className="text-[14px] italic text-white/40">Concept chapter</span>
  return (
    <ul className="flex flex-wrap gap-1.5">
      {names.map((n) => (
        <li key={n} className={`rounded-full px-2.5 py-1 text-[13px] font-semibold leading-none ring-1 ${PILL[kind]}`}>
          {n}
        </li>
      ))}
      {more ? <li className="rounded-full px-2 py-1 text-[13px] font-semibold leading-none text-white/45">+{more} more</li> : null}
    </ul>
  )
}

function ChapterName({ c, i }: { c: Chapter; i: number }) {
  const color = stepColor(i, CURRICULUM.length)
  return (
    <div className="flex gap-3.5">
      <span className="w-7 flex-shrink-0 font-heading text-[20px] font-extrabold leading-[1.25] tabular-nums" style={{ color }}>
        {String(i + 1).padStart(2, '0')}
      </span>
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-heading text-[17px] font-extrabold leading-snug text-white">{c.title}</span>
          {c.soon && <SoonChip />}
        </div>
        <div className="mt-0.5 text-[13.5px] leading-snug text-white/50">{c.subtitle}</div>
      </div>
    </div>
  )
}

export default function ProjectsTable() {
  const reduce = !!useReducedMotion()
  const reveal = (delay = 0) =>
    reduce
      ? {}
      : {
          initial: { opacity: 0, y: 24 },
          whileInView: { opacity: 1, y: 0 },
          viewport: { once: true, margin: '-8% 0px' },
          transition: { duration: 0.8, delay, ease: EASE },
        }

  return (
    <section id="projects-table" aria-labelledby="projects-table-title" className="relative py-[clamp(56px,10svh,104px)]">
      <div className="mx-auto max-w-[1120px] px-6">
        <div className="mx-auto max-w-[780px] text-center">
          <motion.div {...reveal()} className="text-[13px] font-bold uppercase tracking-[0.16em] text-teal-200/80">
            The learning path
          </motion.div>
          <motion.h2
            {...reveal(0.05)}
            id="projects-table-title"
            className="mt-4 font-heading font-extrabold text-white"
            style={{ fontSize: 'clamp(30px, 4.6vw, 52px)', lineHeight: 1.06, letterSpacing: '-0.03em' }}
          >
            Projects your students <span className={GRAD}>will build.</span>
          </motion.h2>
          <motion.p {...reveal(0.1)} className="mx-auto mt-5 max-w-[40rem] text-[clamp(17px,1.6vw,19px)] leading-[1.6] text-white/65">
            Every chapter turns an idea into something students make. Guided labs walk them through step by step. Challenge labs ask them to
            solve it on their own.
          </motion.p>
          <motion.dl {...reveal(0.14)} className="mx-auto mt-9 flex max-w-[560px] justify-center divide-x divide-white/10">
            {[
              { v: LAB_TOTALS.chapters, l: 'chapters', c: 'text-white' },
              { v: LAB_TOTALS.guided, l: 'guided labs', c: 'text-violet-200' },
              { v: LAB_TOTALS.challenge, l: 'challenge labs', c: 'text-teal-200' },
            ].map((s) => (
              <div key={s.l} className="flex flex-1 flex-col items-center px-4">
                <dt className="order-2 mt-1 text-[13.5px] text-white/55">{s.l}</dt>
                <dd className={`font-heading text-[clamp(30px,3.4vw,40px)] font-extrabold leading-none tracking-[-0.03em] ${s.c}`}>{s.v}</dd>
              </div>
            ))}
          </motion.dl>
        </div>

        {/* desktop: the table */}
        <motion.div {...reveal(0.1)} className="mt-12 hidden overflow-hidden rounded-[28px] bg-white/[0.035] ring-1 ring-white/[0.09] lg:block">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-white/[0.09] bg-white/[0.03] text-[12px] font-bold uppercase tracking-[0.14em]">
                <th scope="col" className="w-[34%] px-7 py-4 text-white/50">Chapter</th>
                <th scope="col" className="w-[33%] px-5 py-4 text-violet-200/80">
                  <span className="mr-2 inline-block h-2 w-2 rounded-full bg-violet-300 align-middle" />
                  Guided labs
                </th>
                <th scope="col" className="w-[33%] px-5 py-4 text-teal-200/80">
                  <span className="mr-2 inline-block h-2 w-2 rounded-full bg-teal-300 align-middle" />
                  Challenge labs
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {CURRICULUM.map((c, i) => (
                <tr key={c.title} className={`align-top transition-colors hover:bg-white/[0.025] ${c.soon ? 'opacity-80' : ''}`}>
                  <th scope="row" className="px-7 py-5 font-normal">
                    <ChapterName c={c} i={i} />
                  </th>
                  {c.concept ? (
                    <td colSpan={2} className="px-5 py-5">
                      <span className="inline-flex items-center gap-2 text-[14.5px] text-white/50">
                        <span className="italic">Concept chapter</span>
                        <span aria-hidden className="text-white/25">·</span>
                        {c.concept}
                      </span>
                    </td>
                  ) : (
                    <>
                      <td className="px-5 py-5">
                        <Pills names={c.guided} more={c.guidedMore} kind="guided" />
                      </td>
                      <td className="px-5 py-5">
                        <Pills names={c.challenge} more={c.challengeMore} kind="challenge" />
                      </td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </motion.div>

        {/* phones and tablets: one card per chapter */}
        <ol className="mt-10 grid gap-3 sm:grid-cols-2 lg:hidden">
          {CURRICULUM.map((c, i) => (
            <motion.li key={c.title} {...reveal(0.03)} className="rounded-[22px] bg-white/[0.04] p-5 ring-1 ring-white/[0.08]">
              <ChapterName c={c} i={i} />
              {c.concept ? (
                <p className="mt-4 text-[14.5px] text-white/50">
                  <span className="italic">Concept chapter</span> · {c.concept}
                </p>
              ) : (
                <div className="mt-4 space-y-3">
                  <div>
                    <div className="mb-1.5 text-[11.5px] font-bold uppercase tracking-[0.14em] text-violet-200/75">Guided labs</div>
                    <Pills names={c.guided} more={c.guidedMore} kind="guided" />
                  </div>
                  <div>
                    <div className="mb-1.5 text-[11.5px] font-bold uppercase tracking-[0.14em] text-teal-200/75">Challenge labs</div>
                    <Pills names={c.challenge} more={c.challengeMore} kind="challenge" />
                  </div>
                </div>
              )}
            </motion.li>
          ))}
        </ol>

        <p className="mt-6 text-center text-[13.5px] text-white/45">A selection of projects is shown. Names are student-facing project titles.</p>
      </div>
    </section>
  )
}
