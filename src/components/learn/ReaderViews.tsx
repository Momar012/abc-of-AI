'use client'

import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { LearnStep, LabStep, ChallengeStep } from '@/data/curriculum'
import SimpleContent, { renderInline } from './SimpleContent'
import { isGuidable, parseLab, splitLab } from '@/lib/guide/parseLab'

/*
 * The lesson read big (see CurriculumPanel `big`): one calm column, large type, sections set apart by space
 * and a small label rather than boxes. Nothing here is live: the canvas is behind it.
 */

/** A section: a small coloured label, then its content. */
function Section({ label, tone = 'text-teal-200/80', children }: { label: string; tone?: string; children: React.ReactNode }) {
  return (
    <section className="mt-12 first:mt-0">
      <h2 className={`mb-4 text-[13px] font-heading font-extrabold uppercase tracking-[0.14em] ${tone}`}>{label}</h2>
      {children}
    </section>
  )
}

function Callout({ icon, children, tone, label }: { icon: string; children: React.ReactNode; tone: string; label?: string }) {
  return (
    <div className={`mt-10 flex gap-4 rounded-2xl px-5 py-4 ${tone}`}>
      <span className="text-[22px] leading-none mt-1 flex-shrink-0">{icon}</span>
      <div className="text-[17px] leading-[1.65]">
        {label && <p className="mb-1 text-[12px] font-heading font-extrabold uppercase tracking-[0.14em] opacity-70">{label}</p>}
        <p>{children}</p>
      </div>
    </div>
  )
}

/** The card's first paragraph reads as its opening line: a little bigger and brighter than the rest. */
const LEAD = '[&>p:first-of-type]:text-[21px] [&>p:first-of-type]:leading-[1.55] [&>p:first-of-type]:text-white/90'

export function ReaderLearn({ step }: { step: LearnStep }) {
  return (
    <>
      <SimpleContent body={step.body} look="reader" className={LEAD} />
      {/* The tip closes the card as the one thing to remember. */}
      {step.tip && (
        <Callout icon="💡" label="Key idea" tone="bg-amber-300/[0.08] text-amber-100/90">
          {renderInline(step.tip)}
        </Callout>
      )}
    </>
  )
}

export function ReaderLab({ step }: { step: LabStep }) {
  const parts = useMemo(() => splitLab(step.instruction), [step.instruction])
  const lines = useMemo(() => parseLab(step.instruction), [step.instruction])
  if (!isGuidable(lines)) return <SimpleContent body={step.instruction} look="reader" />
  const goal = [parts.intro, parts.goal].filter(Boolean).join('\n\n')

  return (
    <>
      {goal && (
        <Section label="🎯 Goal">
          <SimpleContent body={goal} look="reader" className="!text-[21px] !leading-[1.55] !text-white/90" />
        </Section>
      )}

      {parts.learned.length > 0 && (
        <Section label="✨ You'll learn" tone="text-violet-200/80">
          <ul className="space-y-2.5">
            {parts.learned.map((t, i) => (
              <li key={i} className="flex gap-3 text-[18px] leading-[1.6] text-white/80">
                <span className="mt-[0.68em] w-[7px] h-[7px] rounded-full bg-violet-300/80 flex-shrink-0" />
                <span>{renderInline(t)}</span>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {parts.problem && (
        <Section label="🧩 The problem" tone="text-rose-200/80">
          <SimpleContent body={parts.problem} look="reader" />
        </Section>
      )}

      <Section label={`🧭 What you'll build · ${lines.length} steps`}>
        <ol className="space-y-3">
          {lines.map((l, i) => (
            <li key={i} className="flex gap-4 items-start text-[18px] leading-[1.6] text-white/85">
              <span className="mt-[0.15em] w-7 h-7 rounded-full bg-teal-400/15 ring-1 ring-teal-300/30 flex items-center justify-center flex-shrink-0 text-[13px] font-heading font-extrabold text-teal-200">
                {i + 1}
              </span>
              <span>{renderInline(l.md)}</span>
            </li>
          ))}
        </ol>
        <p className="mt-5 text-[15px] leading-relaxed text-white/45">
          No need to remember them all. Next to the canvas they come one at a time, and each one ticks by itself when you do it.
        </p>
      </Section>

      {parts.expected.length > 0 && (
        <Section label="🧪 How you'll know it works" tone="text-emerald-200/80">
          <ul className="space-y-2.5">
            {parts.expected.map((e, i) => (
              <li key={i} className="flex gap-3 text-[18px] leading-[1.6] text-white/80">
                <span className="flex-shrink-0">✅</span>
                <span>{renderInline(e)}</span>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {parts.rest && (
        <div className="mt-12">
          <SimpleContent body={parts.rest} look="reader" />
        </div>
      )}

      {step.canvasHint && (
        <Callout icon="🔍" tone="bg-teal-300/[0.07] text-teal-100/85">
          {renderInline(step.canvasHint)}
        </Callout>
      )}
    </>
  )
}

export function ReaderChallenge({ step }: { step: ChallengeStep }) {
  const [hintOpen, setHintOpen] = useState(false)
  return (
    <>
      <SimpleContent body={step.prompt} look="reader" className={LEAD} />
      {step.successHint && (
        <div className="mt-10">
          <button
            onClick={() => setHintOpen((o) => !o)}
            className="min-h-[44px] px-4 rounded-full text-[15px] font-heading font-bold text-amber-100/80 bg-amber-300/10 hover:bg-amber-300/15 transition-colors"
          >
            {hintOpen ? '▾ Hide hint' : '▸ Need a hint?'}
          </button>
          <AnimatePresence>
            {hintOpen && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden"
              >
                <Callout icon="🎯" tone="bg-emerald-300/[0.07] text-emerald-100/85">
                  {renderInline(step.successHint)}
                </Callout>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}
    </>
  )
}
