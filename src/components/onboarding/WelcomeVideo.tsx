'use client'

import { useEffect, useState } from 'react'
import { welcomeEmbedUrl } from '@/lib/onboarding/config'

/**
 * The welcome video in a 16:9 frame. If there's no link yet, or YouTube is blocked
 * (common on school Chromebooks), it shows a friendly note instead — never a dead end.
 */
export default function WelcomeVideo({ autoPlay = false, maxWidth, url, title = 'Welcome to ABITA', rounded = 'rounded-2xl' }: {
  autoPlay?: boolean
  maxWidth?: string
  /** Any YouTube link; defaults to the welcome video. */
  url?: string
  title?: string
  rounded?: string
}) {
  const src = welcomeEmbedUrl(url)
  const [blocked, setBlocked] = useState(false)

  // A blocked YouTube usually never fires onLoad; treat a long silence as blocked.
  const [loaded, setLoaded] = useState(false)
  useEffect(() => {
    if (!src) return
    const t = window.setTimeout(() => { if (!loaded) setBlocked(true) }, 12000)
    return () => window.clearTimeout(t)
  }, [src, loaded])

  return (
    // maxWidth lets the parent shrink the video on short screens so the buttons below stay visible.
    <div className={`relative w-full mx-auto aspect-video ${rounded} overflow-hidden bg-black/40 border border-white/10`} style={maxWidth ? { maxWidth } : undefined}>
      {src && !blocked ? (
        <iframe
          src={autoPlay ? `${src}&autoplay=1` : src}
          title={title}
          className="absolute inset-0 w-full h-full"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          onLoad={() => setLoaded(true)}
          onError={() => setBlocked(true)}
        />
      ) : (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-4 text-center">
          <span className="text-4xl">🎬</span>
          <p className="font-heading font-bold text-white/85">
            {src ? "The video can't play here — no problem!" : 'Welcome video coming soon!'}
          </p>
          <p className="text-xs text-white/55 font-body max-w-xs">
            {url ? 'You can keep going and read the card below.' : 'You can keep going. The Getting Started tour shows you everything step by step.'}
          </p>
        </div>
      )}
    </div>
  )
}
