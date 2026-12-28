'use client'

/*
 * Shared pieces for the website's product demos: a cursor that moves between keyframes (acting as the child's hand),
 * and the block or picture that follows it while dragging.
 */

export type XY = [number, number]
export type Kf = { t: number; at: XY }

export const ease = (p: number) => (p < 0.5 ? 2 * p * p : 1 - (-2 * p + 2) ** 2 / 2)

/** Where the cursor is at time `s`, eased between the keyframes either side (sorted by t). */
export function cursorAt(kfs: Kf[], s: number): XY {
  for (let i = 0; i < kfs.length - 1; i++) {
    const a = kfs[i]
    const b = kfs[i + 1]
    if (s >= a.t && s < b.t) {
      const p = ease((s - a.t) / Math.max(1, b.t - a.t))
      return [a.at[0] + (b.at[0] - a.at[0]) * p, a.at[1] + (b.at[1] - a.at[1]) * p]
    }
  }
  return kfs[kfs.length - 1].at
}

export function Cursor({ at, pressed }: { at: XY; pressed: boolean }) {
  return (
    <svg
      className="pointer-events-none absolute z-30 drop-shadow-[0_4px_8px_rgba(0,0,0,0.5)] transition-transform duration-100"
      style={{ left: at[0] - 3, top: at[1] - 2, transform: pressed ? 'scale(0.88)' : 'none' }}
      width="24"
      height="24"
      viewBox="0 0 24 24"
      aria-hidden
    >
      <path d="M4 2 L4 19 L8.5 14.8 L11.6 21.5 L14.4 20.2 L11.4 13.7 L17.5 13.4 Z" fill="white" stroke="#1b1846" strokeWidth="1.4" strokeLinejoin="round" />
    </svg>
  )
}

/** The thing being dragged, held just under the cursor. A label-less ghost is a picture (bigger emoji). */
export function DragGhost({ at, icon, label }: { at: XY; icon: string; label?: string }) {
  return (
    <div
      className="pointer-events-none absolute z-20 flex items-center gap-1.5 whitespace-nowrap rounded-xl bg-[#2f2a7a] px-3 py-2 text-[12px] font-semibold text-white shadow-[0_14px_30px_-8px_rgba(0,0,0,0.7)] ring-1 ring-violet-300/40"
      style={{ left: at[0] + 8, top: at[1] + 12 }}
    >
      <span className={label ? '' : 'text-[20px] leading-none'}>{icon}</span>
      {label}
    </div>
  )
}
