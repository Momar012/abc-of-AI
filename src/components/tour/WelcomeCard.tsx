'use client'

import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useTourStore } from '@/store/useTourStore'
import { useUIStore } from '@/store/useUIStore'
import { useOnboardingStore } from '@/store/useOnboardingStore'
import GlowButton from '@/components/ui/GlowButton'
import AbitaWordmark from '@/components/ui/AbitaWordmark'
import WelcomeVideo from '@/components/onboarding/WelcomeVideo'
import JourneySteps from '@/components/onboarding/JourneySteps'

/** First visit: watch the welcome video, then start the hands-on Getting Started tour. */
export default function WelcomeCard() {
  const status = useTourStore((s) => s.status)
  const start = useTourStore((s) => s.start)
  const skipTour = useTourStore((s) => s.skipTour)
  const setFirstVisitSeen = useUIStore((s) => s.setFirstVisitSeen)
  const markVideoSeen = useOnboardingStore((s) => s.markVideoSeen)
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])

  const show = mounted && status === 'unseen'

  const begin = () => { markVideoSeen(); setFirstVisitSeen(); start() }
  const skip = () => {
    markVideoSeen()
    setFirstVisitSeen()
    skipTour()
    useUIStore.getState().addToast('🚀 Your Getting Started list is in the bottom-right corner', 'info')
  }

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[10010] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
        >
          <motion.div
            initial={{ scale: 0.85, y: 30 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.9, y: 20 }}
            transition={{ type: 'spring', stiffness: 350, damping: 28 }}
            className="glass-card max-w-2xl w-full max-h-full overflow-y-auto p-5 sm:p-7 text-center"
          >
            <h2 className="font-heading font-extrabold text-2xl text-white mb-1">
              Welcome to <AbitaWordmark className="text-2xl" />! 🤖
            </h2>
            <p className="text-white/65 font-body text-sm mb-3">
              Finish these <span className="text-cyan-300 font-semibold">3 steps</span> and the curriculum is all yours!
            </p>
            <div className="mb-4"><JourneySteps at="video" /></div>

            <p className="text-left text-[11px] font-heading font-bold uppercase tracking-wider text-cyan-300 mb-1.5">Step 1 of 3 · Watch the welcome video</p>
            <WelcomeVideo />
            <div className="mb-5" />

            <div className="flex flex-col gap-2 max-w-sm mx-auto">
              <GlowButton size="lg" onClick={begin}>
                Done watching? Step 2: Getting Started →
              </GlowButton>
              <button
                onClick={skip}
                className="py-2 text-sm font-heading text-white/45 hover:text-white transition-colors"
              >
                I already know ABITA — skip
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
