'use client'

import { useState, useRef, useEffect, useMemo } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { CURRICULUM, CurriculumModule } from '@/data/curriculum'
import { useCurriculumStore } from '@/store/useCurriculumStore'
import { useUIStore } from '@/store/useUIStore'
import { useLabComplete } from '@/store/useLabGuideStore'
import { parseLab, isGuidable, splitLab } from '@/lib/guide/parseLab'
import { LearnStepView, LabStepView, ChallengeStepView, TYPE_DOT, TYPE_LABEL } from './StepViews'

function SidebarIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="4" width="18" height="16" rx="2.5" />
      <rect x="3" y="4" width="7" height="16" rx="2.5" fill="currentColor" fillOpacity="0.35" stroke="none" />
      <line x1="10" y1="4" x2="10" y2="20" />
    </svg>
  )
}

/** How many cards of a chapter the kid has finished (pressed Next on). */
function doneIn(m: CurriculumModule, completed: Set<string>) {
  return m.steps.filter((s) => completed.has(s.id)).length
}

// ── Full-panel list (chapters or cards) ─────────────────────────────────────

/** Covers the lesson while open, so the whole list fits and nothing is nested in a tiny scroll box. */
function ListOverlay({
  title,
  subtitle,
  onClose,
  tour,
  children,
}: {
  title: string
  subtitle?: string
  onClose: () => void
  tour: string
  children: React.ReactNode
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.16 }}
      className="absolute inset-0 z-20 flex flex-col bg-[#1a1536]/95 backdrop-blur-md"
    >
      <div className="flex-shrink-0 flex items-center gap-2 px-4 py-3 border-b border-white/10">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-heading font-extrabold text-white">{title}</p>
          {subtitle && <p className="text-[11px] font-body text-white/55 truncate">{subtitle}</p>}
        </div>
        <button
          onClick={onClose}
          aria-label="Close list"
          title="Close"
          className="w-10 h-10 flex items-center justify-center rounded-lg text-white/60 hover:text-white hover:bg-white/10 text-lg"
        >
          ✕
        </button>
      </div>
      <div data-tour={tour} className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-2">
        {children}
      </div>
    </motion.div>
  )
}

function ChapterList({
  currentModuleId,
  completed,
  onSelect,
}: {
  currentModuleId: string
  completed: Set<string>
  onSelect: (id: string) => void
}) {
  return (
    <div className="flex flex-col gap-1">
      {CURRICULUM.map((m) => {
        const done = doneIn(m, completed)
        const all = done >= m.steps.length
        const here = m.id === currentModuleId
        return (
          <button
            key={m.id}
            data-tour={`chapter-${m.id}`}
            onClick={() => onSelect(m.id)}
            className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-colors border ${
              here ? 'bg-violet-500/20 border-violet-400/40' : 'border-transparent hover:bg-white/5'
            }`}
          >
            <span className="text-xl flex-shrink-0">{m.emoji}</span>
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-heading font-bold text-white leading-snug">{m.title}</p>
              <p className="text-[11px] font-body text-white/55 truncate">{m.subtitle}</p>
              {here && <p className="text-[11px] font-heading font-bold text-violet-300 mt-0.5">📍 You are here</p>}
            </div>
            <span
              className={`flex-shrink-0 text-[11px] font-heading font-bold ${all ? 'text-teal-300' : done > 0 ? 'text-white/60' : 'text-white/35'}`}
              title={`${done} of ${m.steps.length} cards done`}
            >
              {all ? '✓ Done' : `${done}/${m.steps.length}`}
            </span>
          </button>
        )
      })}
    </div>
  )
}

function CardList({
  module,
  currentStepIndex,
  completed,
  onSelect,
}: {
  module: CurriculumModule
  currentStepIndex: number
  completed: Set<string>
  onSelect: (i: number) => void
}) {
  const currentRef = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    currentRef.current?.scrollIntoView({ block: 'center' })
  }, [])
  return (
    <div className="flex flex-col gap-0.5">
      {module.steps.map((s, i) => {
        const here = i === currentStepIndex
        const done = completed.has(s.id)
        return (
          <button
            key={s.id}
            ref={here ? currentRef : undefined}
            onClick={() => onSelect(i)}
            className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-left transition-colors border ${
              here ? 'bg-violet-500/20 border-violet-400/40' : 'border-transparent hover:bg-white/5'
            }`}
          >
            <span className="w-6 flex-shrink-0 text-right text-[11px] font-heading font-bold text-white/45">{i + 1}</span>
            <span className={`w-2 h-2 rounded-full flex-shrink-0 ${TYPE_DOT[s.type]}`} title={TYPE_LABEL[s.type]} />
            <span className="min-w-0 flex-1 text-xs font-body text-white/85 leading-snug">{s.title}</span>
            {done && <span className="flex-shrink-0 text-teal-300 text-xs" title="Done">✓</span>}
          </button>
        )
      })}
    </div>
  )
}

