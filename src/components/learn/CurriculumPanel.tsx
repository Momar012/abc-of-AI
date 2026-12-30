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
import { ReaderLearn, ReaderLab, ReaderChallenge } from './ReaderViews'
import { useReadAloud } from './useReadAloud'
import { useWorkspaceStore, labWorkspaceId } from '@/store/useWorkspaceStore'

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
      <div className="flex-shrink-0 border-b border-white/10">
      <div className="mx-auto w-full max-w-[760px] flex items-center gap-2 px-4 py-3">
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
      </div>
      {/* Centred, so the list reads well in the big reader too (the side panel is narrower anyway). */}
      <div data-tour={tour} className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-2">
        <div className="mx-auto w-full max-w-[760px]">{children}</div>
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

/** The reader's text sizes (Aa). */
const READER_ZOOM = [1, 1.12, 1.25] as const
const READER_SIZE_NAME = ['normal', 'large', 'extra large'] as const

// ── Main Panel ────────────────────────────────────────────────────────────────

/**
 * The lesson, in one of two sizes. `big`: read first, over most of the screen (Lab and Challenge cards end
 * with "Let's do it!", which opens their own canvas). Otherwise: the side column next to the canvas.
 */
export default function CurriculumPanel({ big = false }: { big?: boolean }) {
  const { currentModuleId, currentStepIndex, completedStepIds, lastStepByModule, completedChapters, goToStep, nextStep, prevStep, markStepComplete, openModule, completeChapter } =
    useCurriculumStore()
  const toggleCurriculumPanel = useUIStore((s) => s.toggleCurriculumPanel)
  const setLessonBig = useUIStore((s) => s.setLessonBig)
  const readerSize = useUIStore((s) => s.readerSize)
  const cycleReaderSize = useUIStore((s) => s.cycleReaderSize)
  const tourActive = useTourStore((s) => s.status === 'active')
  const missionActive = useMissionStore((s) => !!s.activeId)
  const guiding = tourActive || missionActive
  const [list, setList] = useState<'chapters' | 'cards' | null>(null)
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

  // "Read to me" (big reader only): stops by itself on a new card or when the reader closes.
  const readAloud = useReadAloud(scrollRef, `${big}:${currentStep.id}`)

  /** Lab and Challenge cards are built on a canvas of their own. */
  const buildsHere = currentStep.type === 'lab' || currentStep.type === 'challenge'
  function handleLetsDoIt() {
    useWorkspaceStore.getState().markStarted(labWorkspaceId(module.id, currentStep.id))
    setLessonBig(false)
  }

  /*
   * Big or small while moving through the book: in the big reader every move stays big. Next (or Next
   * Chapter) from the small panel opens the new card big, to read it first; Prev from the small panel stays
   * small (the kid is going back to something they already read).
   */
  const readNextBig = () => {
    if (!big) setLessonBig(true)
  }

  function handleNext() {
    if (isNavigating) return
    setIsNavigating(true)
    markStepComplete(currentStep.id)
    nextStep(totalSteps)
    readNextBig()
    setTimeout(() => setIsNavigating(false), 400)
  }

  /** Last card: Next Chapter goes straight on (the last chapter's Finish just says well done). */
  function handleFinishChapter() {
    if (isNavigating) return
    markStepComplete(currentStep.id)
    completeChapter(module.id)
    if (nextModule) goToNextChapter()
    else useUIStore.getState().addToast('🏁 You finished the whole book! Amazing work!', 'success')
  }

  function goToNextChapter() {
    if (!nextModule) return
    setIsNavigating(true)
    setList(null)
    openModule(nextModule.id, 0)
    readNextBig()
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
    readNextBig()
  }

  const lists = (
    <>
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
                onSelect={(i) => { goToStep(i); setList(null); readNextBig() }}
              />
            </ListOverlay>
          )}
        </AnimatePresence>
    </>
  )

  if (big) {
    const type = currentStep.type
    const accent = type === 'learn' ? 'text-violet-300' : type === 'lab' ? 'text-teal-300' : 'text-amber-300'
    const dot = type === 'learn' ? 'bg-violet-400' : type === 'lab' ? 'bg-teal-400' : 'bg-amber-400'
    const kind = type === 'learn' ? 'Learn' : type === 'lab' ? 'Guided Lab' : 'Challenge'
    const upcoming = module.steps[currentStepIndex + 1] ?? null
    const primary =
      'min-h-[48px] px-7 rounded-full text-[16px] font-heading font-extrabold text-white transition-all disabled:opacity-30 disabled:cursor-not-allowed'
    return (
      <div className="relative h-full flex flex-col bg-[#100c26] bg-[radial-gradient(ellipse_at_top,rgba(124,58,237,0.16),transparent_60%)]">
        {/* How far through the chapter: a hairline along the very top */}
        <div className="absolute top-0 inset-x-0 h-[3px] bg-white/[0.06]">
          <div
            className="h-full bg-gradient-to-r from-violet-400 to-teal-300 transition-all duration-500"
            style={{ width: `${Math.round(((currentStepIndex + 1) / totalSteps) * 100)}%` }}
          />
        </div>

        {/* One slim bar: where you are, and the way out */}
        <header className="flex-shrink-0 h-14 px-2 sm:px-5 flex items-center gap-1 sm:gap-2 border-b border-white/[0.06]">
          <button
            onClick={() => setList((l) => (l === 'chapters' ? null : 'chapters'))}
            aria-expanded={list === 'chapters'}
            className="min-w-0 min-h-[40px] flex items-center gap-2 px-3 rounded-full hover:bg-white/[0.07] transition-colors"
          >
            <span className="text-lg">{module.emoji}</span>
            <span className="truncate text-[14px] font-heading font-bold text-white/75">{module.title}</span>
            <span className="text-[11px] text-white/40">▾</span>
          </button>
          <button
            onClick={() => setList((l) => (l === 'cards' ? null : 'cards'))}
            aria-expanded={list === 'cards'}
            title="See all the cards in this chapter"
            className="flex-shrink-0 min-h-[40px] px-2 sm:px-3 rounded-full text-[13px] font-heading font-bold text-white/45 hover:text-white/80 hover:bg-white/[0.07] transition-colors"
          >
            <span className="hidden sm:inline">Card </span>{currentStepIndex + 1} of {totalSteps}
          </button>
          {readAloud.supported && (
            <button
              onClick={readAloud.reading ? readAloud.stop : readAloud.start}
              aria-pressed={readAloud.reading}
              aria-label={readAloud.reading ? 'Stop reading' : 'Read to me'}
              title={readAloud.reading ? 'Stop reading' : 'Read this card out loud'}
              className={`ml-auto flex-shrink-0 min-h-[40px] px-3 sm:px-4 rounded-full text-[13px] font-heading font-bold transition-colors ${
                readAloud.reading
                  ? 'text-teal-950 bg-teal-300 hover:bg-teal-200'
                  : 'text-teal-100 bg-teal-400/15 hover:bg-teal-400/25'
              }`}
            >
              {readAloud.reading ? '⏹' : '🔊'}<span className="hidden sm:inline">{readAloud.reading ? ' Stop' : ' Read to me'}</span>
            </button>
          )}
          <button
            onClick={cycleReaderSize}
            title={`Text size: ${READER_SIZE_NAME[readerSize]} (tap to change)`}
            aria-label={`Text size: ${READER_SIZE_NAME[readerSize]}`}
            className={`${readAloud.supported ? '' : 'ml-auto '}flex-shrink-0 min-h-[40px] min-w-[40px] sm:min-w-[52px] px-2 sm:px-3 rounded-full flex items-end justify-center gap-0.5 font-heading font-extrabold text-white/70 bg-white/[0.06] hover:bg-white/[0.12] hover:text-white transition-colors`}
          >
            <span className="text-[12px] leading-[1.6]">A</span>
            <span className="text-[17px] leading-[1.35]">a</span>
            <span className="ml-1 mb-[0.55em] hidden sm:flex gap-[3px]">
              {[0, 1, 2].map((i) => (
                <span key={i} className={`w-[4px] h-[4px] rounded-full ${i <= readerSize ? 'bg-teal-300' : 'bg-white/20'}`} />
              ))}
            </span>
          </button>
          <button
            onClick={() => setLessonBig(false)}
            title={buildsHere ? 'Go to the canvas' : 'Make the lesson small'}
            className="flex-shrink-0 min-h-[40px] px-3 sm:px-4 rounded-full text-[13px] font-heading font-bold text-white/60 bg-white/[0.06] hover:bg-white/[0.12] hover:text-white transition-colors"
          >
            {buildsHere ? 'Go to canvas' : 'Make small'}
          </button>
        </header>

        {/* The page */}
        <div ref={scrollRef} className="flex-1 min-h-0 overflow-y-auto overscroll-contain">
          <AnimatePresence mode="wait" initial={false}>
            <motion.article
              key={currentStep.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
              className="mx-auto w-full max-w-[680px] px-6 pt-8 sm:pt-12 pb-20"
              // Aa: zoom scales every type size and the column together, so lines keep the same length in words.
              style={{ zoom: READER_ZOOM[readerSize] }}
            >
              <p data-noread className={`flex items-center gap-2 text-[13px] font-heading font-extrabold uppercase tracking-[0.14em] ${accent}`}>
                <span className={`w-2 h-2 rounded-full ${dot}`} />
                {kind}
              </p>
              <h1 className="mt-2.5 mb-7 sm:mb-9 text-[30px] sm:text-[34px] leading-[1.15] font-heading font-extrabold text-white tracking-tight">
                {currentStep.title}
              </h1>
              {type === 'learn' && <ReaderLearn step={currentStep} />}
              {type === 'lab' && <ReaderLab step={currentStep} />}
              {type === 'challenge' && <ReaderChallenge step={currentStep} />}
            </motion.article>
          </AnimatePresence>
        </div>

        {/* Back and forward, out of the way of the reading */}
        <footer className="flex-shrink-0 border-t border-white/[0.06] bg-[#100c26]/90 backdrop-blur">
          <div className="mx-auto w-full max-w-[760px] h-[72px] px-4 flex items-center gap-3">
          <button
            onClick={handlePrev}
            disabled={currentStepIndex === 0 || isNavigating}
            className="flex-shrink-0 min-h-[48px] px-5 rounded-full text-[15px] font-heading font-bold text-white/60 hover:text-white hover:bg-white/[0.07] transition-colors disabled:opacity-25 disabled:cursor-not-allowed"
          >
            ← Back
          </button>
          <div className="ml-auto min-w-0 flex items-center gap-3">
            {buildsHere ? (
              <button
                onClick={handleLetsDoIt}
                data-tour="lets-do-it"
                className={`${primary} bg-gradient-to-r from-teal-400 to-violet-500 shadow-[0_6px_24px_rgba(45,212,191,0.35)] hover:shadow-[0_6px_30px_rgba(45,212,191,0.55)]`}
              >
                Let&apos;s do it! 🚀
              </button>
            ) : isLastStep ? (
              <button
                onClick={handleFinishChapter}
                disabled={isNavigating}
                title={nextModule ? `Next chapter: ${nextModule.title}` : 'Finish the book'}
                className={`${primary} max-w-full flex items-center gap-2 bg-gradient-to-r from-amber-500 to-orange-500`}
              >
                {nextModule ? (
                  <>
                    <span className="flex-shrink-0">Next chapter:</span>
                    <span className="truncate font-bold opacity-90">{nextModule.emoji} {nextModule.title}</span>
                    <span className="flex-shrink-0">→</span>
                  </>
                ) : (
                  '🏁 Finish'
                )}
              </button>
            ) : (
              // Say what comes next, so "how much more?" has an answer.
              <button
                onClick={handleNext}
                disabled={isNavigating}
                title={upcoming ? `Next: ${upcoming.title}` : 'Next'}
                className={`${primary} max-w-full flex items-center gap-2 bg-gradient-to-r from-violet-500 to-teal-400`}
              >
                <span className="flex-shrink-0">Next{upcoming ? ':' : ''}</span>
                {upcoming && <span className="truncate font-bold opacity-90">{upcoming.title.replace(/\s+/g, ' ')}</span>}
                <span className="flex-shrink-0">→</span>
              </button>
            )}
          </div>
          </div>
        </footer>

        {lists}
      </div>
    )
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
          {!guiding && (
            <button
              onClick={() => setLessonBig(true)}
              data-tour="read-big"
              title="Read this card big"
              className="ml-auto min-h-[30px] px-2 rounded-lg text-[11px] font-heading font-bold text-violet-200 bg-violet-500/15 border border-violet-400/25 hover:bg-violet-500/25 transition-colors"
            >
              📖 Read big
            </button>
          )}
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

      {lists}
    </div>
  )
}
