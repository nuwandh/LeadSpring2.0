import { useState } from 'react'
import { faq } from '../../content/faq.js'
import { sections } from '../../content/event.js'
import SectionHeading from '../ui/SectionHeading.jsx'
import GridBackground from '../ui/GridBackground.jsx'
import { DownloadLine } from '../ui/Downloads.jsx'

export default function Faq({ items: source = faq, heading = sections.faq, id = 'faq' }) {
  const s = heading
  const [openIndex, setOpenIndex] = useState(-1)
  const items = source.filter((x) => x.a && x.a.trim())
  if (!items.length) return null
  return (
    <section id={id} className="w-full py-16 lg:py-[160px] bg-violet-band text-heading relative overflow-hidden">
      <GridBackground top topH="h-[280px]" />
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 md:px-16 flex flex-col relative z-10">
        <div className="mb-10 lg:mb-16">
          <SectionHeading tag={s.tag} before={s.before} gold={s.gold} after={s.after} />
        </div>
        <div className="w-full flex flex-col gap-2 lg:gap-0 lg:border-y border-violet/25 lg:divide-y divide-violet/20">
          {items.map((item, i) => {
            const isOpen = openIndex === i
            return (
              <div key={item.q} data-reveal="card" className="rounded-xl lg:rounded-2xl border border-violet/15 lg:border-transparent bg-[#120E22]/65 lg:bg-transparent lg:hover:bg-[#120D26]/40 transition-colors duration-300">
                <h3>
                  <button
                    type="button"
                    id={`faq-btn-${i}`}
                    aria-expanded={isOpen}
                    aria-controls={`faq-panel-${i}`}
                    onClick={() => setOpenIndex(isOpen ? -1 : i)}
                    className="group w-full flex items-center justify-between gap-4 text-left p-4 lg:py-8 lg:px-6 rounded-xl"
                  >
                    <span className="font-headline font-medium text-xl lg:text-3xl text-heading group-hover:text-gold transition-colors">
                      {i + 1}. {item.q}
                    </span>
                    <svg
                      width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
                      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
                      className={`shrink-0 text-gold transition-transform duration-[400ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${isOpen ? 'rotate-180' : ''}`}
                    >
                      <path d="M6 9l6 6 6-6" />
                    </svg>
                  </button>
                </h3>
                <div
                  id={`faq-panel-${i}`}
                  role="region"
                  aria-labelledby={`faq-btn-${i}`}
                  inert={!isOpen}
                  className={`grid transition-[grid-template-rows,opacity] duration-[400ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}
                >
                  <div className="overflow-hidden">
                    <div className="px-4 pb-5 lg:px-6 lg:pb-8 font-body font-light text-base lg:text-[17px] leading-[1.7] text-body max-w-[60ch]">
                      {item.a}
                      {item.files && <DownloadLine files={item.files} className="mt-3" />}
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
