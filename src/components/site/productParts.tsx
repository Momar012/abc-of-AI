'use client'

import { useEffect, useRef, useState } from 'react'

/*
 * Building blocks for the website's product pictures: an app window, a fixed-size stage that scales to fit
 * (pass minScale={0} to always show the whole picture: on phones nothing is cut off), and canvas blocks
 * styled like the real ones in the app. Drawn in HTML, so they stay sharp and never go out of date.
 */

/** A rounded app window with a quiet title bar. */
export function ProductWindow({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="-mx-3 overflow-hidden rounded-[20px] bg-[#16143d]/85 sm:mx-0 sm:rounded-[28px] ring-1 ring-white/[0.1] shadow-[0_60px_140px_-40px_rgba(10,8,40,0.95),0_0_0_1px_rgba(255,255,255,0.02)]">
      <div className="flex h-9 items-center gap-1.5 border-b border-white/[0.07] px-4 sm:h-11 sm:gap-2 sm:px-5">
        <span className="h-2.5 w-2.5 flex-shrink-0 rounded-full bg-white/15 sm:h-3 sm:w-3" />
        <span className="h-2.5 w-2.5 flex-shrink-0 rounded-full bg-white/15 sm:h-3 sm:w-3" />
        <span className="h-2.5 w-2.5 flex-shrink-0 rounded-full bg-white/15 sm:h-3 sm:w-3" />
        <span className="ml-2 truncate text-[12px] font-semibold text-white/45 sm:ml-3 sm:text-[13px]">{title}</span>
      </div>
      {children}
    </div>
  )
}

/**
 * A `width`×`height` stage scaled to the box's width, but never below `minScale`: below that it stays at
 * `minScale`, centred, and is cropped evenly at both sides.
 */
export function ScaledStage({
  width,
  height,
  minScale = 0.5,
  dotted = true,
  children,
}: {
  width: number
  height: number
  minScale?: number
  dotted?: boolean
  children: React.ReactNode
}) {
  const boxRef = useRef<HTMLDivElement>(null)
  const [fit, setFit] = useState({ scale: 1, left: 0 })
  useEffect(() => {
    const el = boxRef.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => {
      const w = e.contentRect.width
      const scale = Math.max(minScale, Math.min(1, w / width))
      setFit({ scale, left: (w - width * scale) / 2 })
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [width, minScale])

  return (
    <div ref={boxRef} className="relative w-full overflow-hidden" style={{ height: height * fit.scale }}>
      <div
        className="absolute top-0 origin-top-left"
        style={{
          left: fit.left,
          width,
          height,
          transform: `scale(${fit.scale})`,
          ...(dotted
            ? { backgroundImage: 'radial-gradient(rgba(255,255,255,0.09) 1px, transparent 1px)', backgroundSize: '22px 22px' }
            : {}),
        }}
      >
        {children}
      </div>
    </div>
  )
}

/** A canvas block, styled like the app's. */
export function CanvasNode({
  x,
  y,
  w,
  title,
  icon,
  children,
  glow,
  active,
}: {
  x: number
  y: number
  w: number
  title: string
  icon: string
  children: React.ReactNode
  glow?: boolean
  /** The block that is "working" right now: a soft teal ring. */
  active?: boolean
}) {
  return (
    <div
      className={`absolute rounded-2xl bg-[#262262]/80 ring-1 backdrop-blur transition-[box-shadow] duration-500 ${
        glow
          ? 'ring-amber-200/40 shadow-[0_0_60px_-8px_rgba(252,211,77,0.55)]'
          : active
            ? 'ring-teal-300/45 shadow-[0_0_56px_-10px_rgba(45,212,191,0.55)]'
            : 'ring-white/[0.12] shadow-[0_18px_40px_-18px_rgba(0,0,0,0.7)]'
      }`}
      style={{ left: x, top: y, width: w }}
    >
      <div className="flex items-center gap-2 border-b border-white/[0.07] px-4 pb-2.5 pt-3.5">
        <span className="text-[17px] leading-none">{icon}</span>
        <span className="whitespace-nowrap font-heading text-[15px] font-extrabold text-white/90">{title}</span>
      </div>
      <div className="p-4">{children}</div>
    </div>
  )
}

/** A wire between blocks, with a soft light travelling along it (none with reduced motion). */
export function Wire({ d, delay = 0, reduce, lit = true }: { d: string; delay?: number; reduce: boolean; lit?: boolean }) {
  return (
    <>
      <path d={d} fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth={2} />
      {!reduce && lit && (
        <circle r={4.5} fill="#5eead4" style={{ filter: 'drop-shadow(0 0 6px #2dd4bf)' }}>
          <animateMotion dur="1.6s" begin={`${delay}s`} repeatCount="indefinite" path={d} keyPoints="0;1" keyTimes="0;1" calcMode="linear" />
        </circle>
      )}
    </>
  )
}
