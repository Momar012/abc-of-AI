import Link from 'next/link'
import AbitaWordmark from '@/components/ui/AbitaWordmark'

const FOCUS = 'outline-none focus-visible:ring-2 focus-visible:ring-white/80 focus-visible:ring-offset-2 focus-visible:ring-offset-[#25226a]'

/** The bright primary button: "Try ABITA free", straight into the app (no sign-up). */
export function TryAbitaButton({ label = 'Try ABITA free' }: { label?: string }) {
  return (
    <Link
      href="/dataset-builder"
      // Don't download the whole app just because the button is on screen (it costs phone data); Next still
      // prefetches it on hover, so the click stays quick.
      prefetch={false}
      className={`group inline-flex h-[52px] items-center justify-center gap-2 rounded-full bg-gradient-to-r from-violet-500 to-teal-400 px-7 text-[17px] font-semibold text-white shadow-[0_10px_30px_-8px_rgba(124,58,237,0.65)] transition-[transform,box-shadow,filter] duration-200 hover:shadow-[0_14px_40px_-6px_rgba(45,212,191,0.55)] hover:brightness-110 active:scale-[0.98] ${FOCUS}`}
    >
      {label}
      <span aria-hidden className="transition-transform duration-200 group-hover:translate-x-0.5">→</span>
    </Link>
  )
}

/** The quiet secondary button: the optional early access updates sign-up. */
export function EarlyAccessUpdatesButton({ label = 'Get early access updates' }: { label?: string }) {
  return (
    <Link
      href="/early-access"
      className={`inline-flex h-[52px] items-center justify-center gap-2 rounded-full bg-white/[0.07] px-7 text-[17px] font-semibold text-white ring-1 ring-white/15 transition-colors duration-200 hover:bg-white/[0.13] ${FOCUS}`}
    >
      {label}
    </Link>
  )
}

/** "Explore 🤖 ABITA": deep fill inside a violet→teal border, so the colourful wordmark reads clearly. */
export function ExploreAbitaButton() {
  return (
    <Link
      href="/dataset-builder"
      aria-label="Explore ABITA"
      className={`group inline-flex rounded-full bg-gradient-to-r from-violet-500/80 to-teal-400/80 p-[1.5px] transition-transform duration-200 active:scale-[0.98] ${FOCUS}`}
    >
      <span className="inline-flex h-[49px] w-full items-center justify-center gap-2 rounded-full bg-[#17143f] px-7 text-[17px] font-semibold text-white transition-colors duration-200 group-hover:bg-[#1d1a4d]">
        Explore
        <span aria-hidden className="text-[20px] leading-none">🤖</span>
        <AbitaWordmark className="text-[18px] tracking-tight" />
        <span aria-hidden className="ml-0.5 text-white/80 transition-transform duration-200 group-hover:translate-x-0.5">→</span>
      </span>
    </Link>
  )
}

/** Quiet pill link, for secondary actions. */
export function QuietLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a
      href={href}
      className="inline-flex h-[52px] items-center justify-center gap-2 rounded-full bg-white/[0.07] px-7 text-[17px] font-semibold text-white ring-1 ring-white/15 outline-none transition-colors duration-200 hover:bg-white/[0.13] focus-visible:ring-2 focus-visible:ring-white/80"
    >
      {children}
    </a>
  )
}
