'use client'

import { motion, useReducedMotion } from 'framer-motion'

/*
 * "Safe by design": what parents ask before they let a child in.
 * Every line here must stay true: update it before analytics, accounts or payments arrive.
 */

const EASE = [0.22, 1, 0.36, 1] as const
const GRAD = 'bg-gradient-to-r from-violet-300 via-fuchsia-200 to-teal-200 bg-clip-text text-transparent'

const SAFETY = [
  { icon: '🔓', title: 'No accounts', body: 'Children start straight away. No sign-up, no email, no password.' },
  { icon: '🛡️', title: 'No personal data', body: 'We don’t collect children’s names or details. Their projects are saved on their own device.' },
  { icon: '💬', title: 'No AI chatbots', body: 'There’s no generative AI inside ABITA. Children build and train their own AI; nothing chats with them.' },
  { icon: '🚫', title: 'No ads', body: 'No adverts and nothing to buy inside the app. Just learning.' },
]

export default function SafetySection() {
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
    <section id="safety" aria-labelledby="safety-title" className="relative py-[clamp(72px,14svh,140px)]">
      <div className="mx-auto max-w-[1120px] px-6">
        <div className="mx-auto max-w-[780px] text-center">
          <motion.div {...reveal()} className="text-[13px] font-bold uppercase tracking-[0.16em] text-teal-200/80">
            Safe by design
          </motion.div>
          <motion.h2
            {...reveal(0.05)}
            id="safety-title"
            className="mt-4 font-heading font-extrabold text-white"
            style={{ fontSize: 'clamp(32px, 5vw, 56px)', lineHeight: 1.06, letterSpacing: '-0.03em' }}
          >
            Built for children. <span className={GRAD}>Safe from the start.</span>
          </motion.h2>
        </div>
        <ul className="mt-[clamp(40px,7svh,64px)] grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {SAFETY.map((x, i) => (
            <motion.li
              key={x.title}
              {...reveal(0.05 + i * 0.06)}
              className="flex gap-4 rounded-[22px] bg-white/[0.04] p-5 ring-1 ring-white/[0.08] sm:block sm:rounded-[24px] sm:p-6"
            >
              <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl bg-teal-300/10 text-[22px] ring-1 ring-teal-200/20">
                <span aria-hidden>{x.icon}</span>
              </div>
              <div>
                <h3 className="font-heading text-[18px] font-extrabold leading-snug text-white sm:mt-4 sm:text-[19px]">{x.title}</h3>
                <p className="mt-1 text-[15px] leading-[1.55] text-white/65 sm:mt-1.5">{x.body}</p>
              </div>
            </motion.li>
          ))}
        </ul>
        <motion.p {...reveal(0.1)} className="mx-auto mt-8 max-w-[40rem] text-center text-[14.5px] leading-[1.6] text-white/50">
          In future, we plan to add analytics to help us improve ABITA. When we do, we&apos;ll explain exactly what is collected here first.
        </motion.p>
      </div>
    </section>
  )
}
