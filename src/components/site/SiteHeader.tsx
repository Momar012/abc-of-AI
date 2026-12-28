'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import AbitaWordmark from '@/components/ui/AbitaWordmark'

const NAV = [
  { href: '/', label: 'Home' },
  { href: '/about', label: 'About' },
  { href: '/curriculum', label: 'Curriculum' },
  { href: '/contact', label: 'Contact' },
]

const FOCUS = 'outline-none focus-visible:ring-2 focus-visible:ring-teal-300/70'

/**
 * The website's slim top bar: it floats over the page (clear over the hero, frosted once content scrolls under it).
 * Wide screens show the tabs in a row; phones get a ☰ menu. "Try ABITA free" is always visible.
 */
export default function SiteHeader() {
  const pathname = usePathname()
  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // While the phone menu is open: the page behind doesn't scroll, Escape closes it, and focus moves into the menu
  // (and back to the ☰ button when it closes).
  useEffect(() => {
    if (!menuOpen) return
    const root = document.documentElement
    const before = root.style.overflow
    root.style.overflow = 'hidden'
    panelRef.current?.focus({ preventScroll: true }) // the panel, not a link: no focus ring after a tap
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setMenuOpen(false)
    window.addEventListener('keydown', onKey)
    const button = buttonRef.current
    return () => {
      root.style.overflow = before
      window.removeEventListener('keydown', onKey)
      button?.focus({ preventScroll: true })
    }
  }, [menuOpen])
  useEffect(() => setMenuOpen(false), [pathname])

  const isCurrent = (href: string) => (href === '/' ? pathname === '/' : !!pathname?.startsWith(href))

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 border-b transition-[background-color,border-color] duration-300 ${
        menuOpen
          ? 'border-white/[0.08] bg-[#1b1846]'
          : scrolled
            ? 'border-white/[0.08] bg-[#1b1846]/85 md:backdrop-blur-xl'
            : 'border-transparent bg-transparent'
      }`}
    >
      <div className="mx-auto flex h-16 max-w-[1120px] items-center justify-between gap-2 px-4 min-[400px]:px-6">
        <Link href="/" aria-label="ABITA home" className={`flex items-center gap-2.5 rounded-lg ${FOCUS}`}>
          <span aria-hidden className="text-[24px] leading-none min-[400px]:text-[28px]">🤖</span>
          <AbitaWordmark className="text-[22px] tracking-tight min-[400px]:text-[26px]" />
        </Link>

        <nav aria-label="Main" className="flex items-center gap-1.5 sm:gap-2">
          {/* tabs: wide screens */}
          <ul className="hidden items-center gap-1 md:flex">
            {NAV.map((n) => {
              const here = isCurrent(n.href)
              return (
                <li key={n.href}>
                  <Link
                    href={n.href}
                    aria-current={here ? 'page' : undefined}
                    className={`relative block rounded-full px-3 py-2 text-[14px] font-semibold transition-colors ${FOCUS} ${
                      here ? 'text-white' : 'text-white/65 hover:text-white'
                    }`}
                  >
                    {n.label}
                    {here && (
                      <span aria-hidden className="absolute inset-x-0 -bottom-0.5 mx-auto h-[2px] w-4 rounded-full bg-gradient-to-r from-violet-300 to-teal-300" />
                    )}
                  </Link>
                </li>
              )
            })}
          </ul>

          <Link
            href="/dataset-builder"
            prefetch={false}
            className={`inline-flex h-10 items-center whitespace-nowrap rounded-full bg-gradient-to-r from-violet-500 to-teal-400 px-3.5 text-[14px] font-semibold text-white shadow-[0_6px_18px_-6px_rgba(124,58,237,0.7)] transition-[filter] hover:brightness-110 min-[400px]:px-4 ${FOCUS}`}
          >
            Try ABITA free
          </Link>

          {/* ☰ phones: top-right corner, a full 44 px touch target */}
          <button
            ref={buttonRef}
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            aria-expanded={menuOpen}
            aria-controls="site-menu"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            className={`-mr-1.5 flex h-11 w-11 items-center justify-center rounded-full text-white/85 transition-colors active:bg-white/[0.12] md:hidden ${FOCUS}`}
          >
            <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              {menuOpen ? <path d="M5.5 5.5l11 11M16.5 5.5l-11 11" /> : <path d="M3.5 7h15M3.5 11h15M3.5 15h15" />}
            </svg>
          </button>
        </nav>
      </div>

      {/* The phone menu: a full-width sheet under the bar, with big rows; tapping the dimmed page closes it. */}
      {menuOpen && (
        <div className="fixed inset-x-0 bottom-0 top-16 md:hidden">
          <button type="button" aria-label="Close menu" tabIndex={-1} onClick={() => setMenuOpen(false)} className="absolute inset-0 bg-[#0b0a24]/60" />
          <div ref={panelRef} tabIndex={-1} id="site-menu" className="relative outline-none animate-[menu-in_180ms_cubic-bezier(0.22,1,0.36,1)] border-b border-white/[0.08] bg-[#1b1846] px-4 pb-3 pt-1 shadow-[0_24px_40px_-20px_rgba(0,0,0,0.8)] min-[400px]:px-6">
            <ul>
              {NAV.map((n) => {
                const here = isCurrent(n.href)
                return (
                  <li key={n.href} className="border-b border-white/[0.07] last:border-b-0">
                    <Link
                      href={n.href}
                      aria-current={here ? 'page' : undefined}
                      onClick={() => setMenuOpen(false)}
                      className={`flex h-14 items-center justify-between rounded-lg px-1 text-[18px] font-semibold transition-colors ${FOCUS} ${
                        here ? 'text-white' : 'text-white/75 active:text-white'
                      }`}
                    >
                      {n.label}
                      {here ? (
                        <span className="text-[13px] font-semibold text-teal-200/90">You&apos;re here</span>
                      ) : (
                        <span aria-hidden className="text-white/30">›</span>
                      )}
                    </Link>
                  </li>
                )
              })}
            </ul>
          </div>
        </div>
      )}
    </header>
  )
}
