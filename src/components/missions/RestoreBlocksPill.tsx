'use client'

import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useMissionStore } from '@/store/useMissionStore'
import { useTourStore } from '@/store/useTourStore'
import { useUIStore } from '@/store/useUIStore'
import { useCanvasBackupStore, restoreCanvasBackup, discardCanvasBackup } from '@/lib/canvas/canvasBackup'

/**
 * Missions start on a clean canvas and put the kid's blocks aside. Once no mission is running,
 * this button brings them back. It is hidden during a mission, so old blocks can never count towards it.
 * The × throws them away instead (asked once first: it can't be undone).
 */
export default function RestoreBlocksPill() {
  const hasBackup = useCanvasBackupStore((s) => s.hasBackup)
  const activeId = useMissionStore((s) => s.activeId)
  const tourActive = useTourStore((s) => s.status === 'active')
  const [mounted, setMounted] = useState(false)
  const [confirming, setConfirming] = useState(false)

  useEffect(() => {
    setMounted(true)
    useCanvasBackupStore.getState().refresh()
  }, [])

  const visible = mounted && hasBackup && !activeId && !tourActive

  // Never come back half-way through "Delete?" after the pill was hidden (e.g. a mission started).
  useEffect(() => {
    if (!visible) setConfirming(false)
  }, [visible])

  return (
    // Centred by the wrapper: framer-motion owns the pill's transform.
    <div className="fixed z-[10004] bottom-4 inset-x-0 flex justify-center pointer-events-none">
      <AnimatePresence>
        {visible && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            data-canvas-avoid
            className="pointer-events-auto flex items-center gap-1 min-h-[44px] pl-1.5 pr-1.5 py-1 rounded-full glass-card border border-teal-300/40 shadow-2xl"
          >
            {confirming ? (
              <>
                <span className="pl-2.5 pr-1 text-sm font-heading font-bold text-white">🗑️ Delete your old blocks for good?</span>
                <button
                  onClick={() => {
                    discardCanvasBackup()
                    setConfirming(false)
                    useUIStore.getState().addToast('🗑️ Old blocks deleted.', 'info')
                  }}
                  className="min-h-[36px] px-3 rounded-full text-sm font-heading font-bold text-white bg-rose-500/80 hover:bg-rose-500"
                >
                  Delete
                </button>
                <button
                  onClick={() => setConfirming(false)}
                  className="min-h-[36px] px-3 rounded-full text-sm font-heading font-bold text-white/80 bg-white/10 hover:bg-white/20"
                >
                  Keep
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={() => {
                    if (restoreCanvasBackup()) useUIStore.getState().addToast('↩️ Your blocks are back on the canvas!', 'success')
                  }}
                  className="min-h-[36px] px-3 rounded-full text-sm font-heading font-bold text-teal-100 hover:bg-teal-500/20"
                  title="Bring back the blocks you had before the mission"
                >
                  ↩️ Bring back my blocks
                </button>
                <button
                  onClick={() => setConfirming(true)}
                  aria-label="Don't bring them back"
                  title="Don't bring them back"
                  className="w-9 h-9 flex-shrink-0 flex items-center justify-center rounded-full text-white/55 hover:text-white hover:bg-white/10"
                >
                  ✕
                </button>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
