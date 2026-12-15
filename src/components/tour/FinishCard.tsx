'use client'

import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useTourStore } from '@/store/useTourStore'
import { useUIStore } from '@/store/useUIStore'
import GlowButton from '@/components/ui/GlowButton'
import { MISSIONS, MISSION_TOTAL, startMission } from '@/lib/missions/missions'
import { MAX_POINTS } from '@/lib/missions/milestones'
import { openCurriculum } from '@/store/useOnboardingStore'

const CONFETTI = ['🎉', '✨', '⭐', '💡', '🎊', '🌟', '🧠', '🚀']

/** After the last Getting Started step: a small "done so far → next" card with one clear action. */
export default function FinishCard() {
  const justFinished = useTourStore((s) => s.justFinished)
  const dismissFinish = useTourStore((s) => s.dismissFinish)
  const [pieces, setPieces] = useState<{ id: number; x: number; e: string; d: number }[]>([])

  useEffect(() => {
    if (!justFinished) return
    const ui = useUIStore.getState()
    if (!ui.earnedBadges.includes('explorer')) {
      ui.earnBadge('explorer')
      ui.addToast('🧭 New badge: ABITA Explorer!', 'success')
    }
    setPieces(
      Array.from({ length: 28 }, (_, i) => ({
        id: i,
        x: Math.random() * 100,
        e: CONFETTI[i % CONFETTI.length],
        d: Math.random() * 0.6,
      }))
    )
  }, [justFinished])

  const hasMissions = !!MISSIONS[0]
  const rows: { label: string; sub?: string; state: 'done' | 'next' | 'later' }[] = [
    { label: '🎬 Welcome video', state: 'done' },
    { label: '🧭 Getting Started tour', state: 'done' },
    ...(hasMissions
      ? [{ label: `🎯 ${MISSION_TOTAL} Missions`, sub: `Learn your tools · up to ${MAX_POINTS} XP`, state: 'next' as const }]
      : []),
    { label: '🧠 Curriculum', state: hasMissions ? 'later' : 'next' },
  ]

  const close = () => {
    dismissFinish()
    openCurriculum()
  }

  return (
    <AnimatePresence>
      {justFinished && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[10010] flex items-center justify-center p-4 bg-black/55 backdrop-blur-sm overflow-hidden"
        >
          {pieces.map((p) => (
            <motion.span
              key={p.id}
              className="pointer-events-none absolute top-0 text-2xl"
              style={{ left: `${p.x}%` }}
              initial={{ y: -40, rotate: 0, opacity: 1 }}
              animate={{ y: '105vh', rotate: 360, opacity: [1, 1, 0] }}
              transition={{ duration: 2.4, delay: p.d, ease: 'easeIn' }}
            >
              {p.e}
            </motion.span>
          ))}
          <motion.div
            initial={{ scale: 0.8, y: 30 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.9 }}
            transition={{ type: 'spring', stiffness: 320, damping: 24 }}
            // One small column on every screen; scrolls only as a last resort on very short screens.
            className="relative glass-card max-w-sm w-full max-h-full overflow-y-auto p-6 [@media(max-height:640px)]:p-4 text-center"
          >
            {/* What just happened */}
            <div className="text-5xl [@media(max-height:640px)]:text-3xl">🧭</div>
            <h2 className="mt-2 font-heading font-extrabold text-xl text-white">You&apos;re ready to build!</h2>
            <p className="mt-1 text-xs font-heading font-bold text-cyan-300">🏅 ABITA Explorer badge earned</p>

            {/* Done so far → next */}
            <ol className="mt-5 [@media(max-height:640px)]:mt-3 flex flex-col gap-1.5 text-left font-heading">
              {rows.map((r) => (
                <li
                  key={r.label}
                  className={`flex items-center gap-3 px-3 py-2 rounded-xl border ${
                    r.state === 'next'
                      ? 'bg-amber-500/15 border-amber-300/50'
                      : 'border-transparent'
                  }`}
                >
                  <span
                    className={`w-6 h-6 flex-shrink-0 flex items-center justify-center rounded-full text-xs font-bold ${
                      r.state === 'done'
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : r.state === 'next'
                          ? 'bg-amber-400 text-slate-900'
                          : 'bg-white/5 text-white/30'
                    }`}
                  >
                    {r.state === 'done' ? '✓' : r.state === 'next' ? '▶' : '○'}
                  </span>
                  <span className="flex-1 min-w-0">
                    <span className={`block text-sm ${r.state === 'later' ? 'text-white/40' : r.state === 'next' ? 'text-white font-extrabold' : 'text-white/75'}`}>
                      {r.label}
                    </span>
                    {r.sub && <span className="block text-[11px] text-amber-200/80 font-body">{r.sub}</span>}
                  </span>
                  {r.state !== 'later' && (
                    <span
                      className={`text-[10px] font-bold uppercase tracking-wider ${r.state === 'next' ? 'text-amber-300' : 'text-emerald-300/70'}`}
                    >
                      {r.state === 'next' ? 'Next' : 'Done'}
                    </span>
                  )}
                </li>
              ))}
            </ol>

            {/* One clear action, one way out */}
            {hasMissions ? (
              <GlowButton size="lg" onClick={() => { dismissFinish(); startMission(MISSIONS[0].id) }} className="w-full mt-5 [@media(max-height:640px)]:mt-3">
                🎯 Start Mission 1
              </GlowButton>
            ) : (
              <GlowButton size="lg" onClick={close} className="w-full mt-5 [@media(max-height:640px)]:mt-3">
                🧠 Open the Curriculum
              </GlowButton>
            )}
            {hasMissions && (
              <button
                onClick={close}
                className="mt-2 min-h-[36px] px-3 text-xs font-heading font-bold text-white/50 hover:text-white/80 transition-colors"
              >
                Skip to the Curriculum
              </button>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
