import { useEffect, useRef, useState } from 'react'
import { ppForm as t, ppPage, ppWhatsApp } from '../../content/pitchperfect.js'
import { whatsappGroupUrl } from '../../content/event.js'
import { contacts } from '../../content/contacts.js'
import CallPill from '../ui/CallPill.jsx'
import { copyText, formatBytes } from '../../lib/ppRegister.js'

const btnCls =
  'inline-flex items-center justify-center rounded-full min-h-12 px-7 py-3 font-body text-sm font-semibold tracking-[0.05em] bg-cta text-page transition-all duration-200 hover:bg-[#ffaa3b] active:scale-[0.98] shadow-[0_0_24px_rgba(245,154,31,0.3)]'
const ghostCls =
  'inline-flex items-center justify-center rounded-full min-h-12 px-6 py-3 font-body text-sm tracking-[0.05em] border border-violet/40 text-heading transition-all duration-200 hover:border-gold'

// Program Co-Lead phone numbers (read from contacts.js, so numbers live in one place).
export function HelpNumbers() {
  const people = contacts.filter((p) => ppPage.help.roles.includes(p.role))
  return (
    <div className="mt-6 flex flex-col items-center gap-3">
      <p className="font-body text-sm text-body">{t.help}</p>
      <div className="flex flex-col sm:flex-row flex-wrap items-center justify-center gap-3">
        {people.map((p) => (
          <div key={p.tel} className="flex flex-col items-center gap-1.5">
            <span className="font-body text-xs uppercase tracking-[0.14em] text-gold">{p.name}</span>
            <CallPill person={p} />
          </div>
        ))}
      </div>
    </div>
  )
}

