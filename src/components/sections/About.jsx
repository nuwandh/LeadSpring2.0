import { about, event } from '../../content/event.js'
import GridBackground from '../ui/GridBackground.jsx'

export default function About() {
  return (
    <section id="about" className="w-full py-16 lg:py-[160px] bg-page/80 text-heading relative overflow-hidden">
      <GridBackground full top glow />
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 md:px-16 flex flex-col items-center text-center relative z-10">
        <div data-reveal="rise" className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-violet/10 border border-violet/20 mb-6 lg:mb-8 backdrop-blur-md">
          <span className="font-body text-xs font-medium uppercase tracking-[0.16em] text-gold">{about.tag}</span>
        </div>
        <h2 data-reveal="rise" style={{ '--i': 1 }} className="font-headline font-medium text-[34px] sm:text-5xl md:text-[56px] text-heading max-w-4xl leading-[1.15] tracking-tight mb-5">
          {about.statement}
        </h2>
        <p data-reveal="rise" style={{ '--i': 2 }} className="font-brand text-sm sm:text-base tracking-[0.3em] uppercase text-gold mb-12 lg:mb-20">{event.tagline}</p>

        <ul className="w-full grid grid-cols-1 md:grid-cols-3 gap-3 md:gap-0 md:divide-x divide-violet/20 text-left md:pt-6 md:border-t border-violet/20">
          {about.pillars.map((p, i) => (
            <li
              key={p.title}
              data-reveal="card"
              style={{ '--i': i }}
              className="group p-5 md:p-0 md:py-6 md:px-12 rounded-xl md:rounded-none border border-violet/15 md:border-0 bg-[#120E22]/65 md:bg-transparent flex flex-col gap-2 md:gap-0"
            >
              <div className="flex items-center justify-between md:block">
                <h3 className="font-headline font-medium text-2xl lg:text-3xl text-heading group-hover:text-gold transition-colors md:mb-3">{p.title}</h3>
                <span aria-hidden="true" className="font-body text-xs text-gold md:hidden">0{i + 1}</span>
              </div>
              <p className="font-body font-light text-base lg:text-[17px] leading-[1.7] text-body">{p.text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
