import { homeCards } from '../../content/event.js'
import SectionHeading from '../ui/SectionHeading.jsx'
import GridBackground from '../ui/GridBackground.jsx'
import Button from '../ui/Button.jsx'
import AwarenessNote from '../ui/AwarenessNote.jsx'

function Lock() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="5" y="11" width="14" height="9" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </svg>
  )
}

// Home page: cards that lead to the detail pages, plus one "coming soon" teaser that is not clickable.
export default function EventCards() {
  const s = homeCards
  return (
    <section id="events" className="w-full py-16 lg:py-[140px] bg-violet-band text-heading relative overflow-hidden">
      <GridBackground top bottom />
      <div className="max-w-[1100px] mx-auto px-5 sm:px-8 md:px-16 flex flex-col items-center relative z-10">
        <div className="mb-10 lg:mb-16">
          <SectionHeading align="center" size="md" tag={s.tag} before={s.before} gold={s.gold} after={s.after} />
        </div>
        <div className="w-full grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 md:gap-8">
          {s.items.map((c) =>
            c.teaser ? (
              <article
                key={c.title}
                data-reveal="card"
                className="relative overflow-hidden flex flex-col items-start rounded-2xl frosted-glass p-7 lg:p-8 border !border-gold/40 shadow-[0_0_40px_rgba(201,165,92,0.12)] md:col-span-2 lg:col-span-1"
              >
                <div aria-hidden="true" className="absolute inset-0 dot-matrix-full opacity-40 pointer-events-none" />
                <span className="relative inline-flex items-center gap-2 rounded-full border border-gold/40 bg-gold/10 px-3 py-1 mb-5 font-body text-xs font-medium uppercase tracking-[0.16em] text-gold">
                  <Lock />
                  {c.label}
                </span>
                <h3 className="relative font-headline font-medium text-3xl lg:text-4xl text-heading mb-3">{c.title}</h3>
                <p className="relative font-body font-light text-base lg:text-[17px] leading-[1.7] text-body">{c.text}</p>
              </article>
            ) : (
              <article key={c.title} data-reveal="card" className="flex flex-col items-start rounded-2xl frosted-glass p-7 lg:p-8">
                <h3 className="font-headline font-medium text-3xl lg:text-4xl text-heading mb-3">{c.title}</h3>
                <p className="font-body font-light text-base lg:text-[17px] leading-[1.7] text-body mb-8 flex-1">{c.text}</p>
                <Button href={c.cta.href} variant="small">{c.cta.label}</Button>
                {c.sub && (
                  <a href={c.sub.href} className="mt-4 font-body text-sm text-gold underline underline-offset-4 decoration-gold/40 hover:decoration-gold transition-colors">
                    {c.sub.label} <span aria-hidden="true">→</span>
                  </a>
                )}
              </article>
            ),
          )}
        </div>
        <AwarenessNote className="mt-6 md:mt-8" />
      </div>
    </section>
  )
}
