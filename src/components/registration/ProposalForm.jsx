import { useEffect, useRef, useState } from 'react'
import { ppSubmitPage as t, ppForm, ppPage, submissionsCloseAt } from '../../content/pitchperfect.js'
import { validateProposalSubmit } from '../../lib/validation.js'
import { turnstileSiteKey } from '../../lib/turnstile.js'
import { proposalStartRequest, proposalCompleteRequest, putFile, looksLikePdf, formatBytes } from '../../lib/ppRegister.js'
import { DownloadLine } from '../ui/Downloads.jsx'
import TurnstileWidget from './TurnstileWidget.jsx'
import { Field, TextInput, FileBox, fieldId, labelCls } from './Fields.jsx'
import { ClosedPanel, FailPanel, HelpNumbers, WhatsAppBox } from './Panels.jsx'

const CLOSES_MS = Date.parse(submissionsCloseAt)
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const submitCls =
  'inline-flex items-center justify-center rounded-full min-h-12 w-full sm:w-auto px-10 py-4 font-body text-sm font-semibold tracking-[0.05em] bg-cta text-page transition-all duration-200 hover:scale-105 hover:bg-[#ffaa3b] active:scale-[0.98] shadow-[0_0_32px_rgba(245,154,31,0.35)]'
const ghostBtn =
  'inline-flex items-center justify-center rounded-full min-h-11 px-5 py-2.5 font-body text-sm tracking-[0.05em] border border-violet/40 text-heading transition-all duration-200 hover:border-gold'

function useClosedClock() {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 15000)
    return () => clearInterval(timer)
  }, [])
  return Number.isFinite(CLOSES_MS) && now > CLOSES_MS
}

