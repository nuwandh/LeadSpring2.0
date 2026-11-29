import { useEffect, useRef, useState } from 'react'
import { CAMPUSES, YEARS, FIELD_ORDER, emptyValues, validateField, validateAll, cleanValues } from '../../lib/validation.js'
import { submitRegistration, isConfigured } from '../../lib/api.js'
import TurnstileWidget from './TurnstileWidget.jsx'

export const DATA_NOTE =
  'Your details are used only to manage Lead Spring 2.0 registration and are visible only to the organising team.'

const MESSAGES = {
  duplicate:
    'This email or registration number is already registered for this university. If you need help, contact the organising team.',
  unconfigured: 'Registration is not open yet. Please check back soon.',
  tsLoad: 'Security check failed to load. Refresh and try again.',
  tsWait: 'Please wait for the security check to finish, then press Register again.',
  timeout: 'Taking longer than usual, please try again.',
  busy: 'We are receiving many registrations right now. Please try again in a moment.',
  bot: 'Security check failed. Please try again.',
  invalid: 'Some details were not accepted. Please check the highlighted fields and try again.',
  error: 'Something went wrong. Your details are still here — please try again.',
  network: 'Could not reach the server. Check your connection — your details are still here — and try again.',
}

const inputCls =
  'w-full px-5 py-3.5 rounded-xl bg-[#090615]/80 border text-heading placeholder-body/40 font-body text-base focus:border-violet focus:ring-1 focus:ring-violet focus:outline-none transition-colors'
const labelCls = 'font-body text-xs font-medium uppercase tracking-[0.14em] text-gold'

function Field({ name, label, error, children, hint }) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={`f-${name}`} className={labelCls}>
        {label}
      </label>
      {children}
      {hint && !error && <p className="font-body text-xs text-body/70">{hint}</p>}
      {error && (
        <p id={`e-${name}`} className="font-body text-sm text-[#ff9b9b]">
          {error}
        </p>
      )}
    </div>
  )
}

