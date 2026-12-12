import { useEffect } from 'react'
import { event } from '../../content/event.js'
import { pitchPerfectPage as page } from '../../content/pitchperfect.js'
import GridBackground from '../ui/GridBackground.jsx'
import Button from '../ui/Button.jsx'

// Placeholder for /pitch-perfect (the full page is built in Phase 2).
export default function PitchPerfectPage() {
  useEffect(() => {
    document.title = `${page.title} | ${event.name}`
  }, [])
  return (
    <main className="min-h-screen w-full bg-page text-heading relative overflow-hidden flex items-center justify-center px-5 py-16">
      <GridBackground top bottom glow />
      <div className="relative z-10 flex flex-col items-center text-center max-w-xl">
        <a href="/" aria-label="Lead Spring 2.0 home">
          <img src="/images/leadspring-logo.svg" alt="" width="256" height="192" className="hero-in h-20 w-auto mb-8" style={{ '--hy': '16px', '--hd': '0.8s', '--hdelay': '0.1s' }} />
        </a>
        <h1 style={{ '--hy': '32px', '--hd': '1s', '--hdelay': '0.2s' }} className="hero-in font-headline font-medium text-[44px] sm:text-7xl leading-[1.08] tracking-tight">
          <span className="gold-gradient">{page.title}</span>
        </h1>
        <p style={{ '--hy': '24px', '--hd': '0.9s', '--hdelay': '0.4s' }} className="hero-in font-body font-light text-lg leading-[1.7] text-body mt-4 mb-10">
          {page.status}
        </p>
        <div style={{ '--hy': '24px', '--hd': '0.9s', '--hdelay': '0.55s' }} className="hero-in">
          <Button href="/" variant="ghost">{page.back}</Button>
        </div>
      </div>
    </main>
  )
}
