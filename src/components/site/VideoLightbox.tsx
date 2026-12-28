'use client'

import { useEffect, useRef } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'

/**
 * A video over a dimmed page. Closes with Esc, the × or a click outside the video; focus goes back to the button
 * that opened it (the caller keeps that button and passes `returnFocusTo`).
 */
export default function VideoLightbox({
  open,
  onClose,
  src,
  title,
  returnFocusTo,
}: {
  open: boolean
  onClose: () => void
  src: string | null
  title: string
  returnFocusTo?: React.RefObject<HTMLElement>
}) {
  const reduce = useReducedMotion()
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeRef.current?.focus()
    const back = returnFocusTo?.current
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prevOverflow
      back?.focus()
    }
  }, [open, onClose, returnFocusTo])

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={title}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#0b0a1f]/85 backdrop-blur-md p-4 sm:p-10"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          onClick={onClose}
        >
          <motion.div
            className="relative w-full"
            // As wide as fits: never taller than the window (room is left above for the ×).
            style={{ maxWidth: 'min(1040px, calc((100svh - 128px) * 16 / 9))' }}
            initial={reduce ? false : { scale: 0.96, y: 12 }}
            animate={{ scale: 1, y: 0 }}
            exit={reduce ? undefined : { scale: 0.97, opacity: 0 }}
            transition={{ duration: 0.35, ease: [0.32, 0.72, 0, 1] }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              ref={closeRef}
              onClick={onClose}
              aria-label="Close video"
              className="absolute -top-12 right-0 flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white/80 text-xl transition-colors hover:bg-white/20 hover:text-white outline-none focus-visible:ring-2 focus-visible:ring-teal-300/70"
            >
              ×
            </button>
            <div className="aspect-video w-full overflow-hidden rounded-2xl bg-black shadow-[0_40px_120px_-20px_rgba(0,0,0,0.8)] ring-1 ring-white/10">
              {src ? (
                <iframe
                  src={`${src}&autoplay=1`}
                  title={title}
                  className="h-full w-full"
                  allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                  allowFullScreen
                />
              ) : (
                <div className="flex h-full items-center justify-center text-white/60">Video coming soon</div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
