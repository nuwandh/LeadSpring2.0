import { event, hero } from '../../content/event.js'
import Button from '../ui/Button.jsx'

const words = event.tagline.split(' ')

export default function Hero() {
  return (
    <section id="top" className="relative w-full lg:min-h-[92vh] pt-10 pb-16 lg:py-[150px] bg-page/60 flex items-center overflow-hidden">
      <div aria-hidden="true" className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-[10%] left-[20%] w-[580px] h-[580px] rounded-full bg-[radial-gradient(circle,rgba(123,92,250,0.18)_0%,transparent_70%)] blur-3xl" />
        <div className="absolute right-[8%] top-1/2 -translate-y-1/2 w-[720px] h-[720px] rounded-full bg-[radial-gradient(circle,rgba(99,68,245,0.22)_0%,rgba(201,165,92,0.08)_50%,transparent_70%)] blur-2xl" />
        <div className="absolute top-0 left-0 right-0 h-[280px] dot-matrix-top" />
        <div className="absolute inset-0 dot-matrix-full opacity-50" />
        <div className="absolute bottom-0 left-0 right-0 h-[380px] dot-matrix-bottom" />
      </div>

      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 md:px-16 w-full relative z-10 grid grid-cols-1 lg:grid-cols-12 items-center gap-10 lg:gap-8">
        <div className="lg:col-span-7 flex flex-col items-start">
          <div className="hero-in inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-violet/10 border border-violet/25 mb-6 lg:mb-8 backdrop-blur-md" style={{ '--hy': '16px', '--hd': '0.8s', '--hdelay': '0.1s' }}>
            <span className="w-1.5 h-1.5 rounded-full bg-gold animate-pulse" />
            <span className="font-body text-xs font-medium uppercase tracking-[0.16em] text-gold">{hero.badge}</span>
          </div>
          <h1 style={{ '--hy': '40px', '--hd': '1s', '--hdelay': '0.2s' }} className="hero-in font-headline font-medium text-[44px] leading-[1.08] sm:text-[96px] sm:leading-none xl:text-[112px] text-heading tracking-[-0.015em] mb-4 lg:mb-6">
            {hero.titleBefore} <span className="gold-gradient">{hero.titleGold}</span> {hero.titleAfter}
          </h1>
          <p className="flex items-center gap-2.5 lg:gap-4 whitespace-nowrap font-headline font-medium uppercase text-[15px] min-[400px]:text-[17px] tracking-[0.1em] min-[400px]:tracking-[0.14em] sm:text-[22px] lg:text-[26px] lg:tracking-[0.2em] mb-6 lg:mb-8">
            <span className="sr-only">Inspire, Influence, Innovate</span>
            <span aria-hidden="true" className="hidden lg:block h-px w-10 bg-[rgba(201,165,92,0.5)]" />
            {words.map((w, i) => (
              <span key={w} aria-hidden="true" className="contents">
                <span className="tagline-word" style={{ '--i': i * 2 }}>{w}</span>
                {i < words.length - 1 && (
                  <span className="tagline-dot text-cta text-[0.55em]" style={{ '--i': i * 2 + 1 }}>◆</span>
                )}
              </span>
            ))}
            <span aria-hidden="true" className="hidden lg:block h-px w-10 bg-[rgba(201,165,92,0.5)]" />
          </p>
          <p style={{ '--hy': '32px', '--hd': '1s', '--hdelay': '0.7s' }} className="hero-in font-body font-light text-base lg:text-[17px] leading-[1.7] text-body max-w-[60ch] mb-8 lg:mb-12">
            {hero.subtext}
          </p>
          <div style={{ '--hy': '32px', '--hd': '1s', '--hdelay': '0.75s' }} className="hero-in flex flex-wrap items-center gap-3 sm:gap-6 mb-10 lg:mb-16">
            <Button href={hero.primaryCta.href}>{hero.primaryCta.label}</Button>
            <Button href={hero.secondaryCta.href} variant="ghost">{hero.secondaryCta.label}</Button>
          </div>
          <dl style={{ '--hy': '16px', '--hd': '0.8s', '--hdelay': '0.85s' }} className="hero-in flex flex-wrap items-center gap-x-8 gap-y-4 pt-8 border-t border-violet/20 w-full max-w-xl">
            <div className="flex flex-col">
              <dt className="font-body text-xs font-medium uppercase tracking-[0.14em] text-gold mb-1">Date</dt>
              <dd className="font-body font-light text-[15px] text-heading">{event.dateText}</dd>
            </div>
            <div aria-hidden="true" className="w-px h-8 bg-violet/20" />
            <div className="flex flex-col">
              <dt className="font-body text-xs font-medium uppercase tracking-[0.14em] text-gold mb-1">Venue</dt>
              <dd className="font-body font-light text-[15px] text-heading">{event.venueText}</dd>
            </div>
          </dl>
        </div>

        <div className="lg:col-span-5 relative flex justify-center lg:justify-end">
          <div style={{ '--hy': '20px', '--hd': '1s', '--hdelay': '0.5s', '--hs': 1.03 }} className="hero-in relative w-full max-w-[620px] aspect-[4/3] lg:aspect-[4/5] rounded-3xl overflow-hidden border border-violet/25 shadow-[0_25px_80px_rgba(0,0,0,0.9),0_0_50px_rgba(99,68,245,0.18)] bg-surface group">
            <img
              src="/images/knight.webp"
              alt={hero.imageAlt}
              width="1600"
              height="893"
              fetchPriority="high"
              className="w-full h-full object-cover object-center scale-105 transition-transform duration-700 group-hover:scale-110"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-page via-[#0E0924]/20 to-transparent opacity-80 pointer-events-none" />
            <div className="absolute inset-0 bg-gradient-to-r from-page/70 via-transparent to-transparent pointer-events-none" />
            <div className="absolute inset-0 ring-1 ring-inset ring-white/10 rounded-3xl pointer-events-none" />
          </div>
        </div>
      </div>
    </section>
  )
}