// Moves focus to the panel heading when a new panel appears (keyboard and screen reader users).
function usePanelFocus() {
  const ref = useRef(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    el.focus({ preventScroll: true })
    el.scrollIntoView({ block: 'center', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }, [])
  return ref
}

export function ClosedPanel({ title, note }) {
  const ref = usePanelFocus()
  return (
    <div className="text-center py-4">
      <h3 ref={ref} tabIndex={-1} className="font-headline font-medium text-3xl sm:text-4xl text-heading outline-none">{title}</h3>
      <p className="font-body font-light text-base leading-[1.7] text-body mt-3 max-w-[46ch] mx-auto">{note}</p>
      <HelpNumbers />
    </div>
  )
}

// A final failure (or a pause that needs a decision): what happened + numbers to call.
export function FailPanel({ title, message, actions }) {
  const ref = usePanelFocus()
  return (
    <div role="alert" className="text-center py-4">
      <h3 ref={ref} tabIndex={-1} className="font-headline font-medium text-3xl sm:text-4xl text-heading outline-none">{title}</h3>
      <p className="font-body font-light text-base leading-[1.7] text-body mt-3 max-w-[52ch] mx-auto">{message}</p>
      {actions && <div className="mt-6 flex flex-wrap items-center justify-center gap-3">{actions}</div>}
      <HelpNumbers />
    </div>
  )
}

const svg = { width: 20, height: 20, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true', className: 'shrink-0' }
const TickIcon = ({ size = 20 }) => <svg {...svg} width={size} height={size}><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
const CopyIcon = () => <svg {...svg} width="18" height="18"><rect x="9" y="9" width="11" height="11" rx="2" /><path d="M5 15V6a2 2 0 0 1 2-2h8" /></svg>
const WarnIcon = () => <svg {...svg} className="shrink-0 text-cta"><path d="M12 3.5l9.5 16.5h-19L12 3.5z" /><path d="M12 10v4.5M12 17.5h.01" /></svg>
const ArrowIcon = () => <svg {...svg} width="18" height="18"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
const bold = (parts) => <>{parts[0]}<strong className="font-semibold text-heading">{parts[1]}</strong>{parts[2]}</>

const outlineBtn =
  'inline-flex items-center justify-center gap-2 rounded-full min-h-12 px-6 py-3 font-body text-sm font-medium tracking-[0.05em] border-2 border-gold/70 text-heading transition-all duration-200 hover:border-gold hover:bg-gold/10 active:scale-[0.98]'
const goldBtn =
  'inline-flex items-center justify-center gap-2 rounded-full min-h-14 w-full sm:w-auto px-8 py-4 font-body text-base font-semibold tracking-[0.04em] bg-gold text-page transition-all duration-200 hover:bg-[#d8b66d] hover:scale-[1.03] active:scale-[0.98] shadow-[0_0_28px_rgba(201,165,92,0.35)]'

const WhatsAppIcon = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="shrink-0">
    <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.9 9.9 0 0 0 4.74 1.21c5.46 0 9.91-4.45 9.91-9.91S17.5 2 12.04 2zm0 18.15c-1.48 0-2.93-.4-4.2-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.2 8.2 0 0 1-1.26-4.38c0-4.54 3.7-8.23 8.25-8.23 4.54 0 8.23 3.69 8.23 8.23s-3.69 8.24-8.23 8.24zm4.52-6.16c-.25-.12-1.47-.72-1.69-.81-.23-.08-.39-.12-.56.12-.17.25-.64.81-.78.97-.14.17-.29.19-.54.06-.25-.12-1.05-.39-1.99-1.23-.74-.66-1.23-1.47-1.38-1.72-.14-.25-.02-.38.11-.51.11-.11.25-.29.37-.43.12-.14.17-.25.25-.41.08-.17.04-.31-.02-.43-.06-.12-.56-1.34-.76-1.84-.2-.48-.41-.42-.56-.43h-.48c-.17 0-.43.06-.66.31-.22.25-.86.85-.86 2.07 0 1.22.89 2.4 1.01 2.56.12.17 1.75 2.67 4.23 3.74.59.26 1.05.41 1.41.52.59.19 1.13.16 1.56.1.48-.07 1.47-.6 1.67-1.18.21-.58.21-1.07.14-1.18-.06-.1-.22-.16-.47-.28z" />
  </svg>
)

// "Join our official WhatsApp group" box (success screens). Outlined button only, so it never competes with the gold button.
export function WhatsAppBox({ compact = false }) {
  const w = ppWhatsApp
  return (
    <div
      data-testid="whatsapp-box"
      className={`relative w-full max-w-[34rem] overflow-hidden rounded-2xl border border-[#25D366]/35 bg-[linear-gradient(135deg,rgba(37,211,102,0.10),rgba(123,92,250,0.07)_60%,rgba(13,10,28,0.6))] shadow-[0_0_36px_rgba(37,211,102,0.12)] flex flex-col items-center text-center ${compact ? 'p-5 gap-3' : 'p-6 sm:p-7 gap-4'}`}
    >
      <span aria-hidden="true" className="pointer-events-none absolute -top-16 -right-16 h-40 w-40 rounded-full bg-[#25D366]/15 blur-3xl" />
      <span className={`relative inline-flex items-center justify-center rounded-full border border-[#25D366]/50 bg-[#25D366]/15 text-[#25D366] shadow-[0_0_22px_rgba(37,211,102,0.3)] ${compact ? 'h-11 w-11' : 'h-14 w-14'}`}>
        <WhatsAppIcon size={compact ? 24 : 30} />
      </span>
      <div className="relative">
        <h4 className={`font-headline font-medium text-heading ${compact ? 'text-xl' : 'text-2xl sm:text-3xl'}`}>{w.title}</h4>
        <p className={`font-body font-light leading-[1.65] text-body mt-2 max-w-[42ch] mx-auto ${compact ? 'text-sm' : 'text-[15px]'}`}>{w.text}</p>
      </div>
      <a
        href={whatsappGroupUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="relative inline-flex items-center justify-center gap-2.5 rounded-full min-h-12 px-7 py-3 font-body text-sm font-semibold tracking-[0.05em] border-2 border-[#25D366]/70 text-heading transition-all duration-200 hover:border-[#25D366] hover:bg-[#25D366]/10 hover:shadow-[0_0_24px_rgba(37,211,102,0.3)] active:scale-[0.98]"
      >
        <span className="text-[#25D366]"><WhatsAppIcon size={20} /></span>{w.button}
        <ArrowIcon />
      </a>
    </div>
  )
}

// Copy button: outlined, shows "Copied" for 2 seconds and tells screen readers.
function CopyButton({ text, label, copiedLabel, icon }) {
  const [done, setDone] = useState(false)
  useEffect(() => {
    if (!done) return undefined
    const timer = setTimeout(() => setDone(false), 2000)
    return () => clearTimeout(timer)
  }, [done])
  return (
    <>
      <button type="button" onClick={async () => setDone(await copyText(text))} className={outlineBtn}>
        {done ? <TickIcon size={18} /> : icon}
        {done ? copiedLabel : label}
      </button>
      <span role="status" className="sr-only">{done ? copiedLabel : ''}</span>
    </>
  )
}

export function SuccessPanel({ id, code, proposal, chosen }) {
  const ref = usePanelFocus()
  const s = t.success
  const c = t.successCode
  const submitted = proposal === 'submitted'
  return (
    <div className="fade-in-fast flex flex-col items-center text-center py-2 gap-6 sm:gap-8">
      <div>
        <span className="inline-flex items-center gap-2 font-body text-xs font-medium uppercase tracking-[0.16em] text-gold">
          <TickIcon size={16} />{s.tag}
        </span>
        <h3 ref={ref} tabIndex={-1} className="font-headline font-medium text-3xl sm:text-5xl text-heading mt-3 outline-none">{s.title}</h3>
      </div>

      <div>
        <p className="font-body text-xs uppercase tracking-[0.14em] text-body">{s.idLabel}</p>
        <p data-testid="team-id" className="gold-gradient font-headline font-semibold text-5xl sm:text-7xl tracking-wide mt-2 select-all">{id}</p>
        <div className="mt-4 flex justify-center"><CopyButton text={id} label={s.copy} copiedLabel={s.copied} icon={<CopyIcon />} /></div>
      </div>

      {code ? (
        <div className="w-full max-w-[34rem] rounded-2xl border-[3px] border-gold bg-[#0A1030] p-5 sm:p-7 shadow-[0_0_48px_rgba(201,165,92,0.28)]">
          <p className="inline-flex items-center justify-center gap-2 font-body text-sm font-medium uppercase tracking-[0.14em] text-gold">
            <WarnIcon />{c.idLabel}
          </p>
          <p data-testid="secret-code" className="font-mono font-bold text-[1.45rem] min-[400px]:text-3xl sm:text-5xl tracking-[0.05em] sm:tracking-[0.08em] whitespace-nowrap text-heading mt-3 select-all">{code}</p>
          <div className="mt-4 flex justify-center"><CopyButton text={code} label={c.copy} copiedLabel={s.copied} icon={<CopyIcon />} /></div>
          <p className="font-body font-bold text-lg text-heading mt-5">{c.shot}</p>
          <p className="font-body text-[15px] leading-[1.6] text-body mt-1">{c.warn}</p>
        </div>
      ) : (
        <p className="w-full max-w-[34rem] font-body text-[15px] leading-[1.6] text-heading rounded-2xl border border-violet/25 bg-violet/5 p-5">{c.gone}</p>
      )}

      {submitted ? (
        <div data-testid="proposal-note" className="w-full max-w-[34rem] rounded-2xl border border-violet/25 bg-violet/5 p-5 sm:p-6 flex flex-col items-center">
          <span className="text-gold"><TickIcon size={28} /></span>
          <h4 className="font-headline font-medium text-2xl text-heading mt-2">{c.received.title}</h4>
          <p className="font-body text-[15px] leading-[1.6] text-body mt-2">{bold(c.received.text)}</p>
          <a href="/pitch-perfect/submit" className={`${outlineBtn} mt-4`}>{c.received.button}<ArrowIcon /></a>
        </div>
      ) : (
        <div data-testid="proposal-note" className="w-full max-w-[34rem] rounded-2xl border border-gold/40 bg-gold/5 p-5 sm:p-6 flex flex-col items-center">
          <span className="font-body text-xs font-medium uppercase tracking-[0.16em] text-gold">{c.next.tag}</span>
          <h4 className="font-headline font-medium text-2xl sm:text-3xl text-heading mt-1">{c.next.title}</h4>
          <p className="font-body text-[15px] leading-[1.6] text-body mt-2">{bold(chosen ? c.next.failed : c.next.none)}</p>
          <a href="/pitch-perfect/submit" className={`${goldBtn} mt-5`}>{c.next.button}<ArrowIcon /></a>
          <p className="font-body text-xs text-body/80 mt-3">{c.next.note}</p>
        </div>
      )}

      <WhatsAppBox />

      <div className="w-full max-w-[34rem] text-left rounded-2xl border border-violet/20 bg-violet/5 p-5">
        <h4 className="font-body text-xs font-medium uppercase tracking-[0.14em] text-gold mb-3">{s.rulesTitle}</h4>
        <ul className="flex flex-col gap-2 list-disc pl-5 marker:text-gold font-body font-light text-[15px] leading-[1.6] text-body">
          {s.remember.map((r) => <li key={r}>{r}</li>)}
        </ul>
      </div>
      <HelpNumbers />
    </div>
  )
}

// Progress while starting, uploading or confirming. `paused` replaces the bar with a message and a Retry button.
export function UploadPanel({ phase, progress, message, onRetry, retryLabel }) {
  const ref = usePanelFocus()
  const pct = progress.total ? Math.min(100, Math.floor((progress.loaded / progress.total) * 100)) : 0
  const paused = phase === 'paused'
  let status = ''
  if (phase === 'starting') status = t.upload.starting
  else if (phase === 'completing') status = t.upload.completing
  else if (!paused) status = progress.label
  return (
    <div className="py-2">
      <h3 ref={ref} tabIndex={-1} className="font-headline font-medium text-3xl sm:text-4xl text-heading text-center outline-none">{t.upload.heading}</h3>
      <p className="font-body text-sm text-gold text-center mt-3">{t.upload.warn}</p>

      {paused ? (
        <div role="alert" className="mt-6 rounded-2xl border border-[#ff9b9b]/40 bg-[#ff9b9b]/5 p-5 text-center">
          <p className="font-body text-base leading-[1.7] text-heading">{message}</p>
          <div className="mt-5"><button type="button" onClick={onRetry} className={btnCls}>{retryLabel}</button></div>
          <HelpNumbers />
        </div>
      ) : (
        <div className="mt-6">
          <div
            role="progressbar"
            aria-label="Upload progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={phase === 'uploading' ? pct : undefined}
            className="h-3 w-full rounded-full bg-[#090615] border border-violet/25 overflow-hidden"
          >
            <div
              className={`h-full rounded-full bg-[linear-gradient(90deg,#7B5CFA,#C9A55C)] ${phase === 'uploading' ? '' : 'animate-pulse'}`}
              style={{ width: phase === 'uploading' ? `${pct}%` : '100%', transition: 'width 0.3s linear' }}
            />
          </div>
          <p role="status" className="font-body text-sm text-heading text-center mt-3">{status}</p>
          {phase === 'uploading' && (
            <p data-testid="progress-detail" className="font-body text-sm text-body text-center mt-1">
              {pct}% &middot; {formatBytes(progress.loaded)} of {formatBytes(progress.total)}
              {progress.eta ? ` · ${progress.eta}` : ''}
            </p>
          )}
        </div>
      )}
    </div>
  )
}
