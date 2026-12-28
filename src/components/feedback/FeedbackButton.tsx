'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'

/*
 * 💬 Feedback, in the app's top bar. Children use this too, so it never asks for a name or an email.
 * Sends to /api/feedback, which forwards to the team's feedback sheet (see src/lib/site/forms.ts).
 */

type Who = 'student' | 'teacher' | 'parent' | 'other'
const WHO: { id: Who; label: string }[] = [
  { id: 'student', label: '🧑‍🎓 Student' },
  { id: 'teacher', label: '🍎 Teacher' },
  { id: 'parent', label: '👪 Parent' },
  { id: 'other', label: '✨ Other' },
]
const FEELINGS = [
  { id: 'love', emoji: '😍', label: 'Love it' },
  { id: 'ok', emoji: '🙂', label: 'It’s OK' },
  { id: 'stuck', emoji: '😕', label: 'I got stuck' },
]

export default function FeedbackButton() {
  const [open, setOpen] = useState(false)
  const [mounted, setMounted] = useState(false)
  const btnRef = useRef<HTMLButtonElement>(null)
  useEffect(() => setMounted(true), [])

  return (
    <>
      <button
        ref={btnRef}
        onClick={() => setOpen(true)}
        title="Send feedback"
        aria-label="Send feedback"
        className="h-9 px-3 rounded-full flex items-center gap-1.5 text-sm font-heading font-bold text-white/85 bg-white/5 border border-white/15 hover:bg-white/10 hover:text-white hover:border-white/30 transition-colors"
      >
        <span className="text-base leading-none">💬</span>
        <span className="hidden sm:inline">Feedback</span>
      </button>
      {mounted &&
        createPortal(
          <AnimatePresence>
            {open && (
              <FeedbackDialog
                onClose={() => {
                  setOpen(false)
                  btnRef.current?.focus()
                }}
              />
            )}
          </AnimatePresence>,
          document.body,
        )}
    </>
  )
}

function FeedbackDialog({ onClose }: { onClose: () => void }) {
  const id = useId()
  const [who, setWho] = useState<Who>('student')
  const [feeling, setFeeling] = useState('')
  const [message, setMessage] = useState('')
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle')
  const textRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    textRef.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  async function send(e: React.FormEvent) {
    e.preventDefault()
    if (!message.trim()) return
    setState('sending')
    try {
      const res = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ who, feeling, message, where: window.location.pathname }),
      })
      setState(res.ok ? 'done' : 'error')
    } catch {
      setState('error')
    }
  }

  return (
    <motion.div
      className="fixed inset-0 z-[10050] flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onPointerDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${id}-title`}
        initial={{ y: 16, scale: 0.98 }}
        animate={{ y: 0, scale: 1 }}
        exit={{ y: 16, scale: 0.98 }}
        className="relative w-full max-w-[460px] rounded-2xl glass-panel p-6 shadow-2xl"
      >
        <button
          onClick={onClose}
          aria-label="Close"
          className="absolute right-3 top-3 h-9 w-9 rounded-full text-white/60 hover:bg-white/10 hover:text-white"
        >
          ✕
        </button>

        {state === 'done' ? (
          <div className="py-6 text-center" role="status">
            <div className="text-5xl">🙌</div>
            <h2 className="mt-3 font-heading text-2xl font-extrabold text-white">Thank you!</h2>
            <p className="mt-2 text-white/70">Your message went straight to the ABITA team. It helps us make ABITA better.</p>
            <button onClick={onClose} className="mt-6 h-11 rounded-full bg-cyan-400/90 px-6 font-heading font-bold text-[#14123a] hover:bg-cyan-300">
              Back to building
            </button>
          </div>
        ) : (
          <form onSubmit={send}>
            <h2 id={`${id}-title`} className="font-heading text-xl font-extrabold text-white">
              💬 Tell us what you think
            </h2>

            <div className="mt-4 flex gap-2" role="group" aria-label="How is ABITA going?">
              {FEELINGS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  aria-pressed={feeling === f.id}
                  onClick={() => setFeeling(feeling === f.id ? '' : f.id)}
                  className={`flex-1 rounded-xl py-2 text-center ring-1 transition-colors ${
                    feeling === f.id ? 'bg-cyan-400/20 ring-cyan-300/70' : 'bg-white/5 ring-white/10 hover:bg-white/10'
                  }`}
                >
                  <div className="text-2xl leading-none">{f.emoji}</div>
                  <div className="mt-1 text-xs font-heading font-semibold text-white/75">{f.label}</div>
                </button>
              ))}
            </div>

            <label htmlFor={`${id}-msg`} className="mt-4 block text-sm font-heading font-semibold text-white/80">
              What do you love, or what was tricky?
            </label>
            <textarea
              id={`${id}-msg`}
              ref={textRef}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              maxLength={2000}
              rows={4}
              className="mt-2 w-full resize-none rounded-xl bg-white/5 p-3 text-white placeholder:text-white/35 ring-1 ring-white/15 outline-none focus:ring-2 focus:ring-cyan-300/70"
              placeholder="Type here…"
            />
            <p className="mt-1.5 text-xs text-white/50">Please don&apos;t write your name or any personal details.</p>

            <div className="mt-4 text-sm font-heading font-semibold text-white/80">I&apos;m a…</div>
            <div className="mt-2 flex flex-wrap gap-2">
              {WHO.map((w) => (
                <button
                  key={w.id}
                  type="button"
                  aria-pressed={who === w.id}
                  onClick={() => setWho(w.id)}
                  className={`h-9 rounded-full px-3 text-sm font-heading font-semibold ring-1 transition-colors ${
                    who === w.id ? 'bg-violet-400/25 text-white ring-violet-300/70' : 'bg-white/5 text-white/70 ring-white/10 hover:bg-white/10'
                  }`}
                >
                  {w.label}
                </button>
              ))}
            </div>

            {state === 'error' && (
              <p role="alert" className="mt-4 rounded-xl bg-rose-400/10 px-3 py-2 text-sm text-rose-100 ring-1 ring-rose-300/25">
                Oops, that didn&apos;t send. Please try again in a moment.
              </p>
            )}

            <button
              type="submit"
              disabled={!message.trim() || state === 'sending'}
              className="mt-5 h-12 w-full rounded-full bg-cyan-400/90 font-heading text-base font-extrabold text-[#14123a] transition-colors hover:bg-cyan-300 disabled:opacity-50"
            >
              {state === 'sending' ? 'Sending…' : 'Send feedback'}
            </button>
          </form>
        )}
      </motion.div>
    </motion.div>
  )
}
