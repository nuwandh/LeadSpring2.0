import { event, footer } from '../../content/event.js'

// One footer for every page.
export default function Footer() {
  const links = footer.links
  return (
    <footer className="w-full bg-page text-heading border-t border-gold/20">
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 md:px-16">
        {/* Top row: brand + links */}
        <div data-reveal="fade" className="py-12 lg:py-14 flex flex-col md:flex-row items-center md:items-center justify-between gap-8 text-center md:text-left">
          <div className="flex flex-col md:flex-row items-center gap-4 md:gap-6">
            <img src="/images/leadspring-logo.svg" alt="Lead Spring 2.0" width="256" height="192" loading="lazy" className="h-16 w-auto" />
            <p className="font-headline text-xl text-heading">{event.tagline}</p>
          </div>
          <nav aria-label="Footer" className="flex flex-wrap items-center justify-center gap-x-8 gap-y-3 font-body text-xs uppercase tracking-[0.14em] text-body">
            {links.map((l) => (
              <a key={l.href} href={l.href} className="hover:text-gold transition-colors">{l.label}</a>
            ))}
            {event.contactEmail && (
              <a href={`mailto:${event.contactEmail}`} className="text-gold hover:underline normal-case tracking-wider">{event.contactEmail}</a>
            )}
          </nav>
        </div>

        {/* Organised by */}
        <div data-reveal="fade" className="border-t border-gold/20 py-10 flex flex-col items-center gap-6">
          <span className="font-body text-xs font-medium uppercase tracking-[0.2em] text-gold">Organised by</span>
          <div className="flex flex-wrap items-center justify-center gap-x-10 gap-y-6">
            <img src="/images/SLIITIEEE.svg" alt="IEEE Student Branch of SLIIT" width="249" height="37" loading="lazy" className="w-[210px] sm:w-[260px] h-auto" />
            <img src="/images/SLIITIAS.svg" alt="IEEE Industry Applications Society, SLIIT chapter" width="326" height="73" loading="lazy" className="w-[210px] sm:w-[260px] h-auto" />
          </div>
        </div>

        {/* Bottom row */}
        <div data-reveal="fade" className="border-t border-gold/20 py-6 text-center">
          <p className="font-body text-xs text-body/80">{footer.copy}</p>
        </div>
      </div>
    </footer>
  )
}
