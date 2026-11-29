import { useCallback, useState } from 'react'
import { event, nav } from '../../content/event.js'
import Button from '../ui/Button.jsx'
import MobileNav from './MobileNav.jsx'

export default function Header() {
  const [open, setOpen] = useState(false)
  const close = useCallback(() => setOpen(false), [])
  const links = event.contactEmail ? [...nav, { label: 'Contact', href: '#contact' }] : nav
  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-page/75 backdrop-blur-xl border-b border-violet/15">
      <div className="max-w-[1440px] mx-auto h-20 lg:h-24 px-5 sm:px-8 md:px-16 flex items-center justify-between gap-3">
        <a href="#top" className="flex items-center gap-4 group min-w-0">
          <span className="font-brand text-base sm:text-lg md:text-xl tracking-[0.12em] text-heading group-hover:text-gold transition-colors whitespace-nowrap">
            {event.wordmark}
          </span>
          <span className="h-4 w-px bg-violet/30 hidden sm:block" />
          <span className="font-body text-[11px] font-medium uppercase tracking-[0.16em] text-gold hidden sm:block">{event.organiser}</span>
        </a>
        <nav aria-label="Main" className="hidden lg:flex items-center gap-10">
          {links.map((l) => (
            <a key={l.href} href={l.href} className="font-body text-[13px] tracking-[0.06em] text-body hover:text-heading transition-colors">
              {l.label}
            </a>
          ))}
        </nav>
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <Button href="#register" variant="small">Register</Button>
          <button
            type="button"
            className="lg:hidden w-11 h-11 rounded-full border border-violet/30 text-heading flex items-center justify-center"
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? 'Close menu' : 'Open menu'}
            onClick={() => setOpen((o) => !o)}
          >
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
              {open ? <path d="M4 4l12 12M16 4L4 16" /> : <path d="M3 6h14M3 10h14M3 14h14" />}
            </svg>
          </button>
        </div>
      </div>
      <MobileNav open={open} links={links} onClose={close} />
    </header>
  )
}