export default function RegistrationForm() {
  const [values, setValues] = useState(emptyValues)
  const [errors, setErrors] = useState({})
  const [honeypot, setHoneypot] = useState('')
  const [status, setStatus] = useState('idle') // idle | loading | success | failed
  const [failure, setFailure] = useState('') // key into MESSAGES
  const [result, setResult] = useState(null)
  const submissionIdRef = useRef(null)
  const busyRef = useRef(false)
  const [tsToken, setTsToken] = useState('')
  const [tsResetKey, setTsResetKey] = useState(0)
  const [tsFailed, setTsFailed] = useState(false)
  const thanksRef = useRef(null)

  useEffect(() => {
    if (status === 'success') thanksRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }, [status])

  function resetForm() {
    setValues(emptyValues)
    setErrors({})
    setHoneypot('')
    setFailure('')
    setResult(null)
    setTsToken('')
    setTsFailed(false)
    setTsResetKey((k) => k + 1)
    submissionIdRef.current = null // new submissionId for the next person
    setStatus('idle')
  }

  if (!isConfigured) {
    return (
      <div className="text-center py-6" role="status">
        <p className="font-headline text-2xl text-heading mb-2">Registration is not open yet</p>
        <p className="font-body font-light text-base text-body">Please check back soon.</p>
      </div>
    )
  }

  if (status === 'success' && result) {
    return (
      <div ref={thanksRef} role="status" className="fade-in-fast flex flex-col items-center text-center gap-5 py-6">
        <span className="font-body text-xs font-medium uppercase tracking-[0.16em] text-gold">Registration confirmed</span>
        <h3 className="font-headline text-3xl sm:text-4xl text-heading">Thank you for registering!</h3>
        <p className="font-body font-light text-base sm:text-lg text-body max-w-md">
          You&apos;re registered for the LEADSPRING 2.0 Webinar Series. We&apos;ll share the webinar details with you soon.
        </p>
        <button
          type="button"
          onClick={resetForm}
          className="mt-2 inline-flex items-center justify-center rounded-full px-6 py-3 min-h-12 border border-violet/40 text-heading font-body text-sm tracking-[0.05em] transition-all duration-300 hover:border-gold"
        >
          Register another person
        </button>
      </div>
    )
  }

  const err = (n) => errors[n] || ''
  const a11y = (n) => ({
    id: `f-${n}`,
    name: n,
    'aria-invalid': err(n) ? 'true' : undefined,
    'aria-describedby': err(n) ? `e-${n}` : undefined,
    'aria-required': 'true',
  })
  const border = (n) => (err(n) ? 'border-[#ff9b9b]/70' : 'border-violet/25')

  function setField(name, value) {
    const next = { ...values, [name]: value }
    setValues(next)
    // clear an error as soon as it is fixed
    setErrors((old) => {
      const copy = { ...old }
      if (copy[name] && !validateField(name, value, next)) delete copy[name]
      if (name === 'campus' && value !== 'Other') delete copy.campusOther
      return copy
    })
  }
  const onChange = (e) => setField(e.target.name, e.target.type === 'checkbox' ? e.target.checked : e.target.value)
  function onBlur(e) {
    const name = e.target.name
    const msg = validateField(name, values[name], values)
    setErrors((old) => {
      const copy = { ...old }
      if (msg) copy[name] = msg
      else delete copy[name]
      return copy
    })
  }

  async function onSubmit(e) {
    e.preventDefault()
    if (busyRef.current) return
    const found = validateAll(values)
    setErrors(found)
    if (Object.keys(found).length) {
      const first = FIELD_ORDER.find((n) => found[n])
      document.getElementById(`f-${first}`)?.focus()
      return
    }
    if (tsFailed) {
      setFailure('tsLoad')
      setStatus('failed')
      return
    }
    if (!tsToken) {
      setFailure('tsWait')
      setStatus('failed')
      return
    }
    busyRef.current = true
    setStatus('loading')
    setFailure('')
    if (!submissionIdRef.current) submissionIdRef.current = crypto.randomUUID()
    const data = { ...cleanValues(values), website: honeypot }
    const res = await submitRegistration(data, submissionIdRef.current, tsToken)
    busyRef.current = false
    // Turnstile tokens are single-use: always get a fresh one after an attempt.
    setTsToken('')
    setTsResetKey((k) => k + 1)
    if (res.ok) {
      submissionIdRef.current = null // new ID only after success
      setResult({ done: true })
      setStatus('success')
      return
    }
    if (res.code === 'invalid' && res.fields && typeof res.fields === 'object') {
      const fe = {}
      for (const k of Object.keys(res.fields)) if (FIELD_ORDER.includes(k)) fe[k] = String(res.fields[k])
      setErrors(fe)
    }
    setFailure(MESSAGES[res.code] ? res.code : 'error')
    setStatus('failed')
  }

  const loading = status === 'loading'

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6" aria-busy={loading}>
      <Field name="fullName" label="Full name" error={err('fullName')}>
        <input {...a11y('fullName')} type="text" autoComplete="name" maxLength={100} value={values.fullName} onChange={onChange} onBlur={onBlur} className={`${inputCls} ${border('fullName')}`} />
      </Field>

      <Field name="studentId" label="Student registration number" error={err('studentId')} hint="Use the number from your own university.">
        <input {...a11y('studentId')} type="text" autoCapitalize="characters" autoComplete="off" maxLength={30} value={values.studentId} onChange={onChange} onBlur={onBlur} className={`${inputCls} ${border('studentId')}`} />
      </Field>

      <Field name="email" label="Email address" error={err('email')}>
        <input {...a11y('email')} type="email" inputMode="email" autoComplete="email" maxLength={254} value={values.email} onChange={onChange} onBlur={onBlur} className={`${inputCls} ${border('email')}`} />
      </Field>

      <Field name="whatsapp" label="WhatsApp number" error={err('whatsapp')} hint="e.g. 0712345678">
        <input {...a11y('whatsapp')} type="tel" inputMode="tel" autoComplete="tel" maxLength={25} value={values.whatsapp} onChange={onChange} onBlur={onBlur} className={`${inputCls} ${border('whatsapp')}`} />
      </Field>

      <Field name="faculty" label="Faculty" error={err('faculty')}>
        <input {...a11y('faculty')} type="text" maxLength={100} value={values.faculty} onChange={onChange} onBlur={onBlur} className={`${inputCls} ${border('faculty')}`} />
      </Field>

      <Field name="campus" label="University / Institute" error={err('campus')}>
        <select {...a11y('campus')} autoComplete="organization" value={values.campus} onChange={onChange} onBlur={onBlur} className={`${inputCls} ${border('campus')}`}>
          <option value="" disabled>Select your university</option>
          {CAMPUSES.map((c) => (
            <option key={c} value={c} className="bg-surface">{c}</option>
          ))}
        </select>
      </Field>

      {values.campus === 'Other' && (
        <Field name="campusOther" label="Your university / institute name" error={err('campusOther')}>
          <input {...a11y('campusOther')} type="text" maxLength={100} value={values.campusOther} onChange={onChange} onBlur={onBlur} className={`${inputCls} ${border('campusOther')}`} />
        </Field>
      )}

      <Field name="degree" label="Degree programme" error={err('degree')}>
        <input {...a11y('degree')} type="text" maxLength={100} value={values.degree} onChange={onChange} onBlur={onBlur} className={`${inputCls} ${border('degree')}`} />
      </Field>

      <Field name="year" label="Current year & semester" error={err('year')}>
        <select {...a11y('year')} value={values.year} onChange={onChange} onBlur={onBlur} className={`${inputCls} ${border('year')}`}>
          <option value="" disabled>Select your year and semester</option>
          {YEARS.map((y) => (
            <option key={y} value={y} className="bg-surface">{y}</option>
          ))}
        </select>
      </Field>

      <Field name="leadershipSkill" label="What leadership skill would you like to improve the most? (optional)" error={err('leadershipSkill')}>
        <textarea {...a11y('leadershipSkill')} aria-required="false" rows={3} maxLength={500} value={values.leadershipSkill} onChange={onChange} onBlur={onBlur} className={`${inputCls} ${border('leadershipSkill')}`} />
      </Field>

      <Field name="expectations" label="What do you expect to gain from LEADSPRING 2.0 – Webinar 01? (optional)" error={err('expectations')}>
        <textarea {...a11y('expectations')} aria-required="false" rows={3} maxLength={500} value={values.expectations} onChange={onChange} onBlur={onBlur} className={`${inputCls} ${border('expectations')}`} />
      </Field>

      <div className="flex flex-col gap-2">
        <label htmlFor="f-undergrad" className="flex items-start gap-3 cursor-pointer font-body text-base text-heading">
          <input {...a11y('undergrad')} type="checkbox" checked={values.undergrad} onChange={onChange} onBlur={onBlur} className="mt-1 h-5 w-5 shrink-0 accent-[#F59A1F]" />
          <span>I confirm I am currently an undergraduate.</span>
        </label>
        {err('undergrad') && (
          <p id="e-undergrad" className="font-body text-sm text-[#ff9b9b]">{err('undergrad')}</p>
        )}
      </div>

      {/* Honeypot: off-screen (not display:none) so bots fill it; people never reach it. */}
      <div aria-hidden="true" style={{ position: 'absolute', left: '-10000px', top: 'auto', width: 1, height: 1, overflow: 'hidden' }}>
        <label htmlFor="f-website">Website</label>
        <input id="f-website" name="website" type="text" tabIndex={-1} autoComplete="off" value={honeypot} onChange={(e) => setHoneypot(e.target.value)} />
      </div>

      <TurnstileWidget
        resetKey={tsResetKey}
        onToken={(t) => {
          setTsToken(t)
          if (t) {
            setTsFailed(false)
            if (failure === 'tsLoad' || failure === 'tsWait') setStatus('idle')
          }
        }}
        onFail={() => { setTsFailed(true); setFailure('tsLoad'); setStatus('failed') }}
      />

      {status === 'failed' && failure && (
        <div role="alert" className="rounded-xl border border-[#ff9b9b]/50 bg-[#ff9b9b]/10 px-4 py-3 font-body text-sm text-heading">
          {MESSAGES[failure]}
        </div>
      )}

      <button
        type="submit"
        disabled={loading}
        className="w-full py-4 rounded-xl bg-cta text-page font-body font-semibold text-sm tracking-[0.05em] transition-all duration-300 hover:bg-[#ffaa3b] shadow-[0_0_28px_rgba(245,154,31,0.35)] disabled:opacity-60 disabled:cursor-not-allowed"
      >
        {loading ? 'Registering...' : 'Register'}
      </button>

      <p className="font-body text-xs leading-relaxed text-body/80 text-center">{DATA_NOTE}</p>
    </form>
  )
}
