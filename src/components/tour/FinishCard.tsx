'use client'

import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useTourStore } from '@/store/useTourStore'
import { useUIStore } from '@/store/useUIStore'
import GlowButton from '@/components/ui/GlowButton'
import { MISSIONS, MISSION_TOTAL, startMission } from '@/lib/missions/missions'
import { MAX_POINTS } from '@/lib/missions/milestones'
import JourneySteps from '@/components/onboarding/JourneySteps'
import { openCurriculum } from '@/store/useOnboardingStore'

const CONFETTI = ['🎉', '✨', '⭐', '💡', '🎊', '🌟', '🧠', '🚀']

/** Celebration after the last Getting Started step: badge + hand-off to the lessons. */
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
            // Wide screens (every Chromebook): two columns, so both buttons show without scrolling.
            // Narrow screens: one column, scrolling only as a last resort.
            className="relative glass-card max-w-sm md:max-w-3xl w-full max-h-full overflow-y-auto p-5 sm:p-7 [@media(max-height:640px)]:p-5 text-center md:grid md:grid-cols-2 md:gap-7 md:items-center"
          >
            {/* Left: the celebration */}
            <div className="md:text-left">
              <div className="text-6xl [@media(max-height:640px)]:text-4xl mb-3 [@media(max-height:640px)]:mb-2">🧭</div>
              <h2 className="font-heading font-extrabold text-2xl text-white mb-1">You&apos;re ready to build!</h2>
              <p className="text-cyan-300 font-heading font-bold mb-3 [@media(max-height:640px)]:mb-2">Step 2 done · you earned the ABITA Explorer badge</p>
              <div className="mb-4 [@media(max-height:640px)]:mb-3 md:[&_ol]:justify-start"><JourneySteps at="missions" compact /></div>
              <p className="text-white/70 font-body text-sm leading-relaxed mb-5 md:mb-0">
                You can build and run blocks, change their properties, move around the canvas, and find
                your way through the chapters and cards.
              </p>
            </div>

            {/* Right: what to do next */}
            <div>
            {/* Next step: the missions chapter (Become an ABITA Pro), or straight to lessons */}
            {MISSIONS[0] && (
              <div className="rounded-2xl p-4 mb-3 text-left bg-gradient-to-br from-amber-500/15 to-orange-500/5 border border-amber-400/30">
                <p className="text-[10px] font-heading font-bold uppercase tracking-wider text-amber-300">Step 3 of 3 · last one!</p>
                <p className="font-heading font-extrabold text-white text-lg mt-0.5">🎯 Become an ABITA Pro</p>
                <p className="text-xs text-white/65 font-body mt-1 leading-relaxed">
                  Get to know your tools! {MISSION_TOTAL} short missions teach you how ABITA works, so building AI
                  later is easy. Earn up to <span className="text-amber-200 font-bold">{MAX_POINTS} XP</span> and the 🎯 Mission Master badge.
                </p>
                <GlowButton
                  size="lg"
                  onClick={() => { dismissFinish(); startMission(MISSIONS[0].id) }}
                  className="w-full mt-3"
                >
                  🎯 Start Mission 1
                </GlowButton>
              </div>
            )}
            <button
              onClick={close}
              className="w-full py-2.5 rounded-xl text-sm font-heading font-bold text-white/70 bg-white/5 border border-white/10 hover:bg-white/10 transition-colors"
            >
              🧠 Skip for now, go to the Curriculum
            </button>
            <p className="mt-3 text-[11px] text-white/45 font-body">
              Your <span className="text-cyan-300 font-semibold">🚀 Getting Started</span> list stays in the bottom-right corner.
              You can always come back to it.
            </p>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
