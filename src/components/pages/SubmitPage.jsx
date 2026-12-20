import { ppSubmitPage as s, proposalPortalOpen } from '../../content/pitchperfect.js'
import SiteLayout from '../layout/SiteLayout.jsx'
import PageHero from '../ui/PageHero.jsx'
import GridBackground from '../ui/GridBackground.jsx'
import ProposalForm from '../registration/ProposalForm.jsx'
import { PpHelp } from '../pitchperfect/Sections.jsx'

// "/pitch-perfect/submit": submit or replace a proposal with the team ID and secret code.
// While proposalPortalOpen is false it only says "Proposal submissions open soon".
export default function SubmitPage() {
  return (
    <SiteLayout title={s.docTitle}>
      <PageHero compact badge={s.badge} before={s.before} gold={s.gold} after={s.after}>
        <p className="font-body text-sm sm:text-base font-medium uppercase tracking-[0.12em] text-gold">{s.closes}</p>
      </PageHero>
      <section id="submit-proposal" className="relative w-full pb-16 lg:pb-24 text-heading">
        <GridBackground bottom bottomH="h-[420px]" glow />
        <div className="max-w-3xl mx-auto px-5 sm:px-8 relative z-10">
          {proposalPortalOpen ? (
            <div className="w-full min-w-0 p-5 sm:p-8 rounded-3xl frosted-glass"><ProposalForm /></div>
          ) : (
            <div className="w-full p-8 sm:p-12 rounded-3xl frosted-glass text-center">
              <p className="font-headline font-medium text-3xl sm:text-4xl text-heading">{s.soonTitle}</p>
              <p className="font-body font-light text-base leading-[1.7] text-body mt-3">{s.soonNote}</p>
            </div>
          )}
        </div>
      </section>
      <PpHelp />
    </SiteLayout>
  )
}
