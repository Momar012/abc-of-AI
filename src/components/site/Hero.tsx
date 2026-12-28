'use client'

import { useEffect, useRef, useState } from 'react'
import { motion, useInView, useReducedMotion } from 'framer-motion'
import VideoLightbox from './VideoLightbox'
import { welcomeEmbedUrl } from '@/lib/onboarding/config'
import { TryAbitaButton } from '@/components/site/SiteButtons'

const STATS: Array<{ value: number | null; suffix?: string; text?: string; label: string }> = [
  { value: 60, suffix: '+', label: 'Hands-on projects' },
  { value: 30, suffix: '+', label: 'Practical challenges' },
  { value: null, text: 'Zero', label: 'Prior coding experience required' },
]

/** A number that counts up once, the first time it scrolls into view. */
function CountUp({ to, suffix = '' }: { to: number; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true, margin: '-10% 0px' })
  const reduce = useReducedMotion()
  const [n, setN] = useState(reduce ? to : 0)
  useEffect(() => {
    if (!inView || reduce) {
      if (reduce) setN(to)
      return
    }
    let raf = 0
    const start = performance.now()
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / 1200)
      setN(Math.round(to * (1 - Math.pow(1 - p, 3))))
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [inView, reduce, to])
  return (
    <span ref={ref} className="tabular-nums">
      {n}
      {suffix}
    </span>
  )
}

export default function Hero() {
  const [videoOpen, setVideoOpen] = useState(false)
  const howRef = useRef<HTMLButtonElement>(null)

  // A CSS fade-up (see .hero-rise in globals.css): it plays as soon as the page paints, without waiting for
  // JavaScript, so the hero is never blank on a slow phone connection. Reduced motion: no animation.
  const rise = (delay: number) => ({ 'data-rise': '', style: { animationDelay: `${delay}s` } })

  return (
    <section className="relative overflow-hidden">
      {/* Atmosphere: two soft glows and a faint canvas grid that fades out */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute -left-40 -top-56 h-[640px] w-[640px] rounded-full scale-125 [background:radial-gradient(closest-side,rgba(139,92,246,0.25),transparent)]" />
        <div className="absolute left-1/2 top-[52%] h-[560px] w-[900px] -translate-x-1/2 rounded-full scale-125 [background:radial-gradient(closest-side,rgba(45,212,191,0.13),transparent)]" />
        <div
          className="absolute inset-0 opacity-60"
          style={{
            backgroundImage: 'radial-gradient(rgba(255,255,255,0.07) 1px, transparent 1px)',
            backgroundSize: '26px 26px',
            maskImage: 'radial-gradient(ellipse 70% 55% at 50% 30%, black 20%, transparent 75%)',
            WebkitMaskImage: 'radial-gradient(ellipse 70% 55% at 50% 30%, black 20%, transparent 75%)',
          }}
        />
      </div>

      <div className="relative mx-auto max-w-[1120px] px-6 pt-[calc(64px+clamp(24px,6svh,72px))] text-center">
        <motion.p
          {...rise(0)}
          className="inline-flex items-center rounded-full px-3.5 py-1.5 text-[13px] font-medium tracking-wide text-teal-100/90 ring-1 ring-teal-200/25 bg-teal-200/[0.06]"
        >
          <span className="mr-2 inline-flex items-center gap-1.5 whitespace-nowrap font-semibold text-teal-100">
            <span className="h-1.5 w-1.5 rounded-full bg-teal-300" />
            Free
          </span>
          <span aria-hidden className="mr-2 text-white/25">·</span>
          <span className="whitespace-nowrap sm:hidden">Ages 9–16</span>
          <span className="hidden sm:inline">An AI learning playground for ages 9–16</span>
        </motion.p>

        <motion.h1
          data-rise=""
          className="mx-auto mt-[clamp(14px,3svh,28px)] font-heading font-extrabold text-white"
          // Width-led on phones (about 48 px), height-led on short laptops/Chromebooks, never above 96 px.
          style={{ fontSize: 'clamp(42px, min(12.5vw, 12.5svh), 96px)', lineHeight: 1.02, letterSpacing: '-0.035em', animationDelay: '0.08s' }}
        >
          Learn AI
          <br />
          by{' '}
          <span className="bg-gradient-to-r from-violet-300 via-fuchsia-200 to-teal-200 bg-clip-text text-transparent">
            Building AI.
          </span>
        </motion.h1>

        <motion.p
          {...rise(0.16)}
          className="mx-auto mt-[clamp(14px,3svh,28px)] max-w-[34rem] text-[clamp(17px,2.4svh,21px)] leading-[1.55] text-white/65"
        >
          ABITA helps children understand how AI works by building their own AI systems.
        </motion.p>

        <motion.div
          {...rise(0.24)}
          className="mt-[clamp(20px,4.5svh,40px)] flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4"
        >
          <TryAbitaButton />
          <button
            ref={howRef}
            onClick={() => setVideoOpen(true)}
            className="group inline-flex h-[52px] items-center justify-center gap-2.5 rounded-full px-5 text-[17px] font-semibold text-white/85 transition-colors hover:text-white outline-none focus-visible:ring-2 focus-visible:ring-teal-300/70"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 ring-1 ring-white/15 transition-colors group-hover:bg-white/[0.16]">
              <svg width="11" height="12" viewBox="0 0 11 12" aria-hidden>
                <path d="M1 1.2v9.6a.6.6 0 0 0 .9.5l8.2-4.8a.6.6 0 0 0 0-1L1.9.7A.6.6 0 0 0 1 1.2Z" fill="currentColor" />
              </svg>
            </span>
            See How It Works
          </button>
        </motion.div>

        {/* Stats */}
        <motion.dl
          {...rise(0.32)}
          className="mx-auto mt-[clamp(40px,8svh,80px)] grid max-w-[880px] grid-cols-3 divide-x divide-white/10 pb-[clamp(56px,10svh,104px)]"
        >
          {STATS.map((s) => (
            <div key={s.label} className="flex flex-col items-center px-2 py-2 sm:px-6">
              <dt className="order-2 mt-2 max-w-[14rem] text-[13px] leading-snug text-white/55 sm:text-[14px]">{s.label}</dt>
              <dd className="order-1 font-heading text-[clamp(30px,5vw,56px)] font-extrabold leading-none tracking-[-0.03em] text-white">
                {s.value === null ? s.text : <CountUp to={s.value} suffix={s.suffix} />}
              </dd>
            </div>
          ))}
        </motion.dl>
      </div>

      <VideoLightbox
        open={videoOpen}
        onClose={() => setVideoOpen(false)}
        src={welcomeEmbedUrl()}
        title="How ABITA works"
        returnFocusTo={howRef}
      />
    </section>
  )
}
