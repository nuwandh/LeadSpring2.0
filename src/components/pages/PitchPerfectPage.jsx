import { useEffect } from 'react'
import { ppPage as c } from '../../content/pitchperfect.js'
import { initCleanAnchors } from '../../lib/scroll.js'
import { useReveal } from '../../hooks/useReveal.js'
import MathGrid from '../ui/MathGrid.jsx'
import Footer from '../layout/Footer.jsx'
import Faq from '../sections/Faq.jsx'
import { PpHero, PpTimeline, PpWho, PpSubmit, PpJudging, PpPrizes, PpRegister, PpHelp } from '../pitchperfect/Sections.jsx'

// /pitch-perfect: full info page. Text lives in src/content/pitchperfect.js.
export default function PitchPerfectPage() {
  useEffect(() => {
    document.title = c.docTitle
  }, [])
  useEffect(() => initCleanAnchors(), [])
  useReveal()
  return (
    <>
      <MathGrid />
      <header className="fixed top-0 left-0 right-0 z-50 bg-page/75 backdrop-blur-xl border-b border-violet/15">
        <div className="max-w-[1440px] mx-auto h-16 lg:h-20 px-5 sm:px-8 md:px-16 flex items-center">
          <a href="/" aria-label="Lead Spring 2.0, back to home">
            <img src="/images/leadspring-logo.svg" alt="" width="256" height="192" className="h-10 lg:h-12 w-auto" />
          </a>
        </div>
      </header>
      <main>
        <PpHero />
        <PpTimeline />
        <PpWho />
        <PpSubmit />
        <PpJudging />
        <PpPrizes />
        <Faq items={c.faq.items} heading={c.faq} id="faq" />
        <PpRegister />
        <PpHelp />
      </main>
      <Footer links={c.footerLinks} />
    </>
  )
}
