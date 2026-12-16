'use client'

import { useState, useRef, useEffect, useMemo } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { CURRICULUM, CurriculumModule } from '@/data/curriculum'
import { useCurriculumStore } from '@/store/useCurriculumStore'
import { useUIStore } from '@/store/useUIStore'
import { useLabComplete } from '@/store/useLabGuideStore'
import { useTourStore } from '@/store/useTourStore'
import { useMissionStore } from '@/store/useMissionStore'
import { claimContents, onSkipContents, takeContentsRequest, onRequestContents, notePickedChapter } from '@/lib/curriculum/contents'
import { parseLab, isGuidable, splitLab } from '@/lib/guide/parseLab'
import { LearnStepView, LabStepView, ChallengeStepView, TYPE_DOT, TYPE_LABEL } from './StepViews'
import GlowButton from '@/components/ui/GlowButton'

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

/** "Start Here" is the book's introduction, not a chapter: its title has no "N." number. */
const isIntro = (m: CurriculumModule) => !/^\s*\d+\./.test(m.title)
/** The real chapters (the introduction is not counted). */
const CHAPTERS = CURRICULUM.filter((m) => !isIntro(m))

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
  currentStepIndex,
  fresh,
  completed,
  finished,
  onSelect,
}: {
  currentModuleId: string
  currentStepIndex: number
  /** Brand-new student: the chip says Start instead of Continue. */
  fresh: boolean
  completed: Set<string>
  finished: string[]
  onSelect: (id: string) => void
}) {
  return (
    <div className="flex flex-col gap-1">
      {CURRICULUM.map((m, i) => {
        const done = doneIn(m, completed)
        const all = done >= m.steps.length || finished.includes(m.id)
        const here = m.id === currentModuleId
        const intro = isIntro(m)
        // A small "Chapters" divider where the introduction ends and the chapters begin.
        const firstChapter = !intro && i > 0 && isIntro(CURRICULUM[i - 1])
        return (
          <div key={m.id} className="contents">
          {firstChapter && (
            <p className="px-3 pt-3 pb-1 text-[10px] font-heading font-bold uppercase tracking-wider text-white/40">Chapters</p>
          )}
          <button
            data-tour={`chapter-${m.id}`}
            onClick={() => onSelect(m.id)}
            className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-colors border ${
              here
                ? 'bg-violet-500/20 border-violet-400/40'
                : intro
                  ? 'bg-teal-500/10 border-teal-400/25 hover:bg-teal-500/15'
                  : 'border-transparent hover:bg-white/5'
            }`}
          >
            <span className="text-xl flex-shrink-0">{m.emoji}</span>
            <div className="min-w-0 flex-1">
              {intro && <p className="text-[10px] font-heading font-bold uppercase tracking-wider text-teal-300">Introduction</p>}
              <p className="text-[13px] font-heading font-bold text-white leading-snug">{m.title}</p>
              <p className="text-[11px] font-body text-white/55 truncate">{m.subtitle}</p>
              {here && (
                <p className="text-[11px] font-heading font-bold text-violet-300 mt-0.5 truncate">
                  📍 Card {currentStepIndex + 1}
                  {m.steps[currentStepIndex] ? ` · ${m.steps[currentStepIndex].title}` : ''}
                </p>
              )}
            </div>
            {here ? (
              // The whole row is the tap target (it closes the list on your card); the chip says what tapping does.
              <span
                data-tour="contents-continue"
                className="flex-shrink-0 h-8 px-2.5 inline-flex items-center rounded-lg text-[11px] font-heading font-bold text-white bg-gradient-to-r from-violet-500 to-teal-400"
              >
                {fresh ? 'Start ▶' : 'Continue ▶'}
              </span>
            ) : (
              <span
                className={`flex-shrink-0 text-[11px] font-heading font-bold ${all ? 'text-teal-300' : done > 0 ? 'text-white/60' : 'text-white/35'}`}
                title={`${done} of ${m.steps.length} cards done`}
              >
                {all ? '✓ Done' : `${done}/${m.steps.length}`}
              </span>
            )}
          </button>
          </div>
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
            data-tour={`card-${i}`}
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

// ── Chapter complete ────────────────────────────────────────────────────────

const CONFETTI = ['⭐', '✨', '🎉', '🌟']

/** Shown inside the panel when a chapter is finished: what was done, the path so far, and what's next. */
function ChapterDone({
  module,
  nextModule,
  completed,
  finished,
  onStart,
  onStay,
}: {
  module: CurriculumModule
  nextModule: CurriculumModule | null
  completed: Set<string>
  finished: string[]
  onStart: () => void
  onStay: () => void
}) {
  const count = (t: 'learn' | 'lab' | 'challenge') => module.steps.filter((s) => s.type === t).length
  const stats = [
    { t: 'learn' as const, n: count('learn'), label: 'Learn' },
    { t: 'lab' as const, n: count('lab'), label: 'Labs' },
    { t: 'challenge' as const, n: count('challenge'), label: 'Challenges' },
  ].filter((x) => x.n > 0)
  const skipped = module.steps.filter((s) => !completed.has(s.id)).length
  const isDone = (m: CurriculumModule) => finished.includes(m.id) || doneIn(m, completed) >= m.steps.length
  const chaptersDone = CHAPTERS.filter(isDone).length
  // Only claim the whole course is done when it really is (kids can jump straight to the last chapter).
  const allDone = chaptersDone >= CHAPTERS.length
  const left = CHAPTERS.length - chaptersDone
  const intro = isIntro(module)

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="absolute inset-0 z-20 flex flex-col bg-[#1a1536]/95 backdrop-blur-md overflow-hidden"
      role="dialog"
      aria-label="Chapter complete"
    >
      {CONFETTI.concat(CONFETTI, CONFETTI).map((e, i) => (
        <motion.span
          key={i}
          className="pointer-events-none absolute left-1/2 top-20 text-lg"
          initial={{ x: 0, y: 0, opacity: 1, scale: 0.6 }}
          animate={{
            x: Math.cos((i / 12) * Math.PI * 2) * (60 + (i % 3) * 25),
            y: Math.sin((i / 12) * Math.PI * 2) * (45 + (i % 3) * 20) - 10,
            opacity: 0,
            scale: 1.15,
          }}
          transition={{ duration: 1.2, ease: 'easeOut' }}
        >
          {e}
        </motion.span>
      ))}

      <div className="flex-1 min-h-0 overflow-y-auto px-5 pt-8 pb-4 flex flex-col items-center text-center gap-3">
        <motion.div initial={{ scale: 0.4 }} animate={{ scale: [0.4, 1.2, 1] }} transition={{ duration: 0.6 }} className="text-5xl">
          {allDone ? '🏆' : module.emoji}
        </motion.div>
        <div>
          <p className="font-heading font-extrabold text-xl text-teal-300">
            {intro ? "You're ready to start!" : allDone ? 'You finished the whole curriculum!' : nextModule ? 'Chapter complete!' : 'Last chapter complete!'}
          </p>
          <p className="text-sm font-heading font-bold text-white mt-0.5">{module.title}</p>
        </div>

        {stats.length > 0 && (
          <div className="w-full flex justify-center gap-3 px-3 py-2.5 rounded-xl bg-white/5 border border-white/10">
            {stats.map((x) => (
              <div key={x.t} className="flex items-center gap-1.5">
                <span className={`w-2 h-2 rounded-full ${TYPE_DOT[x.t]}`} />
                <span className="text-xs font-heading font-bold text-white/85">{x.n} {x.label}</span>
              </div>
            ))}
          </div>
        )}

        <div className="w-full">
          <div className="flex justify-center gap-1.5" aria-hidden>
            {CHAPTERS.map((m) => (
              <span
                key={m.id}
                title={m.title}
                className={`w-3 h-3 rounded-full border ${isDone(m) ? 'bg-teal-400 border-teal-300' : 'border-white/25'} ${m.id === module.id ? 'ring-2 ring-amber-300/70' : ''}`}
              />
            ))}
          </div>
          <p className="text-xs font-heading font-bold text-white/70 mt-1.5">
            {chaptersDone} of {CHAPTERS.length} chapters done
          </p>
        </div>

        {skipped > 0 && (
          <p className="text-xs font-body text-amber-200/90 bg-amber-500/10 border border-amber-400/25 rounded-lg px-3 py-2">
            You skipped {skipped} card{skipped === 1 ? '' : 's'}. Open <span className="font-bold">Card ▾</span> at the top any time to go back to them.
          </p>
        )}

        {nextModule ? (
          <div className="w-full text-left rounded-xl p-3 bg-gradient-to-br from-violet-500/15 to-teal-500/10 border border-violet-400/30">
            <p className="text-[11px] font-heading font-bold uppercase tracking-wider text-violet-300">Up next</p>
            <p className="text-sm font-heading font-extrabold text-white mt-0.5">{nextModule.emoji} {nextModule.title}</p>
            <p className="text-xs font-body text-white/60">{nextModule.subtitle}</p>
          </div>
        ) : (
          <p className="text-sm font-body text-white/75">
            {allDone ? 'Amazing work! ' : `${left} chapter${left === 1 ? '' : 's'} still to finish. `}
            You can open any chapter from <span className="font-bold">All ▾</span>.
          </p>
        )}
      </div>

      <div className="flex-shrink-0 p-4 border-t border-white/10 flex flex-col gap-2">
        {nextModule && (
          <GlowButton size="md" onClick={onStart} className="w-full font-bold">
            Start {nextModule.title.match(/^\d+\./) ? `Chapter ${nextModule.title.split('.')[0]}` : 'next chapter'} →
          </GlowButton>
        )}
        <button
          onClick={onStay}
          className="w-full min-h-[40px] rounded-xl text-xs font-heading font-bold text-white/70 bg-white/5 border border-white/10 hover:bg-white/10"
        >
          {nextModule ? 'Stay here' : 'Close'}
        </button>
      </div>
    </motion.div>
  )
}

// ── Main Panel ────────────────────────────────────────────────────────────────

export default function CurriculumPanel() {
  const { currentModuleId, currentStepIndex, completedStepIds, lastStepByModule, completedChapters, goToStep, nextStep, prevStep, markStepComplete, openModule, completeChapter } =
    useCurriculumStore()
  const toggleCurriculumPanel = useUIStore((s) => s.toggleCurriculumPanel)
  const [list, setList] = useState<'chapters' | 'cards' | 'done' | null>(null)
  const [isNavigating, setIsNavigating] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)

  // Like a book: the first time the panel appears in a visit, it opens on the Contents.
  // (Not while the tour or a mission is running: they guide the panel themselves.)
  useEffect(() => {
    const first = claimContents()
    const busy = useTourStore.getState().status === 'active' || !!useMissionStore.getState().activeId
    // The tour can ask for the Contents too (it teaches the chapter list right after the 🧠).
    if (takeContentsRequest() || (first && !busy)) setList('chapters')
    const offSkip = onSkipContents(() => setList((l) => (l === 'chapters' ? null : l)))
    const offOpen = onRequestContents(() => setList('chapters'))
    return () => { offSkip(); offOpen() }
  }, [])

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

  /** Last card: the first time a chapter is finished it is celebrated; after that Next Chapter just moves on. */
  function handleFinishChapter() {
    if (isNavigating) return
    markStepComplete(currentStep.id)
    if (!completedChapters.includes(module.id) || !nextModule) {
      completeChapter(module.id)
      setList('done')
      return
    }
    goToNextChapter()
  }

  function goToNextChapter() {
    if (!nextModule) return
    setIsNavigating(true)
    setList(null)
    openModule(nextModule.id, 0)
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
    notePickedChapter(id)
    setList(null)
    if (id === currentModuleId) return
    const m = CURRICULUM.find((x) => x.id === id)
    // A finished chapter opens like re-reading a book: from its first card, not where it was left (the last card).
    const finished = !!m && (completedChapters.includes(id) || doneIn(m, completed) >= m.steps.length)
    const saved = finished ? 0 : lastStepByModule[id] ?? 0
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
            <p className="text-[11px] font-heading font-bold text-violet-300 uppercase tracking-wider">
              {isIntro(module) ? '📘 Introduction' : '📖 Chapter'}
            </p>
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
            {doneHere >= totalSteps ? (isIntro(module) ? '✓ Done' : '✓ Chapter done') : `${doneHere} done`}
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

        {isLastStep && !nextModule ? (
          <button
            onClick={handleFinishChapter}
            data-tour="curriculum-next"
            disabled={isNavigating}
            className="flex-1 py-2 rounded-xl text-xs font-heading font-bold transition-all
              disabled:opacity-30 disabled:cursor-not-allowed
              bg-gradient-to-r from-amber-500 to-orange-500
              hover:shadow-[0_0_16px_rgba(245,158,11,0.5)]
              text-white"
          >
            🏁 Finish
          </button>
        ) : isLastStep && nextModule ? (
          <button
            onClick={handleFinishChapter}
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
            title="📖 Chapters"
            subtitle={`${CHAPTERS.filter((m) => completedChapters.includes(m.id) || doneIn(m, completed) >= m.steps.length).length} of ${CHAPTERS.length} chapters done`}
            onClose={() => setList(null)}
          >
            <ChapterList
              currentModuleId={module.id}
              currentStepIndex={currentStepIndex}
              fresh={completedStepIds.length === 0 && currentModuleIndex <= 0 && currentStepIndex === 0} completed={completed} finished={completedChapters} onSelect={handleModuleSelect} />
          </ListOverlay>
        )}
        {list === 'done' && (
          <ChapterDone
            key="done"
            module={module}
            nextModule={nextModule}
            completed={completed}
            finished={completedChapters}
            onStart={goToNextChapter}
            onStay={() => setList(null)}
          />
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
