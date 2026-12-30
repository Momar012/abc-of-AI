'use client'

import { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useTourStore } from '@/store/useTourStore'
import { useUIStore } from '@/store/useUIStore'
import { useOnboardingStore } from '@/store/useOnboardingStore'
import GlowButton from '@/components/ui/GlowButton'
import AbitaWordmark from '@/components/ui/AbitaWordmark'
import WelcomeVideo from '@/components/onboarding/WelcomeVideo'
import JourneySteps from '@/components/onboarding/JourneySteps'
import { WHY_VIDEO_URL } from '@/lib/onboarding/config'
import { isBookVisit } from '@/lib/curriculum/bookLink'

/**
 * First visit, two screens: (1) the welcome video, then (2) a short "why the tour and missions matter"
 * video, then the hands-on Getting Started tour starts. Which screen shows comes from the saved
 * videoSeen flag, so a reload keeps the kid where they were.
 */
export default function WelcomeCard() {
  const status = useTourStore((s) => s.status)
  const start = useTourStore((s) => s.start)
  const skipTour = useTourStore((s) => s.skipTour)
  const setFirstVisitSeen = useUIStore((s) => s.setFirstVisitSeen)
  const videoSeen = useOnboardingStore((s) => s.videoSeen)
  const markVideoSeen = useOnboardingStore((s) => s.markVideoSeen)
  const [backToWelcome, setBackToWelcome] = useState(false)
  const screen: 'welcome' | 'why' = videoSeen && !backToWelcome ? 'why' : 'welcome'
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])

  const show = mounted && status === 'unseen' && !isBookVisit()

  // Size the video to the space left on screen, so the buttons below it are never pushed off
  // short laptop/Chromebook screens. (Everything else in the card is measured; the video gets the rest.)
  const cardRef = useRef<HTMLDivElement>(null)
  const videoBoxRef = useRef<HTMLDivElement>(null)
  const [videoMax, setVideoMax] = useState<string | undefined>(undefined)
  useEffect(() => {
    if (!show) return
    const fit = () => {
      const card = cardRef.current
      const box = videoBoxRef.current
      if (!card || !box) return
      const others = card.scrollHeight - box.offsetHeight
      const room = window.innerHeight - 32 - others // 32 = the overlay's padding
      setVideoMax(`${Math.max(240, Math.floor((room * 16) / 9))}px`)
    }
    fit()
    const t = window.setTimeout(fit, 400) // again once the pop-in animation settles
    window.addEventListener('resize', fit)
    return () => { window.clearTimeout(t); window.removeEventListener('resize', fit) }
  }, [show, screen])

  const toWhy = () => { markVideoSeen(); setBackToWelcome(false) }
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
            ref={cardRef}
            className="glass-card max-w-2xl w-full max-h-full overflow-y-auto p-4 sm:p-6 text-center"
          >
            {screen === 'welcome' ? (
              <>
                <h2 className="font-heading font-extrabold text-2xl text-white mb-1">
                  Welcome to <AbitaWordmark className="text-2xl" />! 🤖
                </h2>
                <p className="text-white/65 font-body text-sm mb-3 [@media(max-height:560px)]:hidden">
                  Finish these <span className="text-cyan-300 font-semibold">3 steps</span> and the curriculum is all yours!
                </p>
                <div className="mb-3 [@media(max-height:560px)]:hidden"><JourneySteps at="video" /></div>
                <p className="text-left text-[11px] font-heading font-bold uppercase tracking-wider text-cyan-300 mb-1.5">Step 1 of 3 · Watch the welcome video</p>
              </>
            ) : (
              <>
                <h2 className="font-heading font-extrabold text-2xl text-white mb-1">Before you start 🚀</h2>
                <p className="text-white/65 font-body text-sm mb-3 [@media(max-height:560px)]:hidden">
                  Watch this quick video: it shows why the next <span className="text-cyan-300 font-semibold">2 steps</span> make the curriculum easy.
                </p>
                <div className="mb-3 [@media(max-height:560px)]:hidden"><JourneySteps at="tour" /></div>
                <p className="text-left text-[11px] font-heading font-bold uppercase tracking-wider text-cyan-300 mb-1.5">Why the tour and missions matter</p>
              </>
            )}
            <div ref={videoBoxRef}>
              {screen === 'welcome' ? (
                <WelcomeVideo key="welcome" maxWidth={videoMax} />
              ) : (
                <WelcomeVideo key="why" url={WHY_VIDEO_URL} title="Why the tour and missions matter" maxWidth={videoMax} />
              )}
            </div>
            <div className="mb-4" />

            <div className="flex flex-col gap-2 max-w-sm mx-auto">
              {screen === 'welcome' ? (
                <GlowButton size="lg" onClick={toWhy}>Done watching? Next →</GlowButton>
              ) : (
                <GlowButton size="lg" onClick={begin}>I&apos;m ready! Step 2: Getting Started tour →</GlowButton>
              )}
              <div className="flex items-center justify-center gap-4">
                {screen === 'why' && (
                  <button
                    onClick={() => setBackToWelcome(true)}
                    className="py-1.5 text-sm font-heading text-white/45 hover:text-white transition-colors"
                  >
                    ← Back
                  </button>
                )}
                <button
                  onClick={skip}
                  className="py-1.5 text-sm font-heading text-white/45 hover:text-white transition-colors"
                >
                  I already know ABITA — skip
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
