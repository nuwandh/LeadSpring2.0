import { homeCards } from '../../content/event.js'
import SectionHeading from '../ui/SectionHeading.jsx'
import GridBackground from '../ui/GridBackground.jsx'
import Button from '../ui/Button.jsx'

// Home page: two cards that lead to the detail pages. No detailed content here.
export default function EventCards() {
  const s = homeCards
  return (
    <section id="events" className="w-full py-16 lg:py-[140px] bg-violet-band text-heading relative overflow-hidden">
      <GridBackground top bottom />
      <div className="max-w-[1100px] mx-auto px-5 sm:px-8 md:px-16 flex flex-col items-center relative z-10">
        <div className="mb-10 lg:mb-16">
          <SectionHeading align="center" size="md" tag={s.tag} before={s.before} gold={s.gold} after={s.after} />
        </div>
        <div className="w-full grid grid-cols-1 md:grid-cols-2 gap-5 md:gap-8">
          {s.items.map((c) => (
            <article key={c.title} data-reveal="card" className="flex flex-col items-start rounded-2xl frosted-glass p-7 lg:p-10">
              <h3 className="font-headline font-medium text-3xl lg:text-4xl text-heading mb-3">{c.title}</h3>
              <p className="font-body font-light text-base lg:text-[17px] leading-[1.7] text-body mb-8 flex-1">{c.text}</p>
              <Button href={c.cta.href} variant="small">{c.cta.label}</Button>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
