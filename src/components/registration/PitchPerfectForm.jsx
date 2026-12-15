import { useEffect, useMemo, useRef, useState } from 'react'
import { universities, OTHER_UNIVERSITY, universityText as ut } from '../../content/universities.js'
import { ppForm as t, ppPage, submissionsCloseAt, registrationRules } from '../../content/pitchperfect.js'
import { LIMITS, validateStart, PROTOTYPE_TYPES, PROTOTYPE_OTHER } from '../../lib/validation.js'
import { turnstileSiteKey } from '../../lib/turnstile.js'
import { startRequest, completeRequest, putFile, detectPhotoType, looksLikePdf, formatBytes, formatEta } from '../../lib/ppRegister.js'
import TurnstileWidget from './TurnstileWidget.jsx'
import { Field, TextInput, FileBox, fieldId, labelCls, inputCls } from './Fields.jsx'
import { UploadPanel, SuccessPanel, FailPanel, ClosedPanel, HelpNumbers } from './Panels.jsx'

const CLOSES_MS = Date.parse(submissionsCloseAt)
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const submitCls =
  'inline-flex items-center justify-center rounded-full min-h-12 w-full sm:w-auto px-10 py-4 font-body text-sm font-semibold tracking-[0.05em] bg-cta text-page transition-all duration-200 hover:scale-105 hover:bg-[#ffaa3b] active:scale-[0.98] shadow-[0_0_32px_rgba(245,154,31,0.35)]'
const ghostBtn =
  'inline-flex items-center justify-center rounded-full min-h-11 px-5 py-2.5 font-body text-sm tracking-[0.05em] border border-violet/40 text-heading transition-all duration-200 hover:border-gold disabled:opacity-40 disabled:hover:border-violet/40'
const FILE_ACCEPT_PHOTO = '.jpg,.jpeg,.png,image/jpeg,image/png'
const FILE_ACCEPT_PDF = '.pdf,application/pdf'
const MEMBER_FIELDS = ['name', 'university', 'whatsapp', 'email', 'photo']

let seq = 0
// uniChoice = what the drop-down shows (a listed name, OTHER_UNIVERSITY or ''); uniOther = the typed name for "Other".
const newMember = () => ({ id: ++seq, name: '', uniChoice: '', uniOther: '', whatsapp: '', email: '', photo: null, photoType: '' })

// True once the browser clock passes the deadline. The server is the real check; this only hides the form.
function useClosedClock() {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 15000)
    return () => clearInterval(timer)
  }, [])
  return Number.isFinite(CLOSES_MS) && now > CLOSES_MS
}

