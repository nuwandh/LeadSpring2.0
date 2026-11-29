import { useEffect } from 'react'

export default function MobileNav({ open, links, onClose }) {
  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose])

  return (
    <nav
      id="mobile-nav"
      aria-label="Mobile"
      hidden={!open}
      className="lg:hidden border-t border-violet/15 bg-[#0A0814]/95 backdrop-blur-xl"
    >
      <ul className="px-5 sm:px-8 py-4 flex flex-col">
        {links.map((l) => (
          <li key={l.href}>
            <a
              href={l.href}
              onClick={onClose}
              className="block py-4 font-headline text-2xl text-heading border-b border-violet/15 hover:text-gold transition-colors"
            >
              {l.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  )
}
