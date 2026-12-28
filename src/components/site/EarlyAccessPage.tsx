'use client'

import Link from 'next/link'
import { useEffect, useId, useRef, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { ExploreAbitaButton } from '@/components/site/SiteButtons'
import { CONTACT_EMAIL } from '@/lib/site/forms'

const EASE = [0.22, 1, 0.36, 1] as const
const GRAD = 'bg-gradient-to-r from-violet-300 via-fuchsia-200 to-teal-200 bg-clip-text text-transparent'

type Role = 'parent' | 'teacher' | 'school-leader' | 'other'
const ROLES: { id: Role; label: string; icon: string }[] = [
  { id: 'parent', label: 'Parent', icon: '👪' },
  { id: 'teacher', label: 'Teacher', icon: '🍎' },
  { id: 'school-leader', label: 'School leader', icon: '🏫' },
  { id: 'other', label: 'Other', icon: '✨' },
]
const AGES = ['9–10', '11–12', '13–14', '15–16']

const PERKS = [
  { icon: '🎁', title: 'Free during early access', body: 'Everything in ABITA, free while we’re in early access.' },
  { icon: '🗣️', title: 'A say in what we build', body: 'Your feedback goes straight to the founders and shapes new chapters.' },
  { icon: '🚀', title: 'A head start', body: 'A short guide to get started, and new challenges as they arrive.' },
  { icon: '🏫', title: 'Pilot schools', body: 'Teacher onboarding and direct support from our team.' },
]

const FIELD =
  'h-12 w-full rounded-xl bg-white/[0.06] px-4 text-[16px] text-white placeholder:text-white/35 ring-1 ring-white/12 outline-none transition-shadow focus:ring-2 focus:ring-teal-300/70'
const LABEL = 'mb-2 block text-[14px] font-semibold text-white/80'

export default function EarlyAccessPage() {
  const reduce = !!useReducedMotion()
  const reveal = (delay = 0) =>
    reduce ? {} : { initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.7, delay, ease: EASE } }
  const id = useId()

  const [role, setRole] = useState<Role>('parent')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [ages, setAges] = useState<string[]>([])
  const [school, setSchool] = useState('')
  const [country, setCountry] = useState('')
  const [adult, setAdult] = useState(false)
  const [updates, setUpdates] = useState(false)
  const [website, setWebsite] = useState('') // honeypot
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle')
  const [problem, setProblem] = useState('')

  // /early-access?role=school-leader (from "Join as a pilot school") starts on the right role.
  useEffect(() => {
    const r = new URLSearchParams(window.location.search).get('role')
    if (r && ROLES.some((x) => x.id === r)) setRole(r as Role)
  }, [])

  // After joining, bring the "You're in!" card into view (the form was taller than it).
  const cardRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (state === 'done') cardRef.current?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' })
  }, [state, reduce])

  const toggleAge = (a: string) => setAges((cur) => (cur.includes(a) ? cur.filter((x) => x !== a) : [...cur, a]))

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!adult) {
      setProblem('Please confirm you’re 18 or over. Early access is for parents and educators.')
      return
    }
    setProblem('')
    setState('sending')
    try {
      const res = await fetch('/api/early-access', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role, name, email, ages: ages.join(', '), school, country, adult, updates, website }),
      })
      setState(res.ok ? 'done' : 'error')
    } catch {
      setState('error')
    }
  }

  return (
    <main className="relative overflow-hidden">
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute -left-40 -top-56 h-[640px] w-[640px] rounded-full bg-violet-500/25 blur-[140px]" />
        <div className="absolute right-[-200px] top-[40%] h-[520px] w-[720px] rounded-full bg-teal-400/[0.12] blur-[160px]" />
      </div>

      <div className="relative mx-auto grid max-w-[1120px] gap-12 px-6 pb-[clamp(64px,12svh,120px)] pt-[calc(64px+clamp(36px,8svh,88px))] lg:grid-cols-[1fr_1.05fr] lg:gap-16">
        {/* why join */}
        <div>
          <motion.div {...reveal()} className="inline-flex items-center gap-2 rounded-full bg-teal-200/[0.07] px-3.5 py-1.5 text-[13px] font-semibold text-teal-100/90 ring-1 ring-teal-200/25">
            <span className="h-1.5 w-1.5 rounded-full bg-teal-300" /> Early access · Free
          </motion.div>
          <motion.h1
            {...reveal(0.05)}
            className="mt-5 font-heading font-extrabold text-white"
            style={{ fontSize: 'clamp(36px, 5.4vw, 60px)', lineHeight: 1.04, letterSpacing: '-0.035em' }}
          >
            Join ABITA <span className={GRAD}>early access.</span>
          </motion.h1>
          <motion.p {...reveal(0.1)} className="mt-5 max-w-[30rem] text-[clamp(17px,1.6vw,19px)] leading-[1.6] text-white/65">
            For parents, teachers and schools who want children to understand AI, not just use it.
          </motion.p>
          <ul className="mt-9 space-y-5">
            {PERKS.map((p, i) => (
              <motion.li key={p.title} {...reveal(0.14 + i * 0.05)} className="flex gap-4">
                <span aria-hidden className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl bg-white/[0.06] text-[21px] ring-1 ring-white/10">
                  {p.icon}
                </span>
                <div>
                  <div className="font-heading text-[17.5px] font-extrabold text-white">{p.title}</div>
                  <div className="mt-0.5 text-[15px] leading-[1.55] text-white/60">{p.body}</div>
                </div>
              </motion.li>
            ))}
          </ul>
          <motion.p {...reveal(0.4)} className="mt-9 text-[14px] leading-[1.6] text-white/45">
            This sign-up is for adults only. Children never need an account: once you&apos;ve joined, they can start straight away.
          </motion.p>
        </div>

        {/* the form */}
        <motion.div ref={cardRef} {...reveal(0.12)} className="scroll-mt-24 rounded-[28px] bg-white/[0.05] p-6 ring-1 ring-white/[0.1] backdrop-blur-sm sm:p-8">
          {state === 'done' ? (
            <div className="flex min-h-[420px] flex-col items-center justify-center text-center" role="status">
              <div aria-hidden className="text-[52px]">🎉</div>
              <h2 className="mt-3 font-heading text-[30px] font-extrabold tracking-[-0.02em] text-white">You&apos;re in!</h2>
              <p className="mt-3 max-w-[26rem] text-[16.5px] leading-[1.6] text-white/65">
                Thanks, {name.split(' ')[0] || 'friend'}. We&apos;ll email <span className="text-white">{email}</span> with a short guide to get
                started. You can open ABITA right now.
              </p>
              <div className="mt-8">
                <ExploreAbitaButton />
              </div>
            </div>
          ) : (
            <form onSubmit={submit} noValidate={false} className="space-y-6">
              <fieldset>
                <legend className={LABEL}>I&apos;m a…</legend>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {ROLES.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      aria-pressed={role === r.id}
                      onClick={() => setRole(r.id)}
                      className={`flex h-12 items-center justify-center gap-1.5 rounded-xl text-[14.5px] font-semibold ring-1 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-teal-300/70 ${
                        role === r.id ? 'bg-teal-300/15 text-white ring-teal-300/60' : 'bg-white/[0.04] text-white/70 ring-white/10 hover:bg-white/[0.08]'
                      }`}
                    >
                      <span aria-hidden>{r.icon}</span>
                      {r.label}
                    </button>
                  ))}
                </div>
              </fieldset>

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor={`${id}-name`} className={LABEL}>Your name</label>
                  <input id={`${id}-name`} required maxLength={100} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} className={FIELD} />
                </div>
                <div>
                  <label htmlFor={`${id}-email`} className={LABEL}>Email</label>
                  <input id={`${id}-email`} type="email" required maxLength={200} autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={FIELD} />
                </div>
              </div>

              {role === 'parent' ? (
                <fieldset>
                  <legend className={LABEL}>
                    Children&apos;s ages <span className="font-normal text-white/45">(optional)</span>
                  </legend>
                  <div className="flex flex-wrap gap-2">
                    {AGES.map((a) => (
                      <button
                        key={a}
                        type="button"
                        aria-pressed={ages.includes(a)}
                        onClick={() => toggleAge(a)}
                        className={`h-10 rounded-full px-4 text-[14.5px] font-semibold ring-1 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-teal-300/70 ${
                          ages.includes(a) ? 'bg-violet-400/20 text-white ring-violet-300/60' : 'bg-white/[0.04] text-white/70 ring-white/10 hover:bg-white/[0.08]'
                        }`}
                      >
                        {a}
                      </button>
                    ))}
                  </div>
                </fieldset>
              ) : (
                <div>
                  <label htmlFor={`${id}-school`} className={LABEL}>
                    School or organisation <span className="font-normal text-white/45">(optional)</span>
                  </label>
                  <input id={`${id}-school`} maxLength={150} autoComplete="organization" value={school} onChange={(e) => setSchool(e.target.value)} className={FIELD} />
                </div>
              )}

              <div>
                <label htmlFor={`${id}-country`} className={LABEL}>Country</label>
                <input id={`${id}-country`} required maxLength={80} autoComplete="country-name" value={country} onChange={(e) => setCountry(e.target.value)} className={FIELD} />
              </div>

              {/* honeypot: hidden from people and screen readers */}
              <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
                <label>
                  Website
                  <input tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
                </label>
              </div>

              <div className="space-y-3">
                <label className="flex cursor-pointer items-start gap-3 text-[14.5px] leading-[1.5] text-white/75">
                  <input type="checkbox" checked={adult} onChange={(e) => setAdult(e.target.checked)} className="mt-0.5 h-5 w-5 flex-shrink-0 accent-teal-400" />
                  I&apos;m 18 or over.
                </label>
                <label className="flex cursor-pointer items-start gap-3 text-[14.5px] leading-[1.5] text-white/75">
                  <input type="checkbox" checked={updates} onChange={(e) => setUpdates(e.target.checked)} className="mt-0.5 h-5 w-5 flex-shrink-0 accent-teal-400" />
                  <span>
                    Send me occasional updates and new challenges. <span className="text-white/45">(Unsubscribe any time.)</span>
                  </span>
                </label>
              </div>

              {problem && (
                <p role="alert" className="rounded-xl bg-amber-300/10 px-4 py-3 text-[14.5px] text-amber-100 ring-1 ring-amber-200/25">
                  {problem}
                </p>
              )}
              {state === 'error' && (
                <p role="alert" className="rounded-xl bg-rose-400/10 px-4 py-3 text-[14.5px] text-rose-100 ring-1 ring-rose-300/25">
                  Sorry, we couldn&apos;t send that just now. Please try again, or email us at{' '}
                  <a href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent('ABITA early access')}`} className="font-semibold underline underline-offset-2">
                    {CONTACT_EMAIL}
                  </a>
                  .
                </p>
              )}

              <button
                type="submit"
                disabled={state === 'sending'}
                className="inline-flex h-[52px] w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-violet-500 to-teal-400 text-[17px] font-semibold text-white shadow-[0_10px_30px_-8px_rgba(124,58,237,0.65)] outline-none transition-[filter,transform] hover:brightness-110 active:scale-[0.99] focus-visible:ring-2 focus-visible:ring-white/80 disabled:opacity-60"
              >
                {state === 'sending' ? 'Joining…' : 'Join early access →'}
              </button>
              <p className="text-center text-[13px] leading-[1.55] text-white/45">
                We&apos;ll only use your details for ABITA early access. See our{' '}
                <Link href="/privacy" className="underline underline-offset-2 hover:text-white/75">
                  privacy policy
                </Link>
                .
              </p>
            </form>
          )}
        </motion.div>
      </div>
    </main>
  )
}
