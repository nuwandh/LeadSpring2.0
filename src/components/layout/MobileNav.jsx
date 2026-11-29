// Slides/fades in over 0.35s (opacity + transform only). When closed it is invisible and inert,
// so it cannot be tabbed into. Escape handling lives in Header (it returns focus to the menu button).
export default function MobileNav({ open, links, onClose }) {
  return (
    <nav
      id="mobile-nav"
      aria-label="Mobile"
      inert={!open}
      className={`lg:hidden absolute top-full left-0 right-0 border-t border-violet/15 bg-[#0A0814]/95 backdrop-blur-xl transition-[opacity,transform,visibility] duration-[350ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
        open ? 'opacity-100 translate-y-0 visible' : 'opacity-0 -translate-y-3 invisible pointer-events-none'
      }`}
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
