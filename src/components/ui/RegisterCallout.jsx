import { ppCallout as k, ppPage, registrationOpen } from '../../content/pitchperfect.js'
import { whatsappGroupUrl } from '../../content/event.js'
import { contacts } from '../../content/contacts.js'
import Button from './Button.jsx'
import WhatsAppIcon from './WhatsAppIcon.jsx'

const ico = { width: 20, height: 20, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true', className: 'shrink-0' }
const SparkIcon = () => <svg {...ico}><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z" /><path d="M18.5 16.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z" /></svg>
const TeamIcon = () => <svg {...ico}><circle cx="9" cy="8" r="3.2" /><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6" /><path d="M17 5v6M14 8h6" /></svg>
const PhoneIcon = () => <svg {...ico}><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z" /></svg>

const outlineLink =
  'inline-flex items-center justify-center gap-2.5 rounded-full min-h-12 px-6 py-3 font-body text-sm font-medium tracking-[0.05em] border-2 border-gold/70 text-heading transition-all duration-200 hover:border-gold hover:bg-gold/10 active:scale-[0.98]'

function Badge({ n, children }) {
  return (
    <div className="flex items-center gap-3">
      <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-gold/60 bg-gold/10 font-headline text-lg font-semibold text-gold">{n}</span>
      <span className="text-gold">{children}</span>
    </div>
  )
}

// Highlighted "register now, even without a proposal" block.
// full = /pitch-perfect (three steps side by side on desktop); compact = home page (one short line per step).
export default function RegisterCallout({ compact = false }) {
  const leads = contacts.filter((p) => ppPage.help.roles.includes(p.role))
  const [s1, s2, s3] = k.steps
  return (
    <div
      data-testid={compact ? 'register-callout-compact' : 'register-callout'}
      data-reveal="rise"
      className="relative overflow-hidden rounded-2xl border-2 border-gold/60 bg-[#0A1030] shadow-[0_0_48px_rgba(201,165,92,0.18)] p-6 sm:p-8 lg:p-10"
    >
      <div aria-hidden="true" className="pointer-events-none absolute -top-24 -left-24 h-64 w-64 rounded-full bg-gold/10 blur-3xl" />
      <div className="relative">
        <p className="inline-flex items-center gap-2 font-body text-xs font-medium uppercase tracking-[0.16em] text-gold"><SparkIcon />{k.tag}</p>
        <h2 className={`font-headline font-medium text-heading mt-2 ${compact ? 'text-3xl' : 'text-3xl sm:text-4xl lg:text-5xl'}`}>{k.title}</h2>

        {compact ? (
          <ol className="mt-5 flex flex-col gap-3">
            {k.compactLines.map((line, i) => (
              <li key={line} className="flex items-center gap-3 font-body text-base text-body">
                <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-gold/60 bg-gold/10 font-headline text-sm font-semibold text-gold">{i + 1}</span>
                {line}
              </li>
            ))}
          </ol>
        ) : (
          <ol className="mt-6 lg:mt-8 grid grid-cols-1 md:grid-cols-3 gap-4 lg:gap-6">
            <li className="flex flex-col gap-3 rounded-xl border border-violet/25 bg-black/20 p-5">
              <Badge n={1}><TeamIcon /></Badge>
              <h3 className="font-headline font-medium text-2xl text-heading">{s1.title}</h3>
              {registrationOpen && <p className="font-body font-light text-[15px] leading-[1.65] text-body">{s1.text}</p>}
            </li>
            <li className="flex flex-col gap-3 rounded-xl border border-violet/25 bg-black/20 p-5">
              <Badge n={2}><span className="text-[#25D366]"><WhatsAppIcon /></span></Badge>
              <h3 className="font-headline font-medium text-2xl text-heading">{s2.title}</h3>
              <p className="font-body font-light text-[15px] leading-[1.65] text-body">{s2.text}</p>
              <a href={whatsappGroupUrl} target="_blank" rel="noopener noreferrer" className={`${outlineLink} mt-auto self-start`}>
                <span className="text-[#25D366]"><WhatsAppIcon /></span>{s2.button}
              </a>
            </li>
            <li className="flex flex-col gap-3 rounded-xl border border-violet/25 bg-black/20 p-5">
              <Badge n={3}><PhoneIcon /></Badge>
              <h3 className="font-headline font-medium text-2xl text-heading">{s3.title}</h3>
              <p className="font-body font-light text-[15px] leading-[1.65] text-body">{s3.text}</p>
              <ul className="mt-auto flex flex-col gap-2">
                {leads.map((p) => (
                  <li key={p.tel} className="font-body text-[15px] text-body">
                    <span className="block text-xs uppercase tracking-[0.14em] text-gold">{p.name}</span>
                    <a href={`tel:${p.tel}`} aria-label={`Call ${p.name}, ${p.role}`} className="text-heading underline underline-offset-4 decoration-gold/40 hover:decoration-gold transition-colors">{p.phone}</a>
                  </li>
                ))}
              </ul>
            </li>
          </ol>
        )}

        {registrationOpen && (
          <div className={`mt-6 lg:mt-8 flex ${compact ? 'justify-start' : 'justify-center'}`}>
            <Button href={ppPage.registerCta.href} variant="small">{k.button}</Button>
          </div>
        )}
      </div>
    </div>
  )
}
