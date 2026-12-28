import Link from 'next/link'
import AbitaWordmark from '@/components/ui/AbitaWordmark'

const LINKS = [
  { href: '/', label: 'Home' },
  { href: '/about', label: 'About' },
  { href: '/curriculum', label: 'Curriculum' },
  { href: '/ai-literacy', label: 'What is AI literacy?' },
  { href: '/contact', label: 'Contact' },
  { href: '/privacy', label: 'Privacy' },
]

/** The website's footer: links and who makes ABITA. */
export default function SiteFooter() {
  return (
    <footer className="border-t border-white/[0.08]">
      <div className="mx-auto flex max-w-[1120px] flex-col gap-8 px-6 py-12 md:flex-row md:items-start md:justify-between">
        <div className="max-w-[22rem]">
          <Link href="/" aria-label="ABITA home" className="inline-flex items-center gap-2.5 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-teal-300/70">
            <span aria-hidden className="text-[24px] leading-none">🤖</span>
            <AbitaWordmark className="text-[22px] tracking-tight" />
          </Link>
          <p className="mt-3 text-[14.5px] leading-[1.6] text-white/55">An AI playground for kids aged 9–16, with a structured learning path built in.</p>
        </div>
        <nav aria-label="Footer" className="-my-2 flex flex-wrap gap-x-5 sm:gap-x-7">
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="rounded py-2.5 text-[14.5px] font-semibold text-white/70 transition-colors hover:text-white outline-none focus-visible:ring-2 focus-visible:ring-teal-300/70"
            >
              {l.label}
            </Link>
          ))}
        </nav>
      </div>
      <div className="mx-auto max-w-[1120px] border-t border-white/[0.06] px-6 py-6 text-[13.5px] text-white/45">
        <span>ABITA is made by AImySchool. © {new Date().getFullYear()}</span>
      </div>
    </footer>
  )
}