// ── Main Panel ────────────────────────────────────────────────────────────────

export default function CurriculumPanel() {
  const { currentModuleId, currentStepIndex, completedStepIds, lastStepByModule, goToStep, nextStep, prevStep, markStepComplete, openModule } =
    useCurriculumStore()
  const toggleCurriculumPanel = useUIStore((s) => s.toggleCurriculumPanel)
  const [list, setList] = useState<'chapters' | 'cards' | null>(null)
  const [isNavigating, setIsNavigating] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)

  const module = CURRICULUM.find((m) => m.id === currentModuleId) ?? CURRICULUM[0]
  const totalSteps = module.steps.length
  const currentStep = module.steps[currentStepIndex] ?? module.steps[0]
  const currentModuleIndex = CURRICULUM.findIndex((m) => m.id === currentModuleId)
  const nextModule = CURRICULUM[currentModuleIndex + 1] ?? null
  const isLastStep = currentStepIndex === totalSteps - 1
  const completed = useMemo(() => new Set(completedStepIds), [completedStepIds])
  const doneHere = doneIn(module, completed)

  // A Guided Lab whose steps are all ticked and tests all 👍 → make Next glow.
  const lab = useMemo(() => {
    if (currentStep.type !== 'lab') return null
    const lines = parseLab(currentStep.instruction)
    return isGuidable(lines) ? { steps: lines.length, tests: splitLab(currentStep.instruction).expected.length } : null
  }, [currentStep])
  const labComplete = useLabComplete(currentStep.id, lab?.steps ?? 0, lab?.tests ?? 0)
  const labDone = !!lab && labComplete

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' })
  }, [currentStep.id])

  function handleNext() {
    if (isNavigating) return
    setIsNavigating(true)
    markStepComplete(currentStep.id)
    nextStep(totalSteps)
    setTimeout(() => setIsNavigating(false), 400)
  }

  function handleNextChapter() {
    if (isNavigating) return
    setIsNavigating(true)
    markStepComplete(currentStep.id)
    openModule(nextModule!.id, 0)
    setTimeout(() => setIsNavigating(false), 400)
  }

  function handlePrev() {
    if (isNavigating) return
    setIsNavigating(true)
    prevStep()
    setTimeout(() => setIsNavigating(false), 400)
  }

  /** Picking a chapter resumes on the card it was left on (card 1 if it's new). */
  function handleModuleSelect(id: string) {
    setList(null)
    if (id === currentModuleId) return
    const m = CURRICULUM.find((x) => x.id === id)
    const saved = lastStepByModule[id] ?? 0
    openModule(id, Math.min(saved, (m?.steps.length ?? 1) - 1))
  }

  return (
    <div data-tour="lesson-panel" className="glass-panel relative h-full flex flex-col overflow-hidden">
      {/* Header: the chapter you're in, and the button to see them all */}
      <div className="flex-shrink-0 flex items-start gap-1 px-3 pt-3 pb-3 border-b border-white/10 bg-gradient-to-br from-violet-600/15 via-violet-500/5 to-teal-500/10">
        <button
          onClick={() => setList((l) => (l === 'chapters' ? null : 'chapters'))}
          data-tour="chapter-picker"
          aria-expanded={list === 'chapters'}
          className="min-w-0 flex-1 flex items-center gap-2.5 p-2 rounded-xl text-left border border-white/10 bg-white/5 hover:bg-white/10 hover:border-violet-400/40 transition-colors"
        >
          <span className="text-2xl flex-shrink-0">{module.emoji}</span>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-heading font-bold text-violet-300 uppercase tracking-wider">📖 Chapter</p>
            <p className="text-sm font-heading font-extrabold text-white leading-snug">{module.title}</p>
          </div>
          <span className="flex-shrink-0 self-center px-2 py-1 rounded-lg text-[11px] font-heading font-bold text-white/80 bg-violet-500/25 border border-violet-400/30">
            All ▾
          </span>
        </button>
        <button
          onClick={toggleCurriculumPanel}
          title="Hide curriculum"
          aria-label="Hide curriculum"
          className="flex-shrink-0 w-10 h-10 flex items-center justify-center rounded-md text-white/45 hover:text-white hover:bg-white/10 transition-colors"
        >
          <SidebarIcon />
        </button>
      </div>

      {/* Which card you're on (tap it to see every card in this chapter) */}
      <div data-tour="lesson-progress" className="flex-shrink-0 px-4 py-2.5 border-b border-white/10">
        <div className="flex items-center justify-between mb-2 gap-2">
          <button
            onClick={() => setList((l) => (l === 'cards' ? null : 'cards'))}
            data-tour="card-picker"
            aria-expanded={list === 'cards'}
            title="See all the cards in this chapter"
            className="flex items-center gap-1.5 px-2 py-1 -ml-2 rounded-lg text-xs font-heading font-bold text-white/85 hover:bg-white/10 transition-colors"
          >
            Card {currentStepIndex + 1} of {totalSteps}
            <span className="text-[11px] text-white/50">▾</span>
          </button>
          <span className="text-[11px] font-heading font-bold text-white/50">
            {doneHere >= totalSteps ? '✓ Chapter done' : `${doneHere} done`}
          </span>
        </div>
        <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-violet-500 to-teal-400 transition-all duration-500"
            style={{ width: `${Math.round(((currentStepIndex + 1) / totalSteps) * 100)}%` }}
          />
        </div>
      </div>

      {/* Step content — scrollable */}
      <div ref={scrollRef} data-tour="lesson-content" className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden p-4">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentStep.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18 }}
          >
            {currentStep.type === 'learn' && <LearnStepView step={currentStep} />}
            {currentStep.type === 'lab' && <LabStepView step={currentStep} />}
            {currentStep.type === 'challenge' && <ChallengeStepView step={currentStep} />}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Navigation footer */}
      <div className="flex-shrink-0 p-4 border-t border-white/10 flex items-center gap-2">
        <button
          onClick={handlePrev}
          data-tour="curriculum-prev"
          disabled={currentStepIndex === 0 || isNavigating}
          className="flex-1 py-2 rounded-xl text-xs font-heading font-bold transition-colors
            disabled:opacity-30 disabled:cursor-not-allowed
            bg-white/8 hover:bg-white/12 text-white/70 hover:text-white
            border border-white/10"
        >
          ← Prev
        </button>

        {isLastStep && nextModule ? (
          <button
            onClick={handleNextChapter}
            data-tour="curriculum-next"
            disabled={isNavigating}
            className="flex-1 py-2 rounded-xl text-xs font-heading font-bold transition-all
              disabled:opacity-30 disabled:cursor-not-allowed
              bg-gradient-to-r from-teal-500 to-violet-500
              hover:shadow-[0_0_16px_rgba(124,58,237,0.5)]
              text-white flex flex-col items-center gap-0.5"
          >
            <span>Next Chapter →</span>
            <span className="text-[11px] opacity-75">{nextModule.emoji} {nextModule.title}</span>
          </button>
        ) : (
          <button
            onClick={handleNext}
            data-tour="curriculum-next"
            disabled={isLastStep || isNavigating}
            className={`flex-1 py-2 rounded-xl text-xs font-heading font-bold transition-all ${labDone ? 'animate-pulse ring-2 ring-teal-300 shadow-[0_0_18px_rgba(45,212,191,0.6)]' : ''}
              disabled:opacity-30 disabled:cursor-not-allowed
              bg-gradient-to-r from-violet-500 to-teal-400
              hover:shadow-[0_0_16px_rgba(124,58,237,0.5)]
              text-white`}
          >
            Next →
          </button>
        )}
      </div>

      {/* The lists cover the panel (below the header) while open */}
      <AnimatePresence>
        {list === 'chapters' && (
          <ListOverlay
            key="chapters"
            tour="chapter-list"
            title="📖 All chapters"
            subtitle={`${CURRICULUM.filter((m) => doneIn(m, completed) >= m.steps.length).length} of ${CURRICULUM.length} chapters done`}
            onClose={() => setList(null)}
          >
            <ChapterList currentModuleId={module.id} completed={completed} onSelect={handleModuleSelect} />
          </ListOverlay>
        )}
        {list === 'cards' && (
          <ListOverlay
            key="cards"
            tour="card-list"
            title="🗂️ Cards in this chapter"
            subtitle={module.title}
            onClose={() => setList(null)}
          >
            <CardList
              module={module}
              currentStepIndex={currentStepIndex}
              completed={completed}
              onSelect={(i) => { goToStep(i); setList(null) }}
            />
          </ListOverlay>
        )}
      </AnimatePresence>
    </div>
  )
}