// The proposal page form: team ID + secret code + one PDF. The code is only ever sent in the request body (never in a
// URL), is not stored by the page, and is cleared from the screen as soon as the upload starts.
export default function ProposalForm() {
  const [teamId, setTeamId] = useState('')
  const [code, setCode] = useState('')
  const [file, setFile] = useState(null) // { file, ok }
  const [honey, setHoney] = useState('')
  const [touched, setTouched] = useState({})
  const [submitted, setSubmitted] = useState(false)
  const [serverErrors, setServerErrors] = useState({})
  const [notice, setNotice] = useState('')
  const [tsToken, setTsToken] = useState('')
  const [tsReset, setTsReset] = useState(0)
  const [tsFailed, setTsFailed] = useState(false)
  const [tsError, setTsError] = useState('')
  const [phase, setPhase] = useState('form') // form | checking | uploading | confirming | paused | success | final
  const [progress, setProgress] = useState(0)
  const [pause, setPause] = useState('')
  const [finalState, setFinalState] = useState(null)
  const closed = useClosedClock()
  const busy = useRef(false)
  const job = useRef(null) // { token, url, file }
  const ctl = useRef(null)
  const headRef = useRef(null)

  useEffect(() => () => ctl.current?.abort(), [])
  useEffect(() => {
    if (phase !== 'form') headRef.current?.focus({ preventScroll: true })
  }, [phase])
  const inFlight = ['checking', 'uploading', 'confirming', 'paused'].includes(phase)
  useEffect(() => {
    if (!inFlight) return undefined
    const warn = (e) => { e.preventDefault(); e.returnValue = '' }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [inFlight])

  const payload = { teamId, code, proposal: file ? { name: file.file.name, size: file.file.size } : null }
  const rule = validateProposalSubmit(payload).errors
  const problem = (key) => (key === 'proposal' && file && !file.ok ? ppForm.proposal.bad : rule[key] || '')
  const errFor = (key) => ((submitted || touched[key]) && problem(key)) || serverErrors[key] || ''
  const touch = (key) => setTouched((o) => (o[key] ? o : { ...o, [key]: true }))
  const clearServer = (key) => setServerErrors((o) => { if (!o[key]) return o; const c = { ...o }; delete c[key]; return c })

  function backToForm(text, fields) {
    busy.current = false
    setNotice(text || '')
    if (fields) { setServerErrors(fields); setSubmitted(true) }
    setTsToken('')
    setTsFailed(false)
    setTsReset((k) => k + 1)
    setPhase('form')
  }

  async function finish() {
    const j = job.current
    if (!j) return
    setPhase('confirming')
    let res = null
    for (let attempt = 0; attempt < 4; attempt++) {
      res = await proposalCompleteRequest(j.token)
      const transient = res.network || res.status === 429 || res.status === 502
      if (!transient || attempt === 3) break
      await sleep(1000 * 2 ** attempt)
    }
    const body = (res && res.json) || {}
    if (res.status === 200 && body.ok === true) {
      busy.current = false
      job.current = null
      setPhase('success')
      return
    }
    if (body.code === 'closed') {
      busy.current = false
      setFinalState({ title: t.closedTitle, message: t.closedNote })
      return setPhase('final')
    }
    if (body.code === 'invalid' || body.code === 'forbidden') return backToForm(t.msg.restart)
    setPause(body.code === 'incomplete' ? t.msg.notConfirmed : t.msg.error)
    setPhase('paused')
  }

  async function upload() {
    const j = job.current
    if (!j) return
    const control = new AbortController()
    ctl.current = control
    setPause('')
    setPhase('uploading')
    setProgress(0)
    const r = await putFile(j.url, j.file, 'application/pdf', { signal: control.signal, onProgress: (l) => setProgress(Math.min(100, Math.floor((l / j.file.size) * 100))) })
    if (r.aborted) return
    if (r.outcome === 'failed') {
      if (r.restart) return backToForm(t.msg.restart)
      setPause(t.msg.interrupted)
      return setPhase('paused')
    }
    await finish()
  }

  function onRetry() {
    const j = job.current
    if (!j || Date.now() > j.expiresAt - 60000) return backToForm(t.msg.restart)
    upload()
  }

  async function onSubmit(e) {
    e.preventDefault()
    if (busy.current) return
    setSubmitted(true)
    setNotice('')
    const first = ['teamId', 'code', 'proposal'].find((k) => problem(k))
    if (first) {
      document.getElementById(fieldId(first))?.focus()
      return
    }
    if (!turnstileSiteKey || tsFailed) return setTsError(!turnstileSiteKey ? ppForm.security.unavailable : ppForm.security.failed)
    if (!tsToken) return setTsError(ppForm.security.needed)
    setTsError('')
    busy.current = true
    setPhase('checking')
    const res = await proposalStartRequest({ ...payload, turnstileToken: tsToken, website: honey })
    setTsToken('')
    setTsReset((k) => k + 1)
    const body = res.json || {}
    if (res.network) return backToForm(t.msg.network)
    if (res.status === 200 && body.ok === true && typeof body.token === 'string' && typeof body.url === 'string') {
      job.current = { token: body.token, url: body.url, file: file.file, expiresAt: Number(body.expiresAt) || Date.now() + 100 * 60000 }
      setCode('') // the code is no longer needed on screen
      return upload()
    }
    switch (body.code) {
      case 'invalid': return backToForm(ppForm.msg.invalid, body.fields && typeof body.fields === 'object' ? body.fields : {})
      case 'denied': return backToForm(t.msg.denied)
      case 'bot': return backToForm(t.msg.bot)
      case 'busy': return backToForm(t.msg.busy)
      case 'closed':
        busy.current = false
        setFinalState({ title: t.closedTitle, message: t.closedNote })
        return setPhase('final')
      default: return backToForm(t.msg.error)
    }
  }

  if (phase === 'success') {
    return (
      <div className="fade-in-fast text-center py-4">
        <span className="font-body text-xs font-medium uppercase tracking-[0.16em] text-gold">{ppForm.success.tag}</span>
        <h3 ref={headRef} tabIndex={-1} className="font-headline font-medium text-3xl sm:text-5xl text-heading mt-2 outline-none">{t.successTitle}</h3>
        <p className="font-body font-light text-base leading-[1.7] text-body mt-4 max-w-[48ch] mx-auto">{t.successNote}</p>
        <div className="mt-6">
          <button type="button" className={ghostBtn} onClick={() => { setFile(null); setTeamId(''); setCode(''); setSubmitted(false); setTouched({}); setServerErrors({}); setNotice(''); setPhase('form') }}>{t.another}</button>
        </div>
        <div className="mt-8 flex justify-center"><WhatsAppBox compact /></div>
        <HelpNumbers />
      </div>
    )
  }
  if (phase === 'final' && finalState) return <FailPanel title={finalState.title} message={finalState.message} />
  if (phase !== 'form') {
    const paused = phase === 'paused'
    const status = phase === 'checking' ? t.checking : phase === 'confirming' ? t.confirming : `${t.uploading} (${file ? formatBytes(file.file.size) : ''})`
    return (
      <div className="py-2">
        <h3 ref={headRef} tabIndex={-1} className="font-headline font-medium text-3xl sm:text-4xl text-heading text-center outline-none">{t.uploading}</h3>
        <p className="font-body text-sm text-gold text-center mt-3">{t.warn}</p>
        {paused ? (
          <div role="alert" className="mt-6 rounded-2xl border border-[#ff9b9b]/40 bg-[#ff9b9b]/5 p-5 text-center">
            <p className="font-body text-base leading-[1.7] text-heading">{pause}</p>
            <div className="mt-5"><button type="button" onClick={onRetry} className={submitCls}>{t.retry}</button></div>
            <HelpNumbers />
          </div>
        ) : (
          <div className="mt-6">
            <div role="progressbar" aria-label="Upload progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={phase === 'uploading' ? progress : undefined} className="h-3 w-full rounded-full bg-[#090615] border border-violet/25 overflow-hidden">
              <div className={`h-full rounded-full bg-[linear-gradient(90deg,#7B5CFA,#C9A55C)] ${phase === 'uploading' ? '' : 'animate-pulse'}`} style={{ width: phase === 'uploading' ? `${progress}%` : '100%', transition: 'width 0.3s linear' }} />
            </div>
            <p role="status" className="font-body text-sm text-heading text-center mt-3">{status}</p>
          </div>
        )}
      </div>
    )
  }
  if (closed) return <ClosedPanel title={t.closedTitle} note={t.closedNote} />

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-8" aria-label="Submit or replace your proposal">
      <p className="font-body font-light text-base leading-[1.7] text-body">{t.intro}</p>
      {notice && (
        <div role="alert" className="rounded-xl border border-[#ff9b9b]/40 bg-[#ff9b9b]/5 px-5 py-4 font-body text-[15px] leading-[1.6] text-heading">
          {notice}
        </div>
      )}
      <div className="grid gap-5 md:grid-cols-2">
        <Field id={fieldId('teamId')} label={t.teamId.label} error={errFor('teamId')}>
          <TextInput id={fieldId('teamId')} name="teamId" value={teamId} error={errFor('teamId')} maxLength={20} autoComplete="off" autoCapitalize="characters" spellCheck={false}
            placeholder={t.teamId.placeholder} aria-required="true"
            onChange={(e) => { setTeamId(e.target.value); clearServer('teamId') }} onBlur={() => touch('teamId')} />
        </Field>
        <Field id={fieldId('code')} label={t.code.label} error={errFor('code')} hint={t.code.hint}>
          <TextInput id={fieldId('code')} name="code" value={code} error={errFor('code')} maxLength={20} autoComplete="off" autoCapitalize="characters" spellCheck={false}
            placeholder={t.code.placeholder} aria-required="true"
            onChange={(e) => { setCode(e.target.value); clearServer('code') }} onBlur={() => touch('code')} />
        </Field>
      </div>
      <DownloadLine text={t.templateLine} files={[ppPage.template]} className="-mb-4" />
      <Field id={fieldId('proposal')} label={t.proposal.label} error={errFor('proposal')} hint={t.proposal.hint}>
        <FileBox id={fieldId('proposal')} error={errFor('proposal')} accept=".pdf,application/pdf" file={file && file.file} chooseText={ppForm.choose} changeText={ppForm.change}
          onPick={async (f) => { setFile({ file: f, ok: await looksLikePdf(f) }); touch('proposal'); clearServer('proposal') }} />
      </Field>

      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>Website<input type="text" name="website" tabIndex={-1} autoComplete="off" value={honey} onChange={(e) => setHoney(e.target.value)} /></label>
      </div>

      <div className="flex flex-col gap-3 items-center">
        <span className={labelCls}>{ppForm.security.label}</span>
        {turnstileSiteKey ? (
          <TurnstileWidget resetKey={tsReset} onToken={(v) => { setTsToken(v); if (v) setTsError('') }} onFail={() => setTsFailed(true)} />
        ) : (
          <p className="font-body text-sm text-[#ff9b9b]">{ppForm.security.unavailable}</p>
        )}
        {tsError && <p role="alert" className="font-body text-sm text-[#ff9b9b] text-center">{tsError}</p>}
      </div>
      {submitted && ['teamId', 'code', 'proposal'].some((k) => problem(k)) && (
        <p role="alert" className="font-body text-sm text-[#ff9b9b] text-center">{ppForm.fixErrors}</p>
      )}
      <div className="flex justify-center"><button type="submit" className={submitCls}>{t.submit}</button></div>
    </form>
  )
}
