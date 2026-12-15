import { schedule } from '../../content/schedule.js'
import { sections } from '../../content/event.js'
import SectionHeading from '../ui/SectionHeading.jsx'
import GridBackground from '../ui/GridBackground.jsx'
import WebinarAction from '../ui/WebinarAction.jsx'

export default function Schedule() {
  const s = sections.schedule
  return (
    <section id="schedule" className="w-full py-16 lg:py-[160px] bg-violet-band text-heading relative overflow-hidden">
      <GridBackground top bottom />
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 md:px-16 flex flex-col relative z-10">
        <div className="mb-10 lg:mb-16">
          <SectionHeading tag={s.tag} before={s.before} gold={s.gold} after={s.after} />
        </div>
        <ol className="w-full flex flex-col gap-3 lg:gap-0 lg:border-y border-violet/25 lg:divide-y divide-violet/20">
          {schedule.map((row) => (
            <li
              key={row.n}
              data-reveal="row"
              className="group p-5 lg:py-12 lg:px-6 lg:-mx-6 rounded-xl lg:rounded-2xl border border-violet/15 lg:border-transparent bg-[#120E22]/65 lg:bg-transparent grid grid-cols-1 lg:grid-cols-12 items-center gap-2 lg:gap-6 transition-all duration-300 lg:hover:bg-[#120D26]/60 lg:hover:backdrop-blur-md lg:hover:shadow-[0_10px_30px_rgba(0,0,0,0.5)]"
            >
              <h3 className="lg:col-span-4 font-headline font-medium text-2xl lg:text-3xl text-heading group-hover:text-gold transition-colors">
                {row.n} / {row.name}
              </h3>
              <p className="lg:col-span-4 font-body font-light text-base lg:text-[17px] leading-[1.7] text-body">{row.description}</p>
              <div className="lg:col-span-4 flex flex-col items-start lg:items-end gap-3 mt-2 lg:mt-0">
                <span className="font-body text-xs font-medium uppercase tracking-[0.16em] text-gold">{row.date}{row.time ? ` · ${row.time}` : ''}</span>
                <WebinarAction webinar={row} />
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
