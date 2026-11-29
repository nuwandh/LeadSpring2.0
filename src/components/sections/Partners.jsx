import { event, sections } from '../../content/event.js'
import GridBackground from '../ui/GridBackground.jsx'
import Button from '../ui/Button.jsx'

export default function Partners() {
  const s = sections.partners
  return (
    <section id="sponsors" className="w-full py-16 lg:py-[160px] bg-page/75 text-heading relative overflow-hidden">
      <GridBackground full bottom glow />
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 md:px-16 flex flex-col items-center text-center relative z-10">
        <div data-reveal="rise" className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-violet/10 border border-violet/20 mb-6 backdrop-blur-md">
          <span className="font-body text-xs font-medium uppercase tracking-[0.16em] text-gold">{s.tag}</span>
        </div>
        <h2 data-reveal="rise" className="font-headline font-medium text-4xl sm:text-5xl lg:text-[68px] text-heading leading-[1.05] tracking-tight mb-10">
          {s.before} <span className="gold-gradient">{s.gold}</span> {s.after}
        </h2>
        {event.sponsorEmail && (
          <Button data-reveal="panel" variant="ghost" href={`mailto:${event.sponsorEmail}?subject=Partnership%20Enquiry%20-%20Lead%20Spring%202.0`}>
            {s.cta}
          </Button>
        )}
      </div>
    </section>
  )
}
