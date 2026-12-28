import { ppPage as c, ppWhatsApp } from '../../content/pitchperfect.js'
import { whatsappGroupUrl } from '../../content/event.js'
import { contacts } from '../../content/contacts.js'
import SectionHeading from '../ui/SectionHeading.jsx'
import GridBackground from '../ui/GridBackground.jsx'
import Button from '../ui/Button.jsx'
import CallPill from '../ui/CallPill.jsx'
import VenueLink from '../ui/VenueLink.jsx'
import AwarenessNote from '../ui/AwarenessNote.jsx'

const wrap = 'max-w-[1440px] mx-auto px-5 sm:px-8 md:px-16 flex flex-col relative z-10'
const secPad = 'w-full py-16 lg:py-[140px] text-heading relative overflow-hidden'

function Check() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0 mt-1 text-gold">
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  )
}

export function PpHero() {
  const h = c.hero
  const style = (y, d, delay) => ({ '--hy': y, '--hd': d, '--hdelay': delay })
  return (
    <section id="top" className="relative w-full pt-32 pb-16 lg:pt-44 lg:pb-[120px] bg-page/60 overflow-hidden">
      <div aria-hidden="true" className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-[10%] left-[20%] w-[580px] h-[580px] rounded-full bg-[radial-gradient(circle,rgba(123,92,250,0.18)_0%,transparent_70%)] blur-3xl" />
        <div className="absolute top-0 left-0 right-0 h-[280px] dot-matrix-top" />
        <div className="absolute inset-0 dot-matrix-full opacity-50" />
        <div className="absolute bottom-0 left-0 right-0 h-[320px] dot-matrix-bottom" />
      </div>
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 md:px-16 relative z-10 flex flex-col items-start">
        <div style={style('16px', '0.8s', '0.1s')} className="hero-in inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-violet/10 border border-violet/25 mb-6 lg:mb-8 backdrop-blur-md">
          <span className="w-1.5 h-1.5 rounded-full bg-gold animate-pulse" />
          <span className="font-body text-xs font-medium uppercase tracking-[0.16em] text-gold">{h.badge}</span>
        </div>
        <h1 style={style('40px', '1s', '0.2s')} className="hero-in font-headline font-medium text-[40px] leading-[1.08] sm:text-7xl lg:text-[88px] lg:leading-none text-heading tracking-[-0.015em] mb-6 lg:mb-8 max-w-[18ch] sm:max-w-none">
          {h.before} <span className="gold-gradient">{h.gold}</span> {h.after}
        </h1>
        <p style={style('32px', '1s', '0.45s')} className="hero-in font-body text-sm sm:text-base font-medium uppercase tracking-[0.14em] text-gold mb-3">
          {h.closes}
        </p>
        <p style={style('32px', '1s', '0.55s')} className="hero-in font-body font-light text-base lg:text-[19px] leading-[1.7] text-body mb-2">
          {h.finale}
        </p>
        <div style={style('32px', '1s', '0.62s')} className="hero-in mb-8 lg:mb-12">
          <VenueLink />
        </div>
        <div style={style('32px', '1s', '0.7s')} className="hero-in flex flex-wrap items-center gap-3 sm:gap-6">
          <Button href={c.registerCta.href} disabled={c.registerCta.disabled}>{c.registerCta.label}</Button>
          {c.submitCta.show && <Button href={c.submitCta.href} variant="ghost">{c.submitCta.label}</Button>}
          {c.booklet.show && (
            <Button href={c.booklet.href} variant="ghost" target="_blank" rel="noopener noreferrer">{c.booklet.label}</Button>
          )}
        </div>
        <p style={style('32px', '1s', '0.78s')} className="hero-in font-body text-sm text-body mt-6 flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-[#25D366]/50 bg-[#25D366]/15 text-[#25D366]" aria-hidden="true">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.9 9.9 0 0 0 4.74 1.21c5.46 0 9.91-4.45 9.91-9.91S17.5 2 12.04 2zm4.52 11.99c-.25-.12-1.47-.72-1.69-.81-.23-.08-.39-.12-.56.12-.17.25-.64.81-.78.97-.14.17-.29.19-.54.06-.25-.12-1.05-.39-1.99-1.23-.74-.66-1.23-1.47-1.38-1.72-.14-.25-.02-.38.11-.51.11-.11.25-.29.37-.43.12-.14.17-.25.25-.41.08-.17.04-.31-.02-.43-.06-.12-.56-1.34-.76-1.84-.2-.48-.41-.42-.56-.43h-.48c-.17 0-.43.06-.66.31-.22.25-.86.85-.86 2.07 0 1.22.89 2.4 1.01 2.56.12.17 1.75 2.67 4.23 3.74.59.26 1.05.41 1.41.52.59.19 1.13.16 1.56.1.48-.07 1.47-.6 1.67-1.18.21-.58.21-1.07.14-1.18-.06-.1-.22-.16-.47-.28z" /></svg>
          </span>
          <span>{ppWhatsApp.line}</span>
          <a href={whatsappGroupUrl} target="_blank" rel="noopener noreferrer" className="font-medium text-gold underline decoration-gold/40 underline-offset-4 transition-colors hover:text-heading hover:decoration-heading">{ppWhatsApp.lineLink}</a>
        </p>
      </div>
    </section>
  )
}

