import Button from '../ui/Button.jsx'

const rowCls = 'block py-4 font-headline text-2xl text-heading border-b border-violet/15 hover:text-gold transition-colors'

// Phone menu: everything in one panel (links, the two Events pages, and the register button).
// Slides/fades in over 0.35s (opacity + transform only). When closed it is invisible and inert,
// so it cannot be tabbed into. Escape handling lives in Header (it returns focus to the menu button).
export default function MobileNav({ open, links, cta, onClose }) {
  return (
    <nav
      id="mobile-nav"
      aria-label="Mobile"
      inert={!open}
      className={`lg:hidden absolute top-full left-0 right-0 max-h-[calc(100dvh-4rem)] overflow-y-auto border-t border-violet/15 bg-[#0A0814]/95 backdrop-blur-xl transition-[opacity,transform,visibility] duration-[350ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
        open ? 'opacity-100 translate-y-0 visible' : 'opacity-0 -translate-y-3 invisible pointer-events-none'
      }`}
    >
      <ul className="px-5 sm:px-8 py-4 flex flex-col">
        {links.map((l) =>
          l.children ? (
            <li key={l.label} className="border-b border-violet/15">
              <span className="block pt-4 pb-1 font-body text-xs font-medium uppercase tracking-[0.16em] text-gold">{l.label}</span>
              <ul className="pb-2">
                {l.children.map((c) => (
                  <li key={c.label}>
                    {c.disabled ? (
                      <span aria-disabled="true" className="block py-3 pl-4 font-headline text-2xl text-body/55 cursor-not-allowed select-none">{c.label}</span>
                    ) : (
                      <a href={c.href} onClick={onClose} className={`block hover:text-gold transition-colors ${c.sub ? 'ml-4 border-l border-violet/30 py-3 pl-4 font-body text-base text-body' : 'py-3 pl-4 font-headline text-2xl text-heading'}`}>
                        {c.label}
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </li>
          ) : (
            <li key={l.href}>
              <a href={l.href} onClick={onClose} className={rowCls}>{l.label}</a>
            </li>
          ),
        )}
        <li className="pt-5 pb-2">
          <Button href={cta.href} variant="small" disabled={cta.disabled} onClick={onClose} className="w-full">{cta.label}</Button>
        </li>
      </ul>
    </nav>
  )
}
