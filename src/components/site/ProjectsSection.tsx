'use client'

import { motion, useReducedMotion } from 'framer-motion'

/*
 * "See what kids can build with ABITA."
 * Six real projects in two groups, "Built with rules" and "AI that learns", which quietly tell the curriculum's story.
 * Only projects that exist in the curriculum are named here.
 */

const EASE = [0.22, 1, 0.36, 1] as const

/* ───────────────────────── the project cards ───────────────────────── */

type Project = { emoji: string; title: string; body: string }

const GROUPS: { name: string; kind: 'rules' | 'ai'; projects: Project[] }[] = [
  {
    name: 'Built with rules',
    kind: 'rules',
    projects: [
      { emoji: '🏡', title: 'Smart Energy-Saving Room', body: 'Lights, fan and AC that switch on by themselves.' },
      { emoji: '🏥', title: 'Smart Hospital Emergency Door', body: 'Opens for doctors, or straight away in an emergency.' },
      { emoji: '🌿', title: 'Smart Greenhouse', body: 'Keeps plants cool when it gets too hot or too bright.' },
    ],
  },
  {
    name: 'AI that learns',
    kind: 'ai',
    projects: [
      { emoji: '🦁', title: 'Wildlife Animal Classifier', body: 'Teach AI to tell lions from tigers.' },
      { emoji: '📩', title: 'Spam Detector', body: 'Built first with rules, then with AI, to see why AI wins.' },
      { emoji: '📰', title: 'Fake News Detector', body: 'Train AI to spot fake headlines.' },
    ],
  },
]

const TAG = {
  rules: { pill: 'bg-violet-400/15 text-violet-100 ring-violet-300/25', dot: 'bg-violet-300', tile: 'from-violet-500/25 to-violet-500/5' },
  ai: { pill: 'bg-teal-400/15 text-teal-100 ring-teal-300/25', dot: 'bg-teal-300', tile: 'from-teal-400/25 to-teal-400/5' },
}

export default function ProjectsSection() {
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
    <section id="projects" aria-labelledby="projects-title" className="relative py-[clamp(72px,14svh,140px)]">
      <div className="mx-auto max-w-[1120px] px-6">
        <div className="mx-auto max-w-[780px] text-center">
          <motion.div {...reveal()} className="text-[13px] font-bold uppercase tracking-[0.16em] text-teal-200/80">
            Real-world problems. Young AI builders.
          </motion.div>
          <motion.h2
            {...reveal(0.05)}
            id="projects-title"
            className="mt-4 font-heading font-extrabold text-white"
            style={{ fontSize: 'clamp(32px, 5vw, 56px)', lineHeight: 1.06, letterSpacing: '-0.03em' }}
          >
            See what kids can build <span className="bg-gradient-to-r from-violet-300 via-fuchsia-200 to-teal-200 bg-clip-text text-transparent">with ABITA.</span>
          </motion.h2>
          <motion.p {...reveal(0.1)} className="mx-auto mt-6 max-w-[40rem] text-[clamp(17px,1.6vw,20px)] leading-[1.6] text-white/65">
            From smart homes to AI that spots fake news, children solve real-world problems through 60+ hands-on projects.
          </motion.p>
        </div>

        <div className="mt-[clamp(40px,7svh,64px)] space-y-10">
          {GROUPS.map((g, gi) => (
            <motion.div key={g.name} {...reveal(0.05 + gi * 0.08)}>
              <div className="mb-4 flex items-center gap-2.5">
                <span className={`h-2 w-2 rounded-full ${TAG[g.kind].dot}`} />
                <h3 className="font-heading text-[18px] font-extrabold text-white">{g.name}</h3>
                {gi === 1 && <span className="hidden text-[14px] text-white/45 sm:inline">· what comes next, once rules aren&apos;t enough</span>}
              </div>
              {/* a swipe row on phones, a grid from tablets up */}
              <ul className="-mx-6 flex snap-x snap-mandatory scroll-px-6 gap-4 overflow-x-auto px-6 pb-2 [scrollbar-width:none] md:mx-0 md:grid md:grid-cols-3 md:overflow-visible md:px-0 md:pb-0 [&::-webkit-scrollbar]:hidden">
                {g.projects.map((p) => (
                  <li key={p.title} className="w-[78%] flex-shrink-0 snap-start rounded-[24px] bg-white/[0.04] p-5 ring-1 ring-white/[0.08] sm:w-[46%] md:w-auto">
                    <div className={`flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br text-[28px] ring-1 ring-white/10 ${TAG[g.kind].tile}`}>{p.emoji}</div>
                    <div className="mt-4 flex items-center gap-2">
                      <span className={`rounded-full px-2.5 py-0.5 text-[11.5px] font-bold ring-1 ${TAG[g.kind].pill}`}>{g.kind === 'rules' ? 'Rules' : 'AI that learns'}</span>
                    </div>
                    <h4 className="mt-3 font-heading text-[19px] font-extrabold leading-snug text-white">{p.title}</h4>
                    <p className="mt-1.5 text-[15px] leading-[1.55] text-white/60">{p.body}</p>
                  </li>
                ))}
              </ul>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}
