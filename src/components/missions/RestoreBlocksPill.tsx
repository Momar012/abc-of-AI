'use client'

import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useMissionStore } from '@/store/useMissionStore'
import { useTourStore } from '@/store/useTourStore'
import { useUIStore } from '@/store/useUIStore'
import { useCanvasBackupStore, restoreCanvasBackup } from '@/lib/canvas/canvasBackup'

/**
 * Missions start on a clean canvas and put the kid's blocks aside. Once no mission is running,
 * this button brings them back. It is hidden during a mission, so old blocks can never count towards it.
 */
export default function RestoreBlocksPill() {
  const hasBackup = useCanvasBackupStore((s) => s.hasBackup)
  const activeId = useMissionStore((s) => s.activeId)
  const tourActive = useTourStore((s) => s.status === 'active')
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
    useCanvasBackupStore.getState().refresh()
  }, [])

  const visible = mounted && hasBackup && !activeId && !tourActive

  return (
    // Centred by the wrapper: framer-motion owns the button's transform.
    <div className="fixed z-[10004] bottom-4 inset-x-0 flex justify-center pointer-events-none">
      <AnimatePresence>
        {visible && (
          <motion.button
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            data-canvas-avoid
            onClick={() => {
              if (restoreCanvasBackup()) useUIStore.getState().addToast('↩️ Your blocks are back on the canvas!', 'success')
            }}
            className="pointer-events-auto min-h-[44px] px-4 py-2 rounded-full glass-card border border-teal-300/40 shadow-2xl text-sm font-heading font-bold text-teal-100 hover:bg-teal-500/20"
            title="Bring back the blocks you had before the mission"
          >
            ↩️ Bring back my blocks
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  )
}
