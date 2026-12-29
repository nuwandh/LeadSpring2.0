import { ppPage as c, ppCallout, registrationOpen, registrationRules, proposalPortalOpen, ppSubmitPage } from '../../content/pitchperfect.js'
import SiteLayout from '../layout/SiteLayout.jsx'
import PageHero from '../ui/PageHero.jsx'
import GridBackground from '../ui/GridBackground.jsx'
import PitchPerfectForm from '../registration/PitchPerfectForm.jsx'
import { PpHelp } from '../pitchperfect/Sections.jsx'

function Tick() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0 mt-1 text-gold">
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  )
}

const linkCls = 'font-body text-sm text-gold underline underline-offset-4 decoration-gold/40 hover:decoration-gold transition-colors'

// "/pitch-perfect/register": title, closing date, booklet link, a short checklist, the form, and the help numbers.
export default function RegisterPage() {
  const r = c.register
  return (
    <SiteLayout title={r.docTitle}>
      <PageHero compact badge={r.badge} before={r.before} gold={r.gold} after={r.after}>
        <p className="font-body text-sm sm:text-base font-medium uppercase tracking-[0.12em] text-gold">{r.closes}</p>
        {proposalPortalOpen && (
          <p className="mt-4">
            <a href={ppSubmitPage.href} className="font-body text-base font-medium text-gold underline underline-offset-4 decoration-gold/50 hover:decoration-gold transition-colors">{r.submitLink}</a>
          </p>
        )}
        <p className="mt-3 flex flex-wrap gap-x-6 gap-y-2">
          <a href={r.rulesLink.href} className={linkCls}>{r.rulesLink.label}</a>
          {c.booklet.show && (
            <a href={c.booklet.href} target="_blank" rel="noopener noreferrer" className={linkCls}>
              {r.bookletLink}<span className="sr-only"> (opens in a new tab)</span>
            </a>
          )}
        </p>
      </PageHero>

      <section id="register" className="relative w-full pb-16 lg:pb-24 text-heading">
        <GridBackground bottom bottomH="h-[420px]" glow />
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 md:px-16 relative z-10 grid grid-cols-1 lg:grid-cols-[320px_minmax(0,1fr)] gap-6 lg:gap-10 items-start">
          <aside aria-labelledby="before-h" className="rounded-2xl frosted-glass-subtle p-5 lg:p-6 lg:sticky lg:top-28">
            <h2 id="before-h" className="font-headline font-medium text-2xl text-heading mb-3">{r.beforeTitle}</h2>
            <ul className="flex flex-col gap-3">
              {r.before_items.map((t) => (
                <li key={t} className="flex items-start gap-3 font-body text-[15px] leading-[1.55] text-body">
                  <Tick />
                  <span>{t}</span>
                </li>
              ))}
            </ul>
            <h2 id="rules-h" className="font-headline font-medium text-2xl text-heading mt-6 mb-3">{r.rulesTitle}</h2>
            <ul aria-labelledby="rules-h" className="flex flex-col gap-3">
              {registrationRules.map((t) => (
                <li key={t} className="flex items-start gap-3 font-body text-[15px] leading-[1.55] text-body">
                  <Tick />
                  <span>{t}</span>
                </li>
              ))}
            </ul>
          </aside>

          {registrationOpen ? (
            <div className="w-full min-w-0 p-5 sm:p-8 rounded-3xl frosted-glass">
              <p data-testid="register-note" className="mb-6 rounded-xl border border-gold/40 bg-gold/5 px-4 py-3 font-body text-[15px] leading-[1.6] text-heading">{ppCallout.registerNote}</p>
              <PitchPerfectForm />
            </div>
          ) : (
            <div className="w-full p-8 sm:p-12 rounded-3xl frosted-glass text-center">
              <p className="font-headline font-medium text-3xl sm:text-4xl text-heading">{r.status}</p>
              <p className="font-body font-light text-base leading-[1.7] text-body mt-3">{r.note}</p>
            </div>
          )}
        </div>
      </section>

      <PpHelp />
    </SiteLayout>
  )
}