export default function PitchPerfectForm() {
  // ---- what the team typed and chose (kept for the whole session, so nothing is retyped after a failure)
  const [teamName, setTeamName] = useState('')
  const [projectTitle, setProjectTitle] = useState('')
  const [members, setMembers] = useState(() => [newMember()])
  const [proposal, setProposal] = useState(null) // { file, ok }
  const [consent, setConsent] = useState(false)
  const [prototype, setPrototype] = useState(false) // "we have a working prototype or MVP"
  const [prototypeType, setPrototypeType] = useState('')
  const [prototypeOther, setPrototypeOther] = useState('')
  const [honey, setHoney] = useState('')
  const [touched, setTouched] = useState({})
  const [submitted, setSubmitted] = useState(false)
  const [serverErrors, setServerErrors] = useState({})
  // ---- Turnstile
  const [tsToken, setTsToken] = useState('')
  const [tsReset, setTsReset] = useState(0)
  const [tsFailed, setTsFailed] = useState(false)
  const [tsError, setTsError] = useState('')
  // ---- flow
  const [phase, setPhase] = useState('form') // form | starting | uploading | completing | paused | success | final
  const [notice, setNotice] = useState('')
  const [noticeHelp, setNoticeHelp] = useState(false) // show the Program Co-Lead numbers under the notice
  const [pause, setPause] = useState(null) // { message, retryLabel }
  const [finalState, setFinalState] = useState(null) // { title, message, allowEdit }
  const [result, setResult] = useState('')
  const [progress, setProgress] = useState({ loaded: 0, total: 0, label: '', eta: null })
  const [focusId, setFocusId] = useState('')

  const closed = useClosedClock()
  const busy = useRef(false) // blocks a double submit
  const job = useRef(null) // { token, expiresAt, items:[{role,file,type,url,who,state}] }
  const ctl = useRef(null)
  const addBtn = useRef(null)

  useEffect(() => () => ctl.current?.abort(), [])

  // Warn before closing the tab while anything is in flight or waiting for a retry.
  const inFlight = ['starting', 'uploading', 'completing', 'paused'].includes(phase)
  useEffect(() => {
    if (!inFlight) return undefined
    const warn = (e) => {
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [inFlight])

  useEffect(() => {
    if (focusId) {
      document.getElementById(focusId)?.focus()
      setFocusId('')
    }
  }, [focusId])

  // ---------------------------------------------------------------- validation (shared with the server)
  const payload = useMemo(
    () => ({
      teamName,
      projectTitle,
      consent,
      prototype,
      prototypeType,
      prototypeOther,
      proposal: proposal ? { name: proposal.file.name, size: proposal.file.size } : null,
      members: members.map((m) => ({
        name: m.name,
        university: m.uniChoice === OTHER_UNIVERSITY ? m.uniOther : m.uniChoice,
        whatsapp: m.whatsapp,
        email: m.email,
        photo: m.photo ? { type: m.photoType, size: m.photo.size } : null,
      })),
    }),
    [teamName, projectTitle, consent, prototype, prototypeType, prototypeOther, proposal, members],
  )
  const rule = useMemo(() => validateStart(payload).errors, [payload])
  const keys = useMemo(
    () => ['teamName', 'projectTitle', ...members.flatMap((_, i) => MEMBER_FIELDS.map((f) => `members.${i}.${f}`)), 'proposal', 'prototypeType', 'prototypeOther', 'prototype', 'consent'],
    [members],
  )
  const problem = (key) => {
    if (key === 'proposal' && proposal && !proposal.ok) return t.proposal.bad
    if (key === 'prototypeOther' && prototypeType !== PROTOTYPE_OTHER) return ''
    const um = key.match(/^members\.(\d+)\.university$/)
    const um2 = um && members[Number(um[1])]
    if (um2 && !um2.uniChoice) return ut.chooseError
    if (um2 && um2.uniChoice === OTHER_UNIVERSITY && !um2.uniOther.trim()) return ut.otherError
    return rule[key] || ''
  }
  const errFor = (key) => ((submitted || touched[key]) && problem(key)) || serverErrors[key] || ''
  const touch = (key) => setTouched((o) => (o[key] ? o : { ...o, [key]: true }))
  const clearServer = (key) =>
    setServerErrors((o) => {
      if (!o[key]) return o
      const c = { ...o }
      delete c[key]
      return c
    })

  const setMember = (id, patch, key) => {
    setMembers((ms) => ms.map((m) => (m.id === id ? { ...m, ...patch } : m)))
    if (key) clearServer(key)
  }
  const addMember = () => {
    if (members.length >= LIMITS.maxMembers) return
    const m = newMember()
    setMembers((ms) => [...ms, m])
    setFocusId(fieldId(`members.${members.length}.name`))
  }
  const removeMember = (id) => {
    if (members.length <= LIMITS.minMembers) return
    setMembers((ms) => ms.filter((m) => m.id !== id))
    setServerErrors({})
    setTouched((o) => Object.fromEntries(Object.entries(o).filter(([k]) => !k.startsWith('members.'))))
    setFocusId('pp-add-member')
  }
  async function pickPhoto(id, index, file) {
    const type = await detectPhotoType(file)
    setMember(id, { photo: file, photoType: type }, `members.${index}.photo`)
    touch(`members.${index}.photo`)
  }
  async function pickProposal(file) {
    const ok = await looksLikePdf(file)
    setProposal({ file, ok })
    touch('proposal')
    clearServer('proposal')
  }

  // ---------------------------------------------------------------- the flow
  function backToForm(text, serverFields, help = false) {
    busy.current = false
    setNotice(text || '')
    setNoticeHelp(help)
    if (serverFields) {
      setServerErrors(serverFields)
      setSubmitted(true)
    }
    setTsToken('')
    setTsFailed(false)
    setTsReset((k) => k + 1)
    setPhase('form')
  }

  // Link or token cannot be used any more: go back to the form (everything is still filled in). A fresh start
  // for the same, still Incomplete, team reuses its ID and replaces its files.
  function toRestart() {
    job.current = null
    backToForm(t.msg.restart, undefined, true)
  }

  async function finish() {
    const j = job.current
    if (!j) return
    setPhase('completing')
    let res = null
    for (let attempt = 0; attempt < 4; attempt++) {
      res = await completeRequest(j.token)
      const transient = res.network || res.status === 429 || res.status === 502
      if (!transient || attempt === 3) break
      await sleep(1000 * 2 ** attempt)
    }
    const body = (res && res.json) || {}
    if (res.status === 200 && body.ok === true && typeof body.id === 'string') {
      busy.current = false
      job.current = null
      setResult(body.id)
      setPhase('success')
      return
    }
    if (body.code === 'incomplete') {
      const miss = Array.isArray(body.missing) ? body.missing : []
      let hit = 0
      j.items.forEach((it) => {
        if (miss.includes(it.role)) {
          it.state = 'pending'
          hit++
        }
      })
      setPause({ message: hit ? t.msg.missing : t.msg.completeFailed, retryLabel: hit ? t.upload.retry : t.upload.retryConfirm })
      setPhase('paused')
      return
    }
    if (body.code === 'closed') {
      busy.current = false
      setFinalState({ title: t.msg.closedTitle, message: t.msg.closed })
      setPhase('final')
      return
    }
    if (body.code === 'invalid' || body.code === 'forbidden') return toRestart()
    setPause({ message: t.msg.completeFailed, retryLabel: t.upload.retryConfirm })
    setPhase('paused')
  }

  async function runUploads() {
    const j = job.current
    if (!j) return
    const control = new AbortController()
    ctl.current = control
    setPause(null)
    setPhase('uploading')
    const total = j.items.reduce((a, i) => a + i.file.size, 0)
    let base = j.items.filter((i) => i.state !== 'pending').reduce((a, i) => a + i.file.size, 0)
    const startedAt = Date.now()
    let lastSample = { t: startedAt, b: base }
    let lastPaint = 0
    let speed = 0
    for (const item of j.items.filter((i) => i.state === 'pending')) {
      const label = item.role === 'proposal' ? `Uploading your proposal (${formatBytes(item.file.size)})` : `Uploading the photo of member ${item.who}`
      setProgress({ loaded: base, total, label, eta: null })
      const r = await putFile(item.url, item.file, item.type, {
        signal: control.signal,
        onProgress: (l) => {
          const now = Date.now()
          const loaded = base + l
          if (now - lastSample.t >= 500) {
            const inst = (loaded - lastSample.b) / ((now - lastSample.t) / 1000)
            speed = speed ? 0.7 * speed + 0.3 * inst : inst
            lastSample = { t: now, b: loaded }
          }
          if (now - lastPaint < 250 && l < item.file.size) return
          lastPaint = now
          const eta = now - startedAt > 3000 && speed > 0 ? formatEta((total - loaded) / speed) : null
          setProgress({ loaded, total, label, eta })
        },
      })
      if (r.aborted) return // page left
      if (r.outcome === 'failed') {
        if (r.restart) return toRestart()
        const offline = typeof navigator !== 'undefined' && navigator.onLine === false
        setPause({ message: offline ? t.msg.offline : t.msg.interrupted, retryLabel: t.upload.retry })
        setPhase('paused')
        return
      }
      item.state = r.outcome // 'done', or 'sent' (verified by complete)
      base += item.file.size
    }
    await finish()
  }

  function onRetry() {
    const j = job.current
    if (!j) return toRestart()
    if (Date.now() > j.expiresAt - 60000) return toRestart()
    if (j.items.some((i) => i.state === 'pending')) runUploads()
    else finish()
  }

  async function onSubmit(e) {
    e.preventDefault()
    if (busy.current) return
    setSubmitted(true)
    setNotice('')
    const first = keys.find((k) => problem(k))
    if (first) {
      document.getElementById(fieldId(first))?.focus()
      return
    }
    if (!turnstileSiteKey || tsFailed) {
      setTsError(!turnstileSiteKey ? t.security.unavailable : t.security.failed)
      return
    }
    if (!tsToken) {
      setTsError(t.security.needed)
      return
    }
    setTsError('')
    busy.current = true
    setPhase('starting')
    const res = await startRequest({ ...payload, turnstileToken: tsToken, website: honey })
    setTsToken('') // single use: the widget is reset after every attempt
    setTsReset((k) => k + 1)
    const body = res.json || {}

    if (res.network) return backToForm(t.msg.network)
    if (res.status === 200 && body.ok === true && typeof body.token === 'string' && Array.isArray(body.uploads)) {
      const urls = new Map(body.uploads.map((u) => [u.role, u.url]))
      const items = [
        ...members.map((m, i) => ({ role: `photo${i + 1}`, file: m.photo, type: m.photoType, who: i + 1 })),
        { role: 'proposal', file: proposal.file, type: 'application/pdf', who: 0 },
      ].map((it) => ({ ...it, url: urls.get(it.role), state: 'pending' }))
      if (items.every((i) => typeof i.url === 'string')) {
        job.current = { token: body.token, expiresAt: Number(body.expiresAt) || Date.now() + 100 * 60000, items }
        return runUploads()
      }
      return backToForm(t.msg.error, undefined, true)
    }
    switch (body.code) {
      case 'invalid':
        return backToForm(t.msg.invalid, body.fields && typeof body.fields === 'object' ? body.fields : {})
      case 'bot':
        return backToForm(t.msg.bot)
      case 'busy':
        return backToForm(t.msg.busy, undefined, true)
      case 'closed':
        busy.current = false
        setFinalState({ title: t.msg.closedTitle, message: t.msg.closed })
        return setPhase('final')
      case 'duplicate':
        busy.current = false
        setFinalState({ title: t.msg.duplicateTitle, message: t.msg.duplicate, allowEdit: true })
        return setPhase('final')
      default:
        return backToForm(t.msg.error, undefined, true)
    }
  }

  // ---------------------------------------------------------------- views
  if (phase === 'success') return <SuccessPanel id={result} />
  if (phase === 'final' && finalState) {
    return (
      <FailPanel
        title={finalState.title}
        message={finalState.message}
        actions={finalState.allowEdit && <button type="button" onClick={() => backToForm('')} className={ghostBtn}>Back to the form</button>}
      />
    )
  }
  if (phase !== 'form') {
    return <UploadPanel phase={phase} progress={progress} message={pause && pause.message} retryLabel={pause && pause.retryLabel} onRetry={onRetry} />
  }
  if (closed) return <ClosedPanel title={ppPage.register.closedTitle} note={ppPage.register.closedNote} />

  const field = (key, label, children, hint) => (
    <Field id={fieldId(key)} label={label} error={errFor(key)} hint={hint}>{children}</Field>
  )
  const text = (key, value, onChange, extra = {}) => (
    <TextInput
      id={fieldId(key)}
      name={key}
      value={value}
      error={errFor(key)}
      onChange={(e) => {
        onChange(e.target.value)
        clearServer(key)
      }}
      onBlur={() => touch(key)}
      aria-required="true"
      {...extra}
    />
  )

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-10" aria-label="Pitch Perfect registration">
      <p className="font-body font-light text-base leading-[1.7] text-body">{t.intro}</p>

      {notice && (
        <div role="alert" className="rounded-xl border border-[#ff9b9b]/40 bg-[#ff9b9b]/5 px-5 py-4 font-body text-[15px] leading-[1.6] text-heading">
          {notice}
          {noticeHelp && <HelpNumbers />}
        </div>
      )}

      <fieldset className="flex flex-col gap-5 min-w-0">
        <legend className="font-headline font-medium text-2xl text-heading mb-1">{t.teamHeading}</legend>
        <div className="grid gap-5 md:grid-cols-2">
          {field('teamName', t.teamName.label, text('teamName', teamName, setTeamName, { maxLength: 100, autoComplete: 'off' }))}
          {field('projectTitle', t.projectTitle.label, text('projectTitle', projectTitle, setProjectTitle, { maxLength: 100, autoComplete: 'off' }))}
        </div>
      </fieldset>

      <section aria-labelledby="pp-members-h" className="flex flex-col gap-5">
        <div>
          <h4 id="pp-members-h" className="font-headline font-medium text-2xl text-heading">{t.membersHeading}</h4>
          <p className="font-body text-sm text-body/80 mt-1">{t.membersNote}</p>
        </div>
        {members.map((m, i) => {
          const k = (f) => `members.${i}.${f}`
          return (
            <fieldset key={m.id} className="rounded-2xl border border-violet/20 bg-surface/60 p-5 sm:p-6 flex flex-col gap-5 min-w-0">
              <legend className="px-2 font-body text-sm font-medium uppercase tracking-[0.14em] text-gold">{t.memberTitle(i + 1)}</legend>
              <div className="grid gap-5 md:grid-cols-2">
                {field(k('name'), t.name.label, text(k('name'), m.name, (v) => setMember(m.id, { name: v }), { maxLength: 100, autoComplete: i === 0 ? 'name' : 'off' }))}
                <Field id={fieldId(k('university'))} label={t.university.label} error={m.uniChoice === '' ? errFor(k('university')) : ''}>
                  <select
                    id={fieldId(k('university'))}
                    name={k('university')}
                    value={m.uniChoice}
                    onChange={(e) => {
                      setMember(m.id, { uniChoice: e.target.value }, k('university'))
                      touch(k('university'))
                    }}
                    onBlur={() => touch(k('university'))}
                    aria-required="true"
                    aria-invalid={m.uniChoice === '' && errFor(k('university')) ? 'true' : undefined}
                    aria-describedby={m.uniChoice === '' && errFor(k('university')) ? `${fieldId(k('university'))}-err` : undefined}
                    className={`${inputCls} ${m.uniChoice === '' && errFor(k('university')) ? 'border-[#ff9b9b]/70' : 'border-violet/25'} ${m.uniChoice === '' ? 'text-body/60' : ''}`}
                  >
                    <option value="">{ut.placeholder}</option>
                    {universities.map((u) => <option key={u} value={u}>{u}</option>)}
                    <option value={OTHER_UNIVERSITY}>{ut.other}</option>
                  </select>
                </Field>
                {m.uniChoice === OTHER_UNIVERSITY && (
                  <Field id={fieldId(`${k('university')}-other`)} label={ut.otherLabel} error={errFor(k('university'))}>
                    <TextInput
                      id={fieldId(`${k('university')}-other`)}
                      name={`${k('university')}-other`}
                      value={m.uniOther}
                      error={errFor(k('university'))}
                      onChange={(e) => setMember(m.id, { uniOther: e.target.value }, k('university'))}
                      onBlur={() => touch(k('university'))}
                      aria-required="true"
                      maxLength={100}
                      autoComplete="off"
                      placeholder={ut.otherPlaceholder}
                    />
                  </Field>
                )}
                {field(k('whatsapp'), t.whatsapp.label, text(k('whatsapp'), m.whatsapp, (v) => setMember(m.id, { whatsapp: v }), { type: 'tel', inputMode: 'tel', maxLength: 20, placeholder: t.whatsapp.placeholder, autoComplete: i === 0 ? 'tel' : 'off' }))}
                {field(k('email'), t.email.label, text(k('email'), m.email, (v) => setMember(m.id, { email: v }), { type: 'email', inputMode: 'email', maxLength: 254, autoComplete: i === 0 ? 'email' : 'off', autoCapitalize: 'none', spellCheck: false }), i === 0 ? t.email.leaderHint : undefined)}
              </div>
              {field(
                k('photo'),
                t.photo.label,
                <FileBox
                  id={fieldId(k('photo'))}
                  error={errFor(k('photo'))}
                  accept={FILE_ACCEPT_PHOTO}
                  file={m.photo}
                  chooseText={t.choose}
                  changeText={t.change}
                  onPick={(f) => pickPhoto(m.id, i, f)}
                />,
                t.photo.hint,
              )}
              {i > 0 && (
                <div>
                  <button type="button" onClick={() => removeMember(m.id)} className={ghostBtn} aria-label={`${t.removeMember} ${t.memberTitle(i + 1)}`}>
                    {t.removeMember}
                  </button>
                </div>
              )}
            </fieldset>
          )
        })}
        <div>
          <button id="pp-add-member" ref={addBtn} type="button" onClick={addMember} disabled={members.length >= LIMITS.maxMembers} className={ghostBtn}>
            {t.addMember} ({members.length} of {LIMITS.maxMembers})
          </button>
        </div>
      </section>

      <fieldset className="flex flex-col gap-5 min-w-0">
        <legend className="font-headline font-medium text-2xl text-heading mb-1">{t.filesHeading}</legend>
        {field(
          'proposal',
          t.proposal.label,
          <FileBox id={fieldId('proposal')} error={errFor('proposal')} accept={FILE_ACCEPT_PDF} file={proposal && proposal.file} chooseText={t.choose} changeText={t.change} onPick={pickProposal} />,
          t.proposal.hint,
        )}
      </fieldset>

      <fieldset className="flex flex-col gap-5 min-w-0">
        <legend className="font-headline font-medium text-2xl text-heading mb-1">{t.prototypeHeading}</legend>
        <div className="grid gap-5 md:grid-cols-2">
          <Field id={fieldId('prototypeType')} label={t.prototypeType.label} error={errFor('prototypeType')}>
            <select
              id={fieldId('prototypeType')}
              name="prototypeType"
              value={prototypeType}
              onChange={(e) => {
                setPrototypeType(e.target.value)
                touch('prototypeType')
                clearServer('prototypeType')
                clearServer('prototypeOther')
              }}
              onBlur={() => touch('prototypeType')}
              aria-required="true"
              aria-invalid={errFor('prototypeType') ? 'true' : undefined}
              aria-describedby={errFor('prototypeType') ? `${fieldId('prototypeType')}-err` : undefined}
              className={`${inputCls} ${errFor('prototypeType') ? 'border-[#ff9b9b]/70' : 'border-violet/25'} ${prototypeType === '' ? 'text-body/60' : ''}`}
            >
              <option value="">{t.prototypeType.placeholder}</option>
              {PROTOTYPE_TYPES.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </Field>
          {prototypeType === PROTOTYPE_OTHER && (
            <Field id={fieldId('prototypeOther')} label={t.prototypeOther.label} error={errFor('prototypeOther')} hint={t.prototypeOther.hint}>
              <TextInput
                id={fieldId('prototypeOther')}
                name="prototypeOther"
                value={prototypeOther}
                error={errFor('prototypeOther')}
                onChange={(e) => {
                  setPrototypeOther(e.target.value)
                  clearServer('prototypeOther')
                }}
                onBlur={() => touch('prototypeOther')}
                aria-required="true"
                maxLength={100}
                autoComplete="off"
                placeholder={t.prototypeOther.placeholder}
              />
            </Field>
          )}
        </div>
      </fieldset>

      <div className="flex flex-col gap-2">
        <label className="flex items-start gap-3 cursor-pointer">
          <input
            id={fieldId('prototype')}
            type="checkbox"
            checked={prototype}
            onChange={(e) => {
              setPrototype(e.target.checked)
              touch('prototype')
              clearServer('prototype')
            }}
            aria-required="true"
            aria-invalid={errFor('prototype') ? 'true' : undefined}
            aria-describedby={errFor('prototype') ? `${fieldId('prototype')}-err` : undefined}
            className="mt-1 h-5 w-5 shrink-0 accent-[#7B5CFA]"
          />
          <span className="font-body text-[15px] leading-[1.6] text-heading">{t.prototype.label}</span>
        </label>
        {errFor('prototype') && <p id={`${fieldId('prototype')}-err`} className="font-body text-sm text-[#ff9b9b]">{errFor('prototype')}</p>}
      </div>

      <div className="flex flex-col gap-2">
        <label className="flex items-start gap-3 cursor-pointer">
          <input
            id={fieldId('consent')}
            type="checkbox"
            checked={consent}
            onChange={(e) => {
              setConsent(e.target.checked)
              touch('consent')
            }}
            aria-required="true"
            aria-invalid={errFor('consent') ? 'true' : undefined}
            aria-describedby={errFor('consent') ? `${fieldId('consent')}-err pp-consent-rules` : 'pp-consent-rules'}
            className="mt-1 h-5 w-5 shrink-0 accent-[#7B5CFA]"
          />
          <span className="font-body text-[15px] leading-[1.6] text-heading">{t.consent}</span>
        </label>
        <div className="pl-8 rounded-xl">
          <p className="font-body text-xs font-medium uppercase tracking-[0.14em] text-gold mb-2">{t.consentRulesTitle}</p>
          <ul id="pp-consent-rules" className="flex flex-col gap-1.5 list-disc pl-5 marker:text-gold font-body text-sm leading-[1.6] text-body">
            {registrationRules.map((r) => <li key={r}>{r}</li>)}
          </ul>
        </div>
        <p className="font-body text-sm text-body/80 pl-8">
          {t.rulesNote}{' '}
          <a href={ppPage.register.rulesLink.href} target="_blank" rel="noopener noreferrer" className="text-gold underline underline-offset-4">
            {t.rulesPage}<span className="sr-only"> (opens in a new tab)</span>
          </a>
          {ppPage.booklet.show && (
            <>
              {' · '}
              <a href={ppPage.booklet.href} target="_blank" rel="noopener noreferrer" className="text-gold underline underline-offset-4">
                Booklet (PDF)<span className="sr-only"> (opens in a new tab)</span>
              </a>
            </>
          )}
        </p>
        {errFor('consent') && <p id={`${fieldId('consent')}-err`} className="font-body text-sm text-[#ff9b9b]">{errFor('consent')}</p>}
      </div>

      {/* Honeypot: people never see or fill this; bots do. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          Website
          <input type="text" name="website" tabIndex={-1} autoComplete="off" value={honey} onChange={(e) => setHoney(e.target.value)} />
        </label>
      </div>

      <div className="flex flex-col gap-3 items-center">
        <span className={labelCls}>{t.security.label}</span>
        {turnstileSiteKey ? (
          <TurnstileWidget
            resetKey={tsReset}
            onToken={(v) => {
              setTsToken(v)
              if (v) setTsError('')
            }}
            onFail={() => setTsFailed(true)}
          />
        ) : (
          <p className="font-body text-sm text-[#ff9b9b]">{t.security.unavailable}</p>
        )}
        {tsError && <p role="alert" className="font-body text-sm text-[#ff9b9b] text-center">{tsError}</p>}
      </div>

      {submitted && keys.some((k) => problem(k)) && (
        <p role="alert" className="font-body text-sm text-[#ff9b9b] text-center">{t.fixErrors}</p>
      )}
      <div className="flex justify-center">
        <button type="submit" className={submitCls}>{t.submit}</button>
      </div>
    </form>
  )
}
