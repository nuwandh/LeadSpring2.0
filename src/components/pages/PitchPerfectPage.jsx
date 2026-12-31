import { ppPage as c } from '../../content/pitchperfect.js'
import SiteLayout from '../layout/SiteLayout.jsx'
import Faq from '../sections/Faq.jsx'
import { PpHero, PpCallout, PpResources, PpAwareness, PpTimeline, PpWho, PpSubmit, PpJudging, PpPrizes, PpCta, PpHelp } from '../pitchperfect/Sections.jsx'

// "/pitch-perfect": the competition details and FAQ. The form is on /pitch-perfect/register.
export default function PitchPerfectPage() {
  return (
    <SiteLayout title={c.docTitle}>
      <PpHero />
      <PpCallout />
      <PpResources />
      <PpAwareness />
      <PpTimeline />
      <PpWho />
      <PpSubmit />
      <PpJudging />
      <PpPrizes />
      <Faq items={c.faq.items} heading={c.faq} id="pp-faq" />
      <PpCta />
      <PpHelp />
    </SiteLayout>
  )
}
