'use client'

import { motion, useReducedMotion } from 'framer-motion'
import MethodDemo from './MethodDemo'

/*
 * Section 3: ABITA's method, Learn → Build → Challenge, played out with one real Chapter 5 thread
 * ("What Is a Label?" → Guided Lab 2: cats and dogs → Challenge Lab 2: cars and bikes). See MethodDemo.
 */

const EASE = [0.22, 1, 0.36, 1] as const

export default function MethodSection() {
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
    <section id="method" aria-labelledby="method-title" className="relative py-[clamp(72px,14svh,140px)]">
      <div className="mx-auto max-w-[1280px] px-6">
        <div className="mx-auto max-w-[760px] text-center">
          <motion.h2
            {...reveal()}
            id="method-title"
            className="font-heading font-extrabold text-white"
            style={{ fontSize: 'clamp(36px, 5.6vw, 64px)', lineHeight: 1.04, letterSpacing: '-0.035em' }}
          >
            Learn. Build. <span className="bg-gradient-to-r from-violet-300 via-fuchsia-200 to-teal-200 bg-clip-text text-transparent">Challenge.</span>
          </motion.h2>
          <motion.p {...reveal(0.08)} className="mx-auto mt-6 max-w-[38rem] text-[clamp(17px,1.6vw,20px)] leading-[1.6] text-white/65">
            Every concept follows the same three steps. Children understand an idea, use it with guidance, then prove it on a new problem by
            themselves.
          </motion.p>
        </div>

        <motion.div {...reveal(0.16)} className="mt-[clamp(36px,7svh,64px)]">
          <MethodDemo />
        </motion.div>
      </div>
    </section>
  )
}
