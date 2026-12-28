'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { welcomeEmbedUrl } from '@/lib/onboarding/config'
import { TryAbitaButton } from '@/components/site/SiteButtons'

/*
 * abita.app/about: a short, scannable story in the site's own theme.
 * Hero with the numbers → why we built it → what it is and how children learn → what makes it different →
 * the classroom story with the bootcamp video → the founders → the vision.
 */

const EASE = [0.22, 1, 0.36, 1] as const
const GRAD = 'bg-gradient-to-r from-violet-300 via-fuchsia-200 to-teal-200 bg-clip-text text-transparent'
const BODY = 'text-[clamp(17px,1.6vw,19px)] leading-[1.65] text-white/65'
const SECTION = 'py-[clamp(56px,10svh,104px)]'

const CONTACT_EMAIL = 'omar.afzal@planetbeyond.co.uk'
const SCHOOL_MAIL = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent('Bringing ABITA to our school')}`

const VIDEOS = [
  { id: '33N2n9e3JgI', title: 'Students in their own words', note: 'Student reviews from our AI Literacy Program' },
  { id: 'oM0QQ36mzu8', title: 'AI Hackathon highlights', note: 'Students building and presenting their AI projects' },
]

function useReveal() {
  const reduce = !!useReducedMotion()
  return (delay = 0) =>
    reduce
      ? {}
      : {
          initial: { opacity: 0, y: 24 },
          whileInView: { opacity: 1, y: 0 },
          viewport: { once: true, margin: '-10% 0px' },
          transition: { duration: 0.8, delay, ease: EASE },
        }
}

function Eyebrow({ children }: { children: React.ReactNode }) {
  return <div className="text-[13px] font-bold uppercase tracking-[0.16em] text-teal-200/80">{children}</div>
}

function H2({ children, id }: { children: React.ReactNode; id?: string }) {
  return (
    <h2 id={id} className="font-heading font-extrabold text-white" style={{ fontSize: 'clamp(30px, 4.6vw, 52px)', lineHeight: 1.06, letterSpacing: '-0.03em' }}>
      {children}
    </h2>
  )
}

/* ───────────────────────── bootcamp video: a picture until it's played ───────────────────────── */

function ClassroomVideo({ id, title }: { id: string; title: string }) {
  const [playing, setPlaying] = useState(false)
  const src = welcomeEmbedUrl(`https://www.youtube.com/watch?v=${id}`)
  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-[24px] bg-black ring-1 ring-white/10 shadow-[0_30px_80px_-30px_rgba(0,0,0,0.8)]">
      {playing && src ? (
        <iframe
          src={`${src}&autoplay=1`}
          title={title}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
          className="absolute inset-0 h-full w-full"
        />
      ) : (
        <button
          type="button"
          onClick={() => setPlaying(true)}
          aria-label={`Play video: ${title}`}
          className="group absolute inset-0 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-teal-300/80"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`}
            alt=""
            className="absolute inset-0 h-full w-full object-cover opacity-80 transition-opacity duration-300 group-hover:opacity-95"
          />
          <span className="absolute inset-0 bg-gradient-to-t from-[#100c26]/80 via-transparent to-transparent" />
          <span className="absolute left-1/2 top-1/2 flex h-[72px] w-[72px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 shadow-[0_10px_40px_rgba(0,0,0,0.5)] transition-transform duration-200 group-hover:scale-105">
            <svg width="24" height="26" viewBox="0 0 11 12" aria-hidden>
              <path d="M1 1.2v9.6a.6.6 0 0 0 .9.5l8.2-4.8a.6.6 0 0 0 0-1L1.9.7A.6.6 0 0 0 1 1.2Z" fill="#25226a" />
            </svg>
          </span>
        </button>
      )}
    </div>
  )
}

/* ───────────────────────── team ───────────────────────── */

const TEAM = [
  {
    name: 'Omar Afzal',
    initials: 'OA',
    photo: '/team/omar.jpg',
    linkedin: 'https://www.linkedin.com/in/omarafzal1/',
    focus: 'Product & classrooms',
    bio: 'Omar is where product design meets the classroom. He built edtech for 100+ schools, then turned bored AI lessons into ABITA.',
    tint: 'from-violet-500/40 to-fuchsia-400/30',
  },
  {
    name: 'Ahmer Mumtaz',
    initials: 'AM',
    photo: '/team/ahmer.jpg',
    linkedin: 'https://www.linkedin.com/in/ahmermumtaz/',
    focus: 'Learning science & AI',
    bio: 'Ahmer is where cognitive science meets AI. He co-created Teepee.ai, and designs ABITA so big ideas feel simple and stick.',
    tint: 'from-teal-400/40 to-sky-400/30',
  },
]

/** The photo if it's in /public/team, otherwise a tidy initials badge. */
function Portrait({ photo, initials, name, tint, size = 'lg' }: { photo: string; initials: string; name: string; tint: string; size?: 'sm' | 'lg' }) {
  const [failed, setFailed] = useState(false)
  const img = useRef<HTMLImageElement>(null)
  // The photo can fail before React is listening (it loads with the server HTML), so check once on mount too.
  useEffect(() => {
    const el = img.current
    if (el && el.complete && el.naturalWidth === 0) setFailed(true)
  }, [])
  return (
    <div className={`relative ${size === 'sm' ? 'h-12 w-12' : 'h-24 w-24'} flex-shrink-0 overflow-hidden rounded-full bg-gradient-to-br ring-1 ring-white/15 ${tint}`}>
      <span className={`absolute inset-0 flex items-center justify-center font-heading ${size === 'sm' ? 'text-[15px]' : 'text-[28px]'} font-extrabold text-white/90`}>{initials}</span>
      {!failed && (
        // eslint-disable-next-line @next/next/no-img-element
        <img ref={img} src={photo} alt={name} className="absolute inset-0 h-full w-full object-cover" onError={() => setFailed(true)} />
      )}
    </div>
  )
}

/* ───────────────────────── content ───────────────────────── */

const STATS = [
  { v: '1,200+', l: 'Students reached' },
  { v: '25+', l: 'Schools reached' },
  { v: '60+', l: 'Hands-on projects' },
  { v: '30+', l: 'Practical challenges' },
]

const BELIEFS = [
  { title: 'Understanding comes before using.', body: 'Children should know how AI makes decisions, not only how to ask it questions.' },
  { title: 'Children can do more than we think.', body: 'Give a 10-year-old the right tools and they’ll train a model before lunch.' },
  { title: 'Ideas first, code later.', body: 'Programming shouldn’t stand between a child and the concepts behind AI.' },
  { title: 'Mistakes are how everyone learns.', body: 'Machines learn from wrong answers, and so do children. We let both happen.' },
  { title: 'AI should be questioned, not just trusted.', body: 'We teach children to spot bias, check results and think about fairness.' },
]

const SKILLS = ['Critical thinking', 'Logical reasoning', 'Creativity', 'Problem-solving', 'Independent learning']

/** A key line of the founders' note, set apart so a skimming reader still catches it. */
function Callout({ children }: { children: React.ReactNode }) {
  return (
    <p className="!my-[1.4em] border-l-[3px] border-[#7c6fd6] pl-5 font-heading text-[1.12em] font-extrabold leading-[1.5] text-[#2b2754]">
      {children}
    </p>
  )
}

/** A quiet pause between the parts of the founders' note. */
function Break() {
  return (
    <div aria-hidden className="!my-[1.8em] flex justify-center gap-2">
      <span className="h-1.5 w-1.5 rounded-full bg-violet-300" />
      <span className="h-1.5 w-1.5 rounded-full bg-fuchsia-300" />
      <span className="h-1.5 w-1.5 rounded-full bg-teal-300" />
    </div>
  )
}

export default function AboutPage() {
  const reveal = useReveal()

  return (
    <main>
      {/* ── Hero ── */}
      <section className="relative overflow-hidden">
        <div aria-hidden className="pointer-events-none absolute inset-0">
          <div className="absolute -left-40 -top-56 h-[640px] w-[640px] rounded-full bg-violet-500/25 blur-[140px]" />
          <div className="absolute right-[-200px] top-[30%] h-[520px] w-[720px] rounded-full bg-teal-400/[0.12] blur-[160px]" />
        </div>
        <div className="relative mx-auto max-w-[960px] px-6 pb-[clamp(48px,9svh,96px)] pt-[calc(64px+clamp(40px,10svh,104px))] text-center">
          <motion.div {...reveal()}>
            <Eyebrow>About ABITA</Eyebrow>
          </motion.div>
          <motion.h1
            {...reveal(0.06)}
            className="mt-5 font-heading font-extrabold text-white"
            style={{ fontSize: 'clamp(38px, 6.6vw, 76px)', lineHeight: 1.04, letterSpacing: '-0.035em' }}
          >
            Every child should understand <span className={GRAD}>the AI shaping their lives.</span>
          </motion.h1>
          <motion.p {...reveal(0.12)} className={`mx-auto mt-7 max-w-[38rem] ${BODY}`}>
            ABITA is an interactive AI learning playground for children aged 9–16. A structured curriculum and a hands-on playground let them explore,
            experiment and build intelligent systems themselves, with no prior coding experience.
          </motion.p>
          <motion.dl
            {...reveal(0.18)}
            className="mx-auto mt-12 grid max-w-[880px] grid-cols-2 gap-y-8 sm:grid-cols-4 sm:divide-x sm:divide-white/10"
          >
            {STATS.map((s) => (
              <div key={s.l} className="flex flex-col items-center px-4">
                <dt className="order-2 mt-1.5 text-[13.5px] text-white/55">{s.l}</dt>
                <dd className="font-heading text-[clamp(30px,3.6vw,42px)] font-extrabold leading-none tracking-[-0.03em] text-white">{s.v}</dd>
              </div>
            ))}
          </motion.dl>
        </div>
      </section>

      {/* ── Our story: a note from the founders ── */}
      <section aria-labelledby="story-title" className={SECTION}>
        <div className="mx-auto max-w-[820px] px-6">
          <motion.h2 {...reveal()} id="story-title" className="text-center text-[13px] font-bold uppercase tracking-[0.16em] text-teal-200/80">
            Our story
          </motion.h2>

          <motion.article
            {...reveal(0.08)}
            aria-label="A note from Omar and Ahmer"
            className="relative mt-6 overflow-hidden rounded-[28px] bg-[#fbf8f2] px-[clamp(24px,6vw,64px)] pb-[clamp(32px,5vw,52px)] pt-[clamp(36px,5vw,56px)] text-[#2b2754] shadow-[0_40px_90px_-30px_rgba(0,0,0,0.7)]"
          >
            <div aria-hidden className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-violet-500 via-fuchsia-400 to-teal-400" />
            <span className="text-[12.5px] font-bold uppercase tracking-[0.16em] text-[#7c6fd6]">A note from our founders</span>

            {/* Short paragraphs, a comfortable line length, and a quiet break between each part of the story. */}
            <div className="mx-auto mt-7 max-w-[36rem] text-[clamp(17px,1.7vw,19px)] leading-[1.8] text-[#3d3866] [&_p+p]:mt-[1em]">
              <p className="font-heading text-[clamp(19px,2vw,22px)] font-bold italic text-[#2b2754]">Dear parents and teachers,</p>
              <p>
                When we first began working with schools in Attock, Pakistan, in collaboration with the local government, we wanted to understand
                how much children already knew about artificial intelligence.
              </p>
              <p>
                To our surprise, AI had already become a part of their everyday lives. They were using it to complete homework, find answers and
                even have personal conversations.
              </p>
              <p>
                But when we moved the conversation from what AI could do to how it actually worked, we noticed a striking gap. Children who were
                remarkably comfortable using AI had very little understanding of how it arrived at its answers, why it made mistakes or whether its
                responses could always be trusted.
              </p>

              <Callout>
                Most of them were learning to use AI. Very few were learning to{' '}
                <mark className="rounded bg-teal-200/70 px-1 text-[#2b2754]">understand it</mark>.
              </Callout>

              <p>
                As AI becomes more influential in children&apos;s lives, we believe that understanding it is fundamental to using it responsibly and
                thinking critically about its answers.
              </p>
              <p>So we set out to help children understand how AI actually works.</p>

              <Break />

              <p>
                Our initial approach was simple. We introduced fundamental AI concepts through videos, classroom discussions and interactive
                simulations.
              </p>
              <p className="font-bold text-[#2b2754]">But our first attempt didn&apos;t work.</p>
              <p>The feedback from teachers was clear: children wanted to learn AI, but they found the learning experience boring.</p>
              <p>
                And it made sense. We were trying to teach abstract concepts through an experience that was largely about consuming information.
              </p>
              <aside className="my-[1.4em] rounded-2xl bg-[#efeafb] px-5 py-4 text-[0.95em] leading-[1.75] text-[#3d3866] sm:px-6 sm:py-5">
                Take labelled data, for example. A child can learn what it means by watching a video. But the concept takes on an entirely
                different meaning when that child collects images of cats and dogs, labels them, trains an AI model and discovers how those examples
                influence what the machine learns.
              </aside>
              <p className="font-semibold text-[#2b2754]">Children needed to experience these concepts, not just learn about them.</p>

              <Break />

              <p>
                So we began looking for alternatives. We discovered some wonderful tools that allowed children to experiment with AI, but we
                struggled to find a structured learning path that connected these experiences and helped children progressively understand how AI
                works.
              </p>
              <p>
                At the same time, building AI through conventional programming often required children to navigate programming languages, syntax
                and complex technical tools before they could meaningfully explore the concepts themselves.
              </p>
              <p>We wondered whether there could be a better way.</p>
              <p className="!mt-[1.2em] py-1 text-center font-heading text-[clamp(23px,2.8vw,30px)] font-extrabold leading-[1.25] tracking-[-0.02em] text-[#2b2754]">
                What if children could learn AI by{' '}
                <mark className="whitespace-nowrap rounded bg-violet-200/80 px-1 text-[#2b2754]">building AI?</mark>
              </p>
              <p className="!mt-[1.2em]">
                We looked at how AI systems are actually built in the real world: collecting data, training models, testing predictions,
                discovering mistakes and improving models.
              </p>
              <p>We wanted children to experience these very same processes without first having to master complex programming.</p>
              <p>So we began building a visual AI playground with a structured learning path built in.</p>
              <p className="font-semibold text-[#2b2754]">And we took it back to the classrooms.</p>

              <Break />

              <p>This time, the experience was remarkably different.</p>
              <p>
                Parents waited outside because their children didn&apos;t want to stop. Children spent hours solving problems, returned with feedback
                and helped us shape the platform along the way.
              </p>
              <p>
                They were experiencing the very concepts they had previously found boring. They were experimenting, making discoveries and building
                AI applications of their own.
              </p>
              <p className="font-heading text-[1.15em] font-extrabold text-[#2b2754]">That&apos;s how ABITA came to life.</p>
              <p>
                We believe that when children build AI themselves, they begin to see it differently. They discover how it learns, why it makes
                mistakes and why its answers shouldn&apos;t always be taken at face value.
              </p>
              <p>Ultimately, we didn&apos;t build ABITA simply to teach children how to build AI.</p>

              <Callout>We built it to help them understand the technology that is increasingly shaping their lives.</Callout>
            </div>

            <div className="mx-auto mt-9 max-w-[36rem] border-t border-[#2b2754]/10 pt-7">
              <p className="font-heading text-[17px] italic text-[#5b5590]">With gratitude,</p>
              <div className="mt-4 flex flex-wrap items-center gap-x-10 gap-y-5">
                {TEAM.map((p) => (
                  <div key={p.name} className="flex items-center gap-3.5">
                    <Portrait photo={p.photo} initials={p.initials} name={p.name} tint={p.tint} size="sm" />
                    <div>
                      <div className="font-heading text-[22px] font-extrabold italic leading-none tracking-[-0.01em] text-[#2b2754]">{p.name}</div>
                      <div className="mt-1 text-[13px] text-[#6b6696]">Co-creator of ABITA</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </motion.article>

          <div className="mt-10 text-center">
            <Link
              href="/#method"
              className="inline-flex items-center gap-2 rounded-full bg-white/[0.06] px-5 py-2.5 text-[15px] font-semibold text-white/85 ring-1 ring-white/10 outline-none transition-colors hover:bg-white/[0.12] hover:text-white focus-visible:ring-2 focus-visible:ring-teal-300/70"
            >
              See how ABITA works <span aria-hidden>→</span>
            </Link>
          </div>
        </div>
      </section>

      {/* ── What we believe ── */}
      <section aria-labelledby="believe-title" className={SECTION}>
        <div className="mx-auto max-w-[920px] px-6">
          <motion.div {...reveal()} className="text-center">
            <Eyebrow>What we believe</Eyebrow>
            <div className="mt-4">
              <H2 id="believe-title">
                Five things <span className={GRAD}>we believe.</span>
              </H2>
            </div>
          </motion.div>
          <ol className="mt-[clamp(36px,6svh,56px)] divide-y divide-white/[0.08] border-y border-white/[0.08]">
            {BELIEFS.map((b, i) => (
              <motion.li key={b.title} {...reveal(0.04 + i * 0.05)} className="grid gap-x-8 gap-y-2 py-7 sm:grid-cols-[64px_minmax(0,1fr)_minmax(0,1fr)] sm:items-baseline">
                <span className={`font-heading text-[15px] font-extrabold tabular-nums ${GRAD}`}>{String(i + 1).padStart(2, '0')}</span>
                <h3 className="font-heading text-[clamp(21px,2.4vw,26px)] font-extrabold leading-[1.2] tracking-[-0.02em] text-white">{b.title}</h3>
                <p className="text-[16.5px] leading-[1.6] text-white/65">{b.body}</p>
              </motion.li>
            ))}
          </ol>
          <motion.div {...reveal(0.1)} className="mt-12 text-center">
            <p className="text-[15px] text-white/55">Along the way, children grow</p>
            <ul className="mt-4 flex flex-wrap justify-center gap-2.5">
              {SKILLS.map((s) => (
                <li key={s} className="rounded-full bg-white/[0.06] px-4 py-2 text-[14.5px] font-semibold text-white/85 ring-1 ring-white/10">
                  {s}
                </li>
              ))}
            </ul>
          </motion.div>
        </div>
      </section>

      {/* ── Classroom story + bootcamp video ── */}
      <section aria-labelledby="class-title" className={SECTION}>
        <div className="mx-auto max-w-[1120px] px-6">
          <div className="grid items-end gap-8 lg:grid-cols-[1.4fr_1fr] lg:gap-14">
            <motion.div {...reveal()}>
              <Eyebrow>From the classroom</Eyebrow>
              <h2 id="class-title" className="mt-4 font-heading text-[clamp(28px,3.6vw,42px)] font-extrabold leading-[1.1] tracking-[-0.03em] text-white">
                Shaped by real <span className={GRAD}>classroom experiences.</span>
              </h2>
              <p className="mt-5 max-w-[36rem] text-[16.5px] leading-[1.65] text-white/65">
                Through student bootcamps, teacher training and classroom implementations, we&apos;ve watched how children learn AI, where they
                struggle and what helps it click. That keeps shaping our curriculum, activities and playground.
              </p>
            </motion.div>
            <motion.dl {...reveal(0.06)} className="flex gap-10 lg:justify-end">
              {STATS.slice(0, 2).map((s) => (
                <div key={s.l} className="flex flex-col">
                  <dt className="order-2 mt-1.5 text-[13.5px] text-white/55">{s.l}</dt>
                  <dd className="font-heading text-[40px] font-extrabold leading-none tracking-[-0.03em] text-white">{s.v}</dd>
                </div>
              ))}
            </motion.dl>
          </div>
          <div className="mt-10 grid gap-6 md:grid-cols-2">
            {VIDEOS.map((v, i) => (
              <motion.figure key={v.id} {...reveal(0.08 + i * 0.08)}>
                <ClassroomVideo id={v.id} title={v.title} />
                <figcaption className="mt-3.5 px-1">
                  <div className="font-heading text-[17px] font-extrabold text-white">{v.title}</div>
                  <div className="mt-0.5 text-[14px] text-white/55">{v.note}</div>
                </figcaption>
              </motion.figure>
            ))}
          </div>
          <motion.p {...reveal(0.1)} className="mt-8 text-center text-[14.5px] text-white/55">
            ABITA is made by <span className="font-semibold text-white/80">AImySchool</span>, the team behind these classroom programmes.
          </motion.p>
        </div>
      </section>

      {/* ── Team ── */}
      <section aria-labelledby="team-title" className={SECTION}>
        <div className="mx-auto max-w-[1120px] px-6">
          <div className="mx-auto max-w-[760px] text-center">
            <motion.div {...reveal()}>
              <Eyebrow>The team behind Teepee.ai</Eyebrow>
            </motion.div>
            <motion.div {...reveal(0.04)} className="mt-4">
              <H2 id="team-title">
                We built for 100+ schools. <span className={GRAD}>Now we&apos;re building for curious kids.</span>
              </H2>
            </motion.div>
            <motion.p {...reveal(0.08)} className={`mx-auto mt-5 max-w-[34rem] ${BODY}`}>
              Two builders, one question: what if children learned AI by actually building it?
            </motion.p>
          </div>
          <div className="mt-[clamp(36px,6svh,56px)] grid gap-5 md:grid-cols-2">
            {TEAM.map((p, i) => (
              <motion.article key={p.name} {...reveal(0.05 + i * 0.08)} className="flex flex-col rounded-[28px] bg-white/[0.04] p-6 ring-1 ring-white/[0.08] sm:p-7">
                <div className="flex items-center gap-5">
                  <Portrait photo={p.photo} initials={p.initials} name={p.name} tint={p.tint} />
                  <div>
                    <h3 className="font-heading text-[23px] font-extrabold tracking-[-0.02em] text-white">{p.name}</h3>
                    <p className="mt-0.5 text-[14px] text-white/55">Co-creator of Teepee.ai and ABITA</p>
                    <p className="mt-1.5 inline-flex rounded-full bg-white/[0.06] px-2.5 py-0.5 text-[12px] font-semibold text-teal-100/90 ring-1 ring-white/10">{p.focus}</p>
                  </div>
                </div>
                <p className="mt-5 flex-1 text-[16.5px] leading-[1.6] text-white/75">{p.bio}</p>
                <a
                  href={p.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-5 inline-flex w-fit items-center gap-2 rounded-full bg-white/[0.06] px-4 py-2 text-[14px] font-semibold text-white/85 ring-1 ring-white/10 outline-none transition-colors hover:bg-white/[0.12] hover:text-white focus-visible:ring-2 focus-visible:ring-teal-300/70"
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" aria-hidden fill="currentColor">
                    <path d="M20.45 20.45h-3.56v-5.57c0-1.33-.03-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28ZM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13ZM7.12 20.45H3.56V9h3.56v11.45ZM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0Z" />
                  </svg>
                  LinkedIn
                  <span className="sr-only">: {p.name} (opens in a new tab)</span>
                </a>
              </motion.article>
            ))}
          </div>
          <motion.p {...reveal(0.1)} className="mt-8 text-center text-[14.5px] text-white/55">
            No accounts, no ads, no chatbots.{' '}
            <Link href="/#safety" className="font-semibold text-white/80 underline decoration-white/30 underline-offset-4 hover:decoration-white/70">
              Built safe for children
            </Link>
            .
          </motion.p>
        </div>
      </section>

      {/* ── Vision ── */}
      <section aria-labelledby="vision-title" className="relative overflow-hidden py-[clamp(72px,14svh,140px)]">
        <div aria-hidden className="pointer-events-none absolute left-1/2 top-1/2 h-[520px] w-[900px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-violet-500/[0.14] blur-[160px]" />
        <div className="relative mx-auto max-w-[860px] px-6 text-center">
          <motion.div {...reveal()}>
            <Eyebrow>Our vision</Eyebrow>
          </motion.div>
          <motion.h2
            {...reveal(0.05)}
            id="vision-title"
            className="mt-6 font-heading font-extrabold text-white"
            style={{ fontSize: 'clamp(30px, 4.6vw, 52px)', lineHeight: 1.12, letterSpacing: '-0.03em' }}
          >
            A generation that doesn&apos;t simply use AI, but <span className={GRAD}>understands it, questions it and builds with it.</span>
          </motion.h2>
          <motion.p {...reveal(0.1)} className={`mx-auto mt-7 max-w-[36rem] ${BODY}`}>
            Children shouldn&apos;t just grow up in a world shaped by AI. <span className="text-white">They should be equipped to help shape it.</span>
          </motion.p>
          <motion.p
            {...reveal(0.13)}
            className="mt-10 font-heading text-[clamp(22px,2.6vw,28px)] font-extrabold tracking-[-0.02em] text-white"
          >
            Learn AI by <span className={GRAD}>Building AI.</span>
          </motion.p>
          <motion.div {...reveal(0.16)} className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <TryAbitaButton />
            <a
              href={SCHOOL_MAIL}
              className="inline-flex h-[52px] items-center justify-center gap-2 rounded-full bg-white/[0.07] px-7 text-[17px] font-semibold text-white ring-1 ring-white/15 outline-none transition-colors duration-200 hover:bg-white/[0.13] focus-visible:ring-2 focus-visible:ring-white/80"
            >
              <span aria-hidden>🏫</span> Bring ABITA to your school
            </a>
          </motion.div>
          <motion.p {...reveal(0.2)} className="mt-8 text-[14.5px] text-white/55">
            Questions? Write to us at{' '}
            <a href={`mailto:${CONTACT_EMAIL}`} className="inline-block py-2 font-semibold text-white/85 underline decoration-white/30 underline-offset-4 hover:decoration-white/70">
              {CONTACT_EMAIL}
            </a>
          </motion.p>
        </div>
      </section>
    </main>
  )
}
