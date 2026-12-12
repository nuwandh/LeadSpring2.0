import { pitchPerfect as pp } from '../../content/pitchperfect.js'
import SectionHeading from '../ui/SectionHeading.jsx'
import GridBackground from '../ui/GridBackground.jsx'
import Button from '../ui/Button.jsx'

export default function PitchPerfect() {
  return (
    <section id="pitch-perfect" className="w-full py-16 lg:py-[160px] bg-page/75 text-heading relative overflow-hidden">
      <GridBackground bottom bottomH="h-[480px]" glow />
      <div className="max-w-[1100px] mx-auto px-5 sm:px-8 md:px-16 flex flex-col items-center relative z-10">
        <div className="mb-10 lg:mb-16">
          <SectionHeading align="center" tag={pp.tag} before={pp.before} gold={pp.gold} after={pp.after} />
        </div>
        <dl className="w-full grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
          {pp.facts.map((f) => (
            <div key={f.label} data-reveal="card" className="flex flex-col-reverse items-center text-center rounded-2xl frosted-glass px-6 py-8">
              <dt className="font-body text-xs font-medium uppercase tracking-[0.16em] text-gold mt-4">{f.label}</dt>
              <dd className="font-headline font-medium text-3xl lg:text-4xl text-heading leading-tight">
                {f.value}
                {f.note && <span className="block font-body font-light text-base text-body mt-2">{f.note}</span>}
              </dd>
            </div>
          ))}
        </dl>
        <div data-reveal="rise" className="mt-10 lg:mt-14">
          <Button href={pp.cta.href}>{pp.cta.label}</Button>
        </div>
      </div>
    </section>
  )
}
