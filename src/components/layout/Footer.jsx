import { event, footer } from '../../content/event.js'

export default function Footer() {
  return (
    <footer id="contact" className="w-full bg-page text-heading border-t border-violet/20 py-14 lg:py-16">
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 md:px-16 flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
        <div className="flex flex-col gap-2">
          <img src="/images/LeadSpring_logo_white.svg" alt="Lead Spring 2.0 logo" width="140" height="122" className="h-20 w-auto -ml-2 opacity-90" />
          <span className="font-brand text-lg tracking-[0.12em]">{event.wordmark}</span>
          <span className="font-body font-light text-xs text-body">{footer.org}</span>
          <div className="flex items-center gap-5 mt-3">
            <img src="/images/SLIITIEEE.svg" alt="IEEE Student Branch of SLIIT" loading="lazy" className="h-10 w-auto" />
            <img src="/images/SLIITIAS.svg" alt="IEEE Industry Applications Society, SLIIT chapter" loading="lazy" className="h-10 w-auto" />
          </div>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap items-center gap-x-8 gap-y-3 font-body text-xs uppercase tracking-[0.14em] text-body">
          {footer.links.map((l) => (
            <a key={l.href} href={l.href} className="hover:text-heading transition-colors">{l.label}</a>
          ))}
        </nav>
        {event.contactEmail && (
          <a href={`mailto:${event.contactEmail}`} className="font-body text-xs tracking-wider text-gold hover:underline">
            {event.contactEmail}
          </a>
        )}
      </div>
    </footer>
  )
}
