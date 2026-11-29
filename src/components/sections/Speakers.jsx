import { speakers, showMysteryCard } from '../../content/speakers.js'
import { sections } from '../../content/event.js'
import SectionHeading from '../ui/SectionHeading.jsx'
import SpeakerCard from '../ui/SpeakerCard.jsx'
import MysteryCard from '../ui/MysteryCard.jsx'

export default function Speakers() {
  const s = sections.speakers
  return (
    <section
      id="speakers"
      className="w-full py-16 lg:py-[160px] relative overflow-hidden text-heading"
      style={{ background: 'radial-gradient(circle at 50% 30%, rgba(123,92,250,0.08) 0%, transparent 70%), linear-gradient(rgb(9,7,20) 0%, rgb(16,11,36) 50%, rgb(8,6,18) 100%)' }}
    >
      <div aria-hidden="true" className="absolute inset-0 dot-matrix-full opacity-40 pointer-events-none" />
      <div className="max-w-7xl mx-auto px-5 sm:px-8 relative z-10">
        <div className="mb-12 lg:mb-16">
          <SectionHeading align="center" tag={s.tag} before={s.before} gold={s.gold} after={s.after} sub={s.sub} />
        </div>
        <div className="flex md:grid md:grid-cols-4 gap-6 md:gap-8 overflow-x-auto md:overflow-visible snap-x snap-mandatory pb-4 md:pb-0 justify-start md:justify-center">
          {speakers.map((sp, i) => (
            <SpeakerCard key={sp.name} speaker={sp} index={i} />
          ))}
          {showMysteryCard && <MysteryCard index={speakers.length} />}
        </div>
      </div>
    </section>
  )
}
