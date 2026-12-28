'use client'

import { motion, useReducedMotion } from 'framer-motion'
import PathPlaygroundDemo from './PathPlaygroundDemo'

/*
 * Section 2: the learning path and the playground together. The product window shows the chapter list driving the
 * canvas (see PathPlaygroundDemo); three plain benefits for parents and teachers follow.
 */

const EASE = [0.22, 1, 0.36, 1] as const

const BENEFITS = [
  { icon: '🧩', title: 'No setup', body: 'Lessons and the hands-on playground live in one place. Nothing else to install or connect.' },
  {
    icon: '🗺️',
    title: 'Nothing to plan',
    body: 'Every chapter is laid out step by step. Children can follow it alone, with a parent, or in class.',
  },
  { icon: '🛠️', title: 'Learning by doing', body: 'Every idea is practised the moment it is learned, so understanding sticks.' },
]

export default function LearningPathSection() {
  const reduce = !!useReducedMotion()
  const reveal = (delay = 0) =>
    reduce
      ? {}
      : {
          initial: { opacity: 0, y: 24 },
          whileInView: { opacity: 1, y: 0 },
          viewport: { once: true, margin: '-12% 0px' },
          transition: { duration: 0.8, delay, ease: EASE },
        }

  return (
    <section id="learning-path" aria-labelledby="learning-path-title" className="relative py-[clamp(72px,14svh,140px)]">
      <div className="mx-auto max-w-[1120px] px-6">
        <div className="mx-auto max-w-[760px] text-center">
          <motion.h2
            {...reveal()}
            id="learning-path-title"
            className="font-heading font-extrabold text-white"
            style={{ fontSize: 'clamp(32px, 5vw, 56px)', lineHeight: 1.06, letterSpacing: '-0.03em' }}
          >
            An AI playground with a{' '}
            <span className="bg-gradient-to-r from-violet-300 via-fuchsia-200 to-teal-200 bg-clip-text text-transparent">learning path</span>{' '}
            built in.
          </motion.h2>
          <motion.p {...reveal(0.08)} className="mx-auto mt-6 max-w-[40rem] text-[clamp(17px,1.6vw,20px)] leading-[1.6] text-white/65">
            ABITA brings together a structured AI curriculum and an interactive playground in one learning environment, where children can
            understand new concepts and immediately put them into practice.
          </motion.p>
        </div>

        <motion.div {...reveal(0.12)} className="mx-auto mt-[clamp(40px,8svh,72px)] max-w-[1040px]">
          <PathPlaygroundDemo />
        </motion.div>

        <div className="mx-auto mt-12 grid max-w-[1040px] gap-8 sm:grid-cols-3 sm:gap-10">
          {BENEFITS.map((b, i) => (
            <motion.div key={b.title} {...reveal(0.1 + i * 0.08)}>
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/[0.06] text-[22px] ring-1 ring-white/10">{b.icon}</div>
              <h3 className="mt-4 font-heading text-[20px] font-extrabold tracking-[-0.01em] text-white">{b.title}</h3>
              <p className="mt-2 text-[15.5px] leading-[1.6] text-white/60">{b.body}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}