// Small announcement between the hero and the key dates (text from src/content/awareness.js).
export function PpAwareness() {
  return (
    <section aria-label="Announcement" className="w-full pb-10 lg:pb-14 bg-page/60 relative z-10">
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 md:px-16">
        <AwarenessNote />
      </div>
    </section>
  )
}

export function PpTimeline() {
  const s = c.timeline
  return (
    <section id="timeline" className={`${secPad} bg-violet-band`}>
      <GridBackground top bottom />
      <div className={wrap}>
        <div className="mb-10 lg:mb-16"><SectionHeading tag={s.tag} before={s.before} gold={s.gold} after={s.after} /></div>
        <ol className="w-full flex flex-col gap-3 lg:gap-0 lg:border-y border-violet/25 lg:divide-y divide-violet/20">
          {s.items.map((row) => (
            <li
              key={row.date}
              data-reveal="row"
              className="group p-5 lg:py-10 lg:px-6 lg:-mx-6 rounded-xl lg:rounded-2xl border border-violet/15 lg:border-transparent bg-[#120E22]/65 lg:bg-transparent grid grid-cols-1 lg:grid-cols-12 items-center gap-2 lg:gap-6 transition-all duration-300 lg:hover:bg-[#120D26]/60"
            >
              <h3 className="lg:col-span-4 font-headline font-medium text-2xl lg:text-3xl text-gold">{row.date}</h3>
              <div className="lg:col-span-8">
                <p className="font-body font-light text-base lg:text-[19px] leading-[1.7] text-heading">{row.text}</p>
                {row.venue && <VenueLink className="mt-2" />}
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

export function PpWho() {
  const s = c.who
  return (
    <section id="who" className={`${secPad} bg-page/75`}>
      <GridBackground bottom glow />
      <div className={wrap}>
        <div className="mb-10 lg:mb-16"><SectionHeading tag={s.tag} before={s.before} gold={s.gold} after={s.after} /></div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
          {s.items.map((it) => (
            <article key={it.title} data-reveal="card" className="rounded-2xl frosted-glass p-6 lg:p-8">
              <h3 className="font-headline font-medium text-2xl lg:text-3xl text-heading mb-3">{it.title}</h3>
              <p className="font-body font-light text-base lg:text-[17px] leading-[1.7] text-body">{it.text}</p>
            </article>
          ))}
        </div>
        <p data-reveal="rise" className="mt-6 lg:mt-8 font-body text-base lg:text-[17px] leading-[1.7] text-body border-l-2 border-gold/60 pl-4 max-w-[70ch]">
          {s.notEligible}
        </p>
      </div>
    </section>
  )
}

export function PpSubmit() {
  const s = c.submit
  return (
    <section id="submit" className={`${secPad} bg-violet-band`}>
      <GridBackground top bottom />
      <div className={wrap}>
        <div className="mb-10 lg:mb-16"><SectionHeading tag={s.tag} before={s.before} gold={s.gold} after={s.after} sub={s.intro} /></div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
          {s.items.map((it) => (
            <article key={it.title} data-reveal="card" className="rounded-2xl frosted-glass p-6 lg:p-8">
              <h3 className="font-headline font-medium text-2xl lg:text-3xl text-heading mb-3">{it.title}</h3>
              <p className="font-body font-light text-base lg:text-[17px] leading-[1.7] text-body">{it.text}</p>
            </article>
          ))}
        </div>
        <ul className="mt-6 flex flex-wrap gap-3">
          {s.rules.map((r) => (
            <li key={r} data-reveal="card" className="px-4 py-2 rounded-full border border-violet/25 bg-violet/10 font-body text-sm text-heading">{r}</li>
          ))}
        </ul>
        <div data-reveal="rise" className="mt-10 lg:mt-14">
          <h3 className="font-headline font-medium text-3xl lg:text-4xl text-heading mb-6">{s.proposalTitle}</h3>
          <ol className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-4 max-w-4xl">
            {s.proposal.map((p, i) => (
              <li key={p} className="flex items-start gap-4 font-body text-base lg:text-[17px] leading-[1.7] text-body">
                <span className="font-headline text-2xl text-gold w-7 shrink-0 leading-[1.4]">{i + 1}</span>
                <span className="pt-1">{p}</span>
              </li>
            ))}
          </ol>
          {s.proposalNote && <p className="mt-6 max-w-4xl font-body font-light text-[15px] leading-[1.7] text-body">{s.proposalNote}</p>}
        </div>
      </div>
    </section>
  )
}

export function PpJudging() {
  const s = c.judging
  const max = Math.max(...s.criteria.map((x) => x.weight))
  return (
    <section id="judging" className={`${secPad} bg-page/75`}>
      <GridBackground bottom glow />
      <div className={wrap}>
        <div className="mb-10 lg:mb-16"><SectionHeading tag={s.tag} before={s.before} gold={s.gold} after={s.after} sub={s.sub} /></div>
        <ul className="w-full max-w-4xl flex flex-col gap-3">
          {s.criteria.map((k) => (
            <li key={k.name} data-reveal="row" className="rounded-xl border border-violet/15 bg-[#120E22]/65 px-5 py-4 lg:px-6 lg:py-5">
              <div className="flex items-baseline justify-between gap-4">
                <span className="font-headline font-medium text-xl lg:text-2xl text-heading">
                  {k.name}
                  {k.note && <span className="block font-body font-light text-sm lg:text-base text-body mt-0.5">{k.note}</span>}
                </span>
                <span className="font-headline font-medium text-2xl lg:text-3xl text-gold shrink-0">
                  {k.weight}<span className="sr-only"> points</span>
                </span>
              </div>
              <div aria-hidden="true" className="mt-3 h-1.5 rounded-full bg-violet/15 overflow-hidden">
                <div className="h-full rounded-full bg-gradient-to-r from-[#9F7B34] to-[#F0DBA5]" style={{ width: `${(k.weight / max) * 100}%` }} />
              </div>
            </li>
          ))}
        </ul>
        <ul className="mt-6 lg:mt-8 flex flex-col gap-2 max-w-4xl">
          {s.notes.map((n) => (
            <li key={n} data-reveal="rise" className="font-body text-base lg:text-[17px] leading-[1.7] text-body border-l-2 border-gold/60 pl-4">{n}</li>
          ))}
        </ul>
      </div>
    </section>
  )
}

export function PpPrizes() {
  const s = c.prizes
  return (
    <section id="prizes" className={`${secPad} bg-violet-band`}>
      <GridBackground top bottom />
      <div className={wrap}>
        <div className="mb-10 lg:mb-16"><SectionHeading tag={s.tag} before={s.before} gold={s.gold} after={s.after} /></div>
        <dl className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6 max-w-4xl">
          {s.cards.map((k) => (
            <div key={k.label} data-reveal="card" className="flex flex-col-reverse items-start rounded-2xl frosted-glass px-6 py-8 lg:px-8">
              <dt className="font-body text-xs font-medium uppercase tracking-[0.16em] text-gold mt-3">{k.label}</dt>
              <dd className="font-headline font-medium text-4xl lg:text-5xl text-heading leading-tight">{k.value}</dd>
            </div>
          ))}
        </dl>
        <ul className="mt-8 flex flex-col gap-3 max-w-[70ch]">
          {s.notes.map((n) => (
            <li key={n} data-reveal="card" className="flex items-start gap-3 font-body text-base lg:text-[17px] leading-[1.7] text-body">
              <Check />
              <span>{n}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

// Closing banner: the form itself lives on /pitch-perfect/register.
export function PpCta() {
  const s = c.cta
  return (
    <section id="register" className={`${secPad} bg-page/75`}>
      <GridBackground bottom bottomH="h-[480px]" glow />
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 md:px-16 flex flex-col items-center relative z-10">
        <div className="mb-8 lg:mb-10"><SectionHeading align="center" tag={s.tag} before={s.before} gold={s.gold} after={s.after} sub={s.note} /></div>
        <div data-reveal="rise" className="flex flex-wrap items-center justify-center gap-3 sm:gap-6">
          <Button href={c.registerCta.href} disabled={c.registerCta.disabled}>{c.registerCta.label}</Button>
          {c.booklet.show && (
            <Button href={c.booklet.href} variant="ghost" target="_blank" rel="noopener noreferrer">{c.booklet.label}</Button>
          )}
        </div>
      </div>
    </section>
  )
}

export function PpHelp() {
  const s = c.help
  const people = contacts.filter((p) => s.roles.includes(p.role))
  return (
    <section id="help" className="w-full py-16 lg:py-[120px] bg-violet-band text-heading relative overflow-hidden">
      <GridBackground top />
      <div className="max-w-[1100px] mx-auto px-5 sm:px-8 flex flex-col items-center relative z-10">
        <div className="mb-10 lg:mb-14"><SectionHeading align="center" size="md" tag={s.tag} before={s.before} gold={s.gold} after={s.after} sub={s.sub} /></div>
        <div className="w-full flex flex-wrap justify-center gap-6 md:gap-8">
          {people.map((p) => (
            <article key={p.tel} data-reveal="card" className="w-full md:w-[calc(50%-1rem)] max-w-md flex flex-col items-center text-center rounded-2xl border border-violet/20 bg-surface/70 px-6 py-8">
              <span className="font-body text-xs font-medium uppercase tracking-[0.16em] text-gold">{p.role}</span>
              <h3 className="font-headline font-medium text-2xl sm:text-3xl text-heading mt-1 mb-5">{p.name}</h3>
              <CallPill person={p} />
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
