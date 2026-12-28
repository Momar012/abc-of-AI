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
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // The phone menu closes on outside click, Escape, or moving to another page.
  useEffect(() => {
    if (!menuOpen) return
    const onDown = (e: PointerEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setMenuOpen(false)
    }
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setMenuOpen(false)
    document.addEventListener('pointerdown', onDown)
    window.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      window.removeEventListener('keydown', onKey)
    }
  }, [menuOpen])
  useEffect(() => setMenuOpen(false), [pathname])

  const isCurrent = (href: string) => (href === '/' ? pathname === '/' : !!pathname?.startsWith(href))

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-[background-color,border-color,backdrop-filter] duration-300 border-b ${
        scrolled || menuOpen ? 'bg-[#1b1846]/80 backdrop-blur-xl border-white/[0.08]' : 'bg-transparent border-transparent'
      }`}
    >
      <div className="mx-auto flex h-16 max-w-[1120px] items-center justify-between gap-2 px-4 min-[400px]:px-6">
        <Link href="/" aria-label="ABITA home" className={`flex items-center gap-2.5 rounded-lg ${FOCUS}`}>
          <span aria-hidden className="text-[24px] leading-none min-[400px]:text-[28px]">🤖</span>
          <AbitaWordmark className="text-[22px] tracking-tight min-[400px]:text-[26px]" />
        </Link>

        <nav aria-label="Main" className="flex items-center gap-1 min-[400px]:gap-1.5 sm:gap-2">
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

          {/* ☰ menu: phones */}
          <div ref={menuRef} className="relative md:hidden">
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              aria-expanded={menuOpen}
              aria-controls="site-menu"
              aria-label="Menu"
              className={`flex h-10 w-10 items-center justify-center rounded-full text-white/80 transition-colors hover:bg-white/[0.08] hover:text-white ${FOCUS}`}
            >
              <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                {menuOpen ? <path d="M5 5l10 10M15 5L5 15" /> : <path d="M3 6h14M3 10h14M3 14h14" />}
              </svg>
            </button>
            {menuOpen && (
              <ul
                id="site-menu"
                className="absolute right-0 top-full mt-2 w-48 rounded-2xl bg-[#1d1a4d]/95 p-1.5 shadow-[0_20px_50px_-12px_rgba(0,0,0,0.7)] ring-1 ring-white/10 backdrop-blur-xl"
              >
                {NAV.map((n) => {
                  const here = isCurrent(n.href)
                  return (
                    <li key={n.href}>
                      <Link
                        href={n.href}
                        aria-current={here ? 'page' : undefined}
                        onClick={() => setMenuOpen(false)}
                        className={`flex items-center justify-between rounded-xl px-3.5 py-2.5 text-[15px] font-semibold transition-colors ${FOCUS} ${
                          here ? 'bg-white/[0.08] text-white' : 'text-white/75 hover:bg-white/[0.06] hover:text-white'
                        }`}
                      >
                        {n.label}
                        {here && <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-teal-300" />}
                      </Link>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>

          <Link
            href="/dataset-builder"
            prefetch={false}
            className={`whitespace-nowrap rounded-full bg-gradient-to-r from-violet-500 to-teal-400 px-3 py-2 text-[13px] min-[400px]:px-4 min-[400px]:text-[14px] font-semibold text-white shadow-[0_6px_18px_-6px_rgba(124,58,237,0.7)] transition-[filter] hover:brightness-110 ${FOCUS}`}
          >
            Try ABITA free
          </Link>
        </nav>
      </div>
    </header>
  )
}
