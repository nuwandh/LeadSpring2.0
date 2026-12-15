import { webinarsPage as w } from '../../content/event.js'
import SiteLayout from '../layout/SiteLayout.jsx'
import PageHero from '../ui/PageHero.jsx'
import Schedule from '../sections/Schedule.jsx'
import Speakers from '../sections/Speakers.jsx'

// "/webinars": the three webinars (with their own registration buttons) and the speakers.
export default function WebinarsPage() {
  return (
    <SiteLayout title={w.docTitle}>
      <PageHero badge={w.badge} before={w.before} gold={w.gold} after={w.after}>
        <h2 className="font-headline font-medium text-2xl lg:text-4xl text-gold mb-3 lg:mb-4">{w.tagline}</h2>
        <p className="font-body font-light text-base lg:text-[19px] leading-[1.7] text-body max-w-[60ch]">{w.intro}</p>
      </PageHero>
      <Schedule />
      <Speakers />
    </SiteLayout>
  )
}
