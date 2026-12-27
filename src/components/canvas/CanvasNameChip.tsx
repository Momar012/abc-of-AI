'use client'

import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { CURRICULUM } from '@/data/curriculum'
import { useWorkspaceStore, PLAYGROUND, MISSION } from '@/store/useWorkspaceStore'
import { workspaceHasBlocks } from '@/lib/canvas/workspaces'

/** Whose canvas this is, for a kid: "🔬 Guided Lab 1: Turn On the Bulb" or "🛝 Playground". */
function nameOf(id: string): string | null {
  if (id === MISSION) return null
  if (id === PLAYGROUND) return '🛝 Playground'
  const [moduleId, stepId] = id.split('/')
  const step = CURRICULUM.find((m) => m.id === moduleId)?.steps.find((s) => s.id === stepId)
  return step ? step.title.replace(/\s+/g, ' ').trim() : null
}

/**
 * Each lab has its own canvas, so blocks "disappear" when the card changes. This says why: when a canvas
 * comes up it greets the kid for a moment ("Fresh canvas, ready to build!" / "Welcome back, your build is
 * here"), then stays as a quiet name tag.
 */
export default function CanvasNameChip({ hidden }: { hidden: boolean }) {
  const activeId = useWorkspaceStore((s) => s.activeId)
  const [greeting, setGreeting] = useState<string | null>(null)

  useEffect(() => {
    setGreeting(null)
    // Let the canvas (and, on first load, the saved blocks) come in before looking at it.
    const look = window.setTimeout(() => {
      setGreeting(workspaceHasBlocks(activeId) ? 'Welcome back, your build is here' : 'Fresh canvas, ready to build!')
    }, 300)
    const quiet = window.setTimeout(() => setGreeting(null), 3600)
    return () => {
      window.clearTimeout(look)
      window.clearTimeout(quiet)
    }
  }, [activeId])

  const name = nameOf(activeId)
  if (hidden || !name) return null

  return (
    <motion.div
      layout
      transition={{ duration: 0.3, ease: [0.32, 0.72, 0, 1] }}
      // Small, but click-to-add still keeps new blocks out from under it.
      data-canvas-avoid
      aria-live="polite"
      className={`pointer-events-none max-w-[min(440px,100%)] flex items-center gap-2 rounded-full border backdrop-blur-md ${
        greeting
          ? 'px-4 py-2 bg-[#1d1745]/90 border-teal-300/30 shadow-[0_6px_24px_rgba(0,0,0,0.35)]'
          : 'px-3 py-1 bg-[#1d1745]/55 border-white/10'
      }`}
    >
      <motion.span layout="position" className={`truncate font-heading font-bold ${greeting ? 'text-[13px] text-white' : 'text-[11.5px] text-white/55'}`}>
        {name}
      </motion.span>
      <AnimatePresence>
        {greeting && (
          <motion.span
            key="greeting"
            initial={{ opacity: 0, x: -4 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0 }}
            className="flex-shrink-0 text-[13px] font-body text-teal-200"
          >
            · {greeting}
          </motion.span>
        )}
      </AnimatePresence>
    </motion.div>
  )
}
