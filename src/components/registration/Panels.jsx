import { useEffect, useRef, useState } from 'react'
import { ppForm as t, ppPage, registrationRules } from '../../content/pitchperfect.js'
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

export function SuccessPanel({ id, code, proposal, chosen }) {
  const ref = usePanelFocus()
  const [copied, setCopied] = useState('')
  useEffect(() => {
    if (!copied) return undefined
    const timer = setTimeout(() => setCopied(''), 2500)
    return () => clearTimeout(timer)
  }, [copied])
  const s = t.success
  const c = t.successCode
  const proposalNote = proposal === 'submitted' ? c.received : chosen ? c.missingChosen : c.missingNone
  return (
    <div className="fade-in-fast text-center py-4">
      <span className="font-body text-xs font-medium uppercase tracking-[0.16em] text-gold">{s.tag}</span>
      <h3 ref={ref} tabIndex={-1} className="font-headline font-medium text-3xl sm:text-5xl text-heading mt-2 outline-none">{s.title}</h3>
      <p className="font-body text-xs uppercase tracking-[0.14em] text-body mt-8">{s.idLabel}</p>
      <p
        data-testid="team-id"
        className="gold-gradient font-headline font-semibold text-5xl sm:text-7xl tracking-wide mt-2 select-all"
      >
        {id}
      </p>
      <div className="mt-5 flex items-center justify-center gap-3">
        <button type="button" onClick={async () => setCopied((await copyText(id)) ? 'id' : '')} className={ghostCls}>
          {s.copy}
        </button>
        <span role="status" className="font-body text-sm text-gold min-w-16 text-left">{copied === 'id' ? s.copied : ''}</span>
      </div>

      {code ? (
        <div className="mt-8 max-w-[52ch] mx-auto rounded-2xl border border-gold/40 bg-gold/5 p-5">
          <p className="font-body text-xs uppercase tracking-[0.14em] text-gold">{c.idLabel}</p>
          <p data-testid="secret-code" className="font-mono font-semibold text-3xl sm:text-4xl tracking-[0.12em] text-heading mt-2 select-all break-all">{code}</p>
          <p className="font-body font-medium text-[15px] leading-[1.6] text-heading mt-3">{c.warn}</p>
          <div className="mt-4 flex items-center justify-center gap-3">
            <button type="button" onClick={async () => setCopied((await copyText(code)) ? 'code' : '')} className={ghostCls}>{c.copy}</button>
            <span role="status" className="font-body text-sm text-gold min-w-16 text-left">{copied === 'code' ? s.copied : ''}</span>
          </div>
        </div>
      ) : (
        <p className="mt-8 max-w-[52ch] mx-auto font-body text-[15px] leading-[1.6] text-heading rounded-2xl border border-violet/25 bg-violet/5 p-5">{c.gone}</p>
      )}

      <p className="font-body font-medium text-base sm:text-lg leading-[1.6] text-heading mt-8 max-w-[44ch] mx-auto">{s.shot}</p>

      <div className={`mt-6 max-w-[52ch] mx-auto rounded-2xl border p-5 ${proposal === 'submitted' ? 'border-violet/25 bg-violet/5' : 'border-gold/40 bg-gold/5'}`}>
        <p data-testid="proposal-note" className="font-body text-[15px] leading-[1.6] text-heading">{proposalNote}</p>
        <p className="font-body text-sm text-body mt-3">{c.linkNote}</p>
        <a href="/pitch-perfect/submit" className="inline-block mt-2 font-body text-sm text-gold underline underline-offset-4">{c.linkText}</a>
      </div>

      <div className="mt-6 max-w-[52ch] mx-auto text-left rounded-2xl border border-violet/20 bg-violet/5 p-5">
        <h4 className="font-body text-xs font-medium uppercase tracking-[0.14em] text-gold mb-3">{s.rulesTitle}</h4>
        <ul className="flex flex-col gap-2 list-disc pl-5 marker:text-gold font-body font-light text-[15px] leading-[1.6] text-body">
          {registrationRules.map((r) => <li key={r}>{r}</li>)}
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
