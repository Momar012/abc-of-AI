'use client'

import { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import AbitaWordmark from '@/components/ui/AbitaWordmark'
import FeedbackButton from '@/components/feedback/FeedbackButton'
import { useTourStore } from '@/store/useTourStore'
import { useMissionStore } from '@/store/useMissionStore'
import { useOnboardingStore, replayTour } from '@/store/useOnboardingStore'

/**
 * Minimal header: just a "🧭 Guide" menu, the place to come back to any time (checklist, tour,
 * missions, trophies). Onboarding progress lives in the floating
 * 🚀 Getting Started checklist (bottom-right), so the header stays clean.
 */
export default function TopNav() {
  const tourStatus = useTourStore((s) => s.status)
  const showChecklist = useOnboardingStore((s) => s.showChecklist)
  const guideHintAt = useOnboardingStore((s) => s.guideHintAt)
  // The checklist just closed: glow the Guide button for a moment so kids see where to find it again.
  const [glow, setGlow] = useState(false)
  useEffect(() => {
    if (!guideHintAt) return
    setGlow(true)
    const t = window.setTimeout(() => setGlow(false), 4000)
    return () => window.clearTimeout(t)
  }, [guideHintAt])
  const [mounted, setMounted] = useState(false)
  const [helpOpen, setHelpOpen] = useState(false)
  const helpRef = useRef<HTMLDivElement>(null)
  useEffect(() => setMounted(true), [])

  // Close the menu when clicking anywhere else.
  useEffect(() => {
    if (!helpOpen) return
    const close = (e: PointerEvent) => {
      if (!helpRef.current?.contains(e.target as Node)) setHelpOpen(false)
    }
    document.addEventListener('pointerdown', close)
    return () => document.removeEventListener('pointerdown', close)
  }, [helpOpen])

  const store = useMissionStore.getState
  const showHeader = mounted && tourStatus !== 'active' && tourStatus !== 'unseen'

  const menu = [
    { icon: '🚀', label: 'Getting Started list', onClick: showChecklist },
    { icon: '🎓', label: 'Replay the tour', onClick: replayTour },
    { icon: '🎯', label: 'Missions', onClick: () => store().openPanel() },
    { icon: '🏅', label: 'My trophies', onClick: () => store().setTrophyOpen(true) },
  ]

  return (
    <header className="flex items-center gap-3 px-4 sm:px-6 py-2.5 glass-panel rounded-none border-b border-white/10 sticky top-0 z-40">
      <div className="flex items-center gap-3 min-w-0">
        <span className="text-2xl">🤖</span>
        <AbitaWordmark className="text-lg" />
        <span className="text-white/40 text-sm hidden lg:inline">AI Sandbox for Kids</span>
      </div>

      {showHeader && (
        <div className="ml-auto flex items-center gap-2">
          <FeedbackButton />
          <div ref={helpRef} className="relative">
            <button
              onClick={() => { setGlow(false); setHelpOpen((o) => !o) }}
              title="Guide"
              aria-label="Guide menu"
              aria-haspopup="menu"
              aria-expanded={helpOpen}
              className={`h-9 px-3 rounded-full flex items-center gap-1.5 text-sm font-heading font-bold text-white/85 bg-white/5 border border-cyan-300/30 hover:bg-white/10 hover:text-white hover:border-cyan-300/60 transition-colors ${
                glow ? 'animate-pulse ring-2 ring-cyan-300/70 shadow-[0_0_18px_rgba(103,232,249,0.55)] border-cyan-300/80 text-white' : ''
              }`}
            >
              <span className="text-base leading-none">🧭</span>
              <span className="hidden sm:inline">Guide</span>
              <span className={`text-[10px] text-white/55 transition-transform ${helpOpen ? 'rotate-180' : ''}`}>▾</span>
            </button>
            <AnimatePresence>
              {helpOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -4, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -4, scale: 0.97 }}
                  transition={{ duration: 0.12 }}
                  className="absolute right-0 top-full mt-2 w-52 p-1 glass-panel rounded-xl shadow-xl z-50"
                  role="menu"
                >
                  {menu.map((item) => (
                    <button
                      key={item.label}
                      role="menuitem"
                      onClick={() => { setHelpOpen(false); item.onClick() }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 min-h-[38px] rounded-lg text-left text-sm font-heading font-semibold text-white/80 hover:bg-white/10 hover:text-white"
                    >
                      <span className="text-base leading-none">{item.icon}</span>
                      {item.label}
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      )}
    </header>
  )
}
