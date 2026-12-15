import { awareness as a } from '../../content/awareness.js'

// Calm announcement card. Plain text only: no link, no button.
export default function AwarenessNote({ className = '' }) {
  if (!a.show) return null
  return (
    <aside
      data-reveal="rise"
      aria-label={a.title}
      className={`w-full rounded-2xl border border-gold/30 bg-[#120D26]/60 backdrop-blur-md px-5 py-5 sm:px-8 sm:py-6 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-8 ${className}`}
    >
      <div className="flex items-center gap-3 sm:w-[190px] sm:shrink-0">
        <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-gold animate-pulse" />
        <span className="font-body text-xs font-medium uppercase tracking-[0.16em] text-gold">{a.tag}</span>
      </div>
      <div className="min-w-0 flex-1">
        <h3 className="font-headline font-medium text-2xl sm:text-3xl text-heading">{a.title}</h3>
        <p className="font-body font-light text-base lg:text-[17px] leading-[1.7] text-body mt-1">{a.text}</p>
      </div>
      <p className="font-body text-sm font-medium tracking-[0.04em] text-gold sm:text-right sm:shrink-0">
        {a.date ? `Date: ${a.date}` : a.dateTba}
      </p>
    </aside>
  )
}
