'use client'

import { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useOnboardingStore, useJourney, replayTour, nextMission, openCurriculum, startCurriculum } from '@/store/useOnboardingStore'
import { useMissionStore } from '@/store/useMissionStore'
import { useUIStore } from '@/store/useUIStore'
import { MISSION_TOTAL, missionNumber, startMission } from '@/lib/missions/missions'
import WelcomeVideo from './WelcomeVideo'
import { WELCOME_VIDEO_URL, WHY_VIDEO_URL } from '@/lib/onboarding/config'

/** Big video popup, opened from the checklist (the playground stays behind it). */
export function WelcomeVideoModal() {
  const which = useOnboardingStore((s) => s.videoOpen)
  const close = useOnboardingStore((s) => s.closeVideo)
  const open = which !== null
  const title = which === 'why' ? '🎬 Why the tour and missions matter' : '🎬 Welcome to ABITA'
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[10015] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
          onClick={close}
        >
          <div className="glass-card w-full max-w-3xl max-h-full overflow-y-auto p-4 sm:p-5" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={title}>
            <div className="flex items-center justify-between mb-3">
              <p className="font-heading font-extrabold text-white">{title}</p>
              <button onClick={close} aria-label="Close video" className="w-9 h-9 rounded-full text-white/60 hover:text-white hover:bg-white/10">✕</button>
            </div>
            {/* Header + padding take ~140px; the video gets the rest of the screen height. */}
            <WelcomeVideo
              key={which ?? 'none'}
              autoPlay
              url={which === 'why' ? WHY_VIDEO_URL : WELCOME_VIDEO_URL}
              title={title.replace('🎬 ', '')}
              maxWidth="max(240px, calc((100dvh - 140px) * 16 / 9))"
            />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

function Row({
  n, label, sub, done, current, action, onAction, extra, onExtra,
}: {
  n: number; label: string; sub?: string; done: boolean; current: boolean; action?: string; onAction?: () => void
  /** Small secondary link under the label (e.g. "▶ Why it matters"). */
  extra?: string; onExtra?: () => void
}) {
  return (
    <div className={`rounded-xl px-2.5 py-2 ${current ? 'bg-cyan-500/10 border border-cyan-300/40' : 'border border-transparent'}`}>
      <div className="flex items-center gap-2.5">
        <span
          className={`w-6 h-6 flex-shrink-0 rounded-full flex items-center justify-center text-[11px] font-heading font-extrabold ${
            done ? 'bg-emerald-500/25 text-emerald-200 border border-emerald-400/40' : current ? 'bg-cyan-400/25 text-cyan-50 border border-cyan-300/50' : 'bg-white/8 text-white/45 border border-white/10'
          }`}
        >
          {done ? '✓' : n}
        </span>
        <div className="min-w-0 flex-1">
          <p className={`text-sm font-heading font-bold leading-tight ${done ? 'text-white/55' : 'text-white'}`}>{label}</p>
          {sub && <p className="text-[11px] text-white/50 font-body">{sub}</p>}
          {extra && (
            <button onClick={onExtra} className="text-[11px] font-heading font-bold text-cyan-300/80 hover:text-cyan-200">
              {extra}
            </button>
          )}
        </div>
        {action && !current && (
          <button onClick={onAction} className="flex-shrink-0 text-[11px] font-heading font-bold text-white/55 hover:text-white px-2 py-1 rounded-lg hover:bg-white/10">
            {action}
          </button>
        )}
      </div>
      {action && current && (
        <button
          onClick={onAction}
          className="mt-2 w-full min-h-[36px] rounded-lg text-sm font-heading font-bold text-white bg-gradient-to-r from-violet-500 to-teal-400 shadow-lg hover:shadow-violet-500/30"
        >
          {action}
        </button>
      )}
    </div>
  )
}

/**
 * Floating "🚀 Getting Started" checklist in the playground's bottom-right corner.
 * Shrinks to a small pill, steps aside while the tour, a mission or a block's settings are open,
 * and can be closed once everything is done (it comes back from the 🧭 Guide menu at the top).
 */
export default function GettingStartedChecklist() {
  const j = useJourney()
  const open = useOnboardingStore((s) => s.checklistOpen)
  const hidden = useOnboardingStore((s) => s.checklistHidden)
  const setOpen = useOnboardingStore((s) => s.setChecklistOpen)
  const hide = useOnboardingStore((s) => s.hideChecklist)
  const openVideo = useOnboardingStore((s) => s.openVideo)
  const activeMission = useMissionStore((s) => s.activeId)
  const blockSelected = useUIStore((s) => !!s.selectedBlockId)
  const [mounted, setMounted] = useState(false)
  useEffect(() => {
    setMounted(true)
    // Phones / very short screens: start as the small pill so the list doesn't cover the lessons.
    if (window.innerWidth < 640 || window.innerHeight < 560) setOpen(false)
  }, [setOpen])

  // A step just got done → pop the list open so the kid sees what's next.
  const prevStep = useRef<string | null>(null)
  useEffect(() => {
    if (!mounted) return
    if (prevStep.current && prevStep.current !== j.step) setOpen(true)
    prevStep.current = j.step
  }, [mounted, j.step, setOpen])

  const busy = j.tourStatus === 'unseen' || j.tourStatus === 'active' || !!activeMission || blockSelected
  const show = mounted && !hidden && !busy
  const next = nextMission(j.results)
  const ready = j.step === 'ready'

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          data-canvas-avoid
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 16 }}
          className="fixed z-[9000] bottom-4 right-4"
        >
          {!open ? (
            <motion.button
              onClick={() => setOpen(true)}
              title="Getting Started"
              animate={ready ? undefined : { boxShadow: ['0 0 0px rgba(34,211,238,0)', '0 0 14px rgba(34,211,238,0.5)', '0 0 0px rgba(34,211,238,0)'] }}
              transition={{ duration: 2.2, repeat: Infinity }}
              className="flex items-center gap-2 h-10 pl-3 pr-4 rounded-full glass-card border border-cyan-300/40 text-sm font-heading font-bold text-cyan-50 hover:border-cyan-300/70"
            >
              <span>{ready ? '🎓' : '🚀'}</span>
              {ready ? 'All done!' : `Getting Started ${j.stepsDone}/3`}
            </motion.button>
          ) : (
            <div
              className="glass-card border border-cyan-300/30 shadow-2xl p-3 overflow-y-auto overscroll-contain"
              style={{ width: 'min(300px, calc(100vw - 32px))', maxHeight: 'calc(100dvh - 88px)' }}
              role="region"
              aria-label="Getting Started checklist"
            >
              <div className="flex items-center gap-2 px-1 mb-1">
                <p className="flex-1 font-heading font-extrabold text-white text-sm">
                  {ready ? '🎓 You’re ready!' : '🚀 Getting Started'}
                </p>
                <span className="text-[11px] font-heading font-bold text-cyan-200">{j.stepsDone}/3</span>
                <button
                  onClick={() => setOpen(false)}
                  aria-label="Minimise"
                  title="Minimise"
                  className="w-7 h-7 rounded-full flex items-center justify-center text-white/50 hover:text-white hover:bg-white/10"
                >
                  –
                </button>
              </div>
              <div className="h-1 mx-1 mb-2 rounded-full bg-white/10 overflow-hidden">
                <div className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-emerald-400 transition-all duration-500" style={{ width: `${(j.stepsDone / 3) * 100}%` }} />
              </div>

              {ready ? (
                <div className="px-1 pb-1">
                  <p className="text-xs text-white/70 font-body mb-3">
                    You finished all 3 steps and earned <b className="text-amber-200">{j.xp} XP</b>. Time to start the curriculum!
                  </p>
                  <button
                    onClick={startCurriculum}
                    className="w-full min-h-[38px] rounded-lg text-sm font-heading font-bold text-white bg-gradient-to-r from-violet-500 to-teal-400 shadow-lg"
                  >
                    🧠 Start the curriculum
                  </button>
                  <button onClick={hide} className="w-full mt-1.5 py-1.5 text-[11px] font-heading text-white/45 hover:text-white">
                    Close this list (find it again under 🧭 Guide at the top)
                  </button>
                </div>
              ) : (
                <div className="flex flex-col gap-1">
                  <p className="px-1 mb-1 text-[11px] text-white/55 font-body">Finish these 3 steps to become an ABITA Pro.</p>
                  <Row
                    n={1} label="Watch the welcome video" done={j.videoSeen || j.tourDone} current={j.step === 'video'}
                    action={j.step === 'video' ? '▶ Watch the video' : '▶ Watch'} onAction={() => openVideo('welcome')}
                  />
                  <Row
                    n={2} label="Getting Started tour" sub={j.step === 'tour' ? 'Build a light switch · 5 min' : undefined}
                    done={j.tourDone} current={j.step === 'tour'}
                    action={j.tourDone ? '↻ Replay' : j.step === 'tour' ? '🧭 Start the tour' : undefined} onAction={replayTour}
                    extra="▶ Why it matters" onExtra={() => openVideo('why')}
                  />
                  <Row
                    n={3} label="Become an ABITA Pro" sub={`${j.missionsDone}/${MISSION_TOTAL} missions · ⚡ ${j.xp} XP`}
                    done={j.allMissions} current={j.step === 'missions'}
                    action={j.step === 'missions' && next ? `🎯 ${j.missionsDone ? `Continue Mission ${missionNumber(next.id)}` : 'Start Mission 1'}` : undefined}
                    onAction={() => next && startMission(next.id)}
                  />
                  <button onClick={openCurriculum} className="mt-1 text-[11px] font-heading text-white/40 hover:text-white/80 self-center">
                    Peek at the curriculum anyway →
                  </button>
                </div>
              )}
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  )
}
