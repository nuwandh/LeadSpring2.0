import { useCallback, useEffect, useRef, useState } from 'react'
import { nav, navCta } from '../../content/event.js'
import Button from '../ui/Button.jsx'
import MobileNav from './MobileNav.jsx'

const linkCls = 'font-body text-[16px] tracking-[0.04em] text-body hover:text-heading transition-colors'
const here = () => window.location.pathname.replace(/\/+$/, '') || '/'

// "Events" dropdown. Opens by click or tap on the button, or Enter / Space / Arrow Down from the keyboard.
// Escape closes it and returns focus to the button. Arrow Up/Down, Home and End move between the links.
// Tabbing out, or clicking elsewhere, closes it.
function EventsMenu({ item }) {
  const [open, setOpen] = useState(false)
  const root = useRef(null)
  const btn = useRef(null)
  const current = item.children.some((c) => c.href && (c.href === here() || (c.href !== '/' && here().startsWith(c.href))))

  const items = () => [...root.current.querySelectorAll('[data-menu-item]')]
  const focusItem = (i) => {
    const list = items()
    if (list.length) list[(i + list.length) % list.length].focus()
  }

  useEffect(() => {
    if (!open) return undefined
    const onDown = (e) => {
      if (root.current && !root.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('pointerdown', onDown)
    return () => document.removeEventListener('pointerdown', onDown)
  }, [open])

  function onKeyDown(e) {
    if (e.key === 'Escape' && open) {
      e.preventDefault()
      setOpen(false)
      btn.current?.focus()
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      const list = items()
      const at = list.indexOf(document.activeElement)
      if (!open) {
        setOpen(true)
        requestAnimationFrame(() => focusItem(e.key === 'ArrowDown' ? 0 : -1))
      } else if (at === -1) focusItem(e.key === 'ArrowDown' ? 0 : -1)
      else focusItem(at + (e.key === 'ArrowDown' ? 1 : -1))
    } else if (open && (e.key === 'Home' || e.key === 'End') && document.activeElement !== btn.current) {
      e.preventDefault()
      focusItem(e.key === 'Home' ? 0 : -1)
    }
  }

  return (
    <div
      ref={root}
      className="relative"
      onKeyDown={onKeyDown}
      onBlur={(e) => {
        if (open && !root.current.contains(e.relatedTarget)) setOpen(false)
      }}
    >
      <button
        ref={btn}
        type="button"
        aria-expanded={open}
        aria-controls="events-menu"
        onClick={() => setOpen((o) => !o)}
        className={`${linkCls} inline-flex items-center gap-1.5 ${current ? 'text-heading' : ''}`}
      >
        {item.label}
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={`transition-transform duration-300 ${open ? 'rotate-180' : ''}`}>
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>
      <ul
        id="events-menu"
        inert={!open}
        className={`absolute left-1/2 -translate-x-1/2 top-full mt-4 min-w-[280px] rounded-2xl frosted-glass p-2 transition-[opacity,transform,visibility] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          open ? 'opacity-100 translate-y-0 visible' : 'opacity-0 -translate-y-2 invisible pointer-events-none'
        }`}
      >
        {item.children.map((c) => (
          <li key={c.label}>
            {c.disabled ? (
              <span aria-disabled="true" className="block rounded-xl px-4 py-3 font-body text-[15px] tracking-[0.03em] text-body/55 cursor-not-allowed select-none">
                {c.label}
              </span>
            ) : (
            <a
              data-menu-item
              href={c.href}
              aria-current={c.href === here() ? 'page' : undefined}
              onClick={() => setOpen(false)}
              className={`block rounded-xl font-body tracking-[0.03em] hover:bg-violet/15 hover:text-gold focus-visible:bg-violet/15 focus-visible:text-gold transition-colors ${c.sub ? 'ml-4 border-l border-violet/30 rounded-l-none px-4 py-2 text-[13px] text-body' : 'px-4 py-3 text-[15px] text-heading'}`}
            >
              {c.label}
            </a>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}

// One header for every page.
export default function Header() {
  const [open, setOpen] = useState(false)
  const close = useCallback(() => setOpen(false), [])
  const btnRef = useRef(null)
  useEffect(() => {
    if (!open) return undefined
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setOpen(false)
        btnRef.current?.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])
  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-page/75 backdrop-blur-xl border-b border-violet/15">
      <div className="max-w-[1440px] mx-auto h-16 lg:h-20 px-5 sm:px-8 md:px-16 flex items-center justify-between gap-3">
        <a href="/" aria-label="Lead Spring 2.0, home" className="flex items-center gap-4 min-w-0">
          <img src="/images/leadspring-logo.svg" alt="" width="256" height="192" className="h-10 lg:h-12 w-auto" />
        </a>
        <nav aria-label="Main" className="hidden lg:flex items-center gap-9">
          {nav.map((l) =>
            l.children ? (
              <EventsMenu key={l.label} item={l} />
            ) : (
              <a key={l.href} href={l.href} className={linkCls}>{l.label}</a>
            ),
          )}
        </nav>
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <div className="hidden lg:block">
            <Button href={navCta.href} variant="small" disabled={navCta.disabled} aria-current={here() === navCta.href ? 'page' : undefined}>
              {navCta.label}
            </Button>
          </div>
          <button
            ref={btnRef}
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
      <MobileNav open={open} links={nav} cta={navCta} onClose={close} />
    </header>
  )
}
