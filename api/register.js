// Vercel Function: Browser -> /api/register -> Apps Script -> Sheet.
// The Apps Script URL and FORM_TOKEN live only here (server environment variables).
// Never log or return them, raw Google errors, or personal data.
import { validateAll, cleanValues, FIELD_ORDER } from '../src/lib/validation.js'

const MAX_BODY_BYTES = 10 * 1024
const SITEVERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify'
// Time budget (Vercel Hobby allows up to 300s; maxDuration is set to 30 in vercel.json):
//   siteverify <= 4s, Apps Script <= 15s (its lock wait is 10s) => under the browser's 20s timeout.
const SITEVERIFY_TIMEOUT_MS = 4000
const APPS_SCRIPT_TIMEOUT_MS = 15000
const FORWARD_CODES = ['invalid', 'duplicate', 'busy', 'error']
const STATUS = { invalid: 400, duplicate: 409, busy: 429, error: 502 }

function send(res, status, body) {
  res.status(status).setHeader('Cache-Control', 'no-store')
  res.json(body)
}

function clientIp(req) {
  const xff = String(req.headers['x-forwarded-for'] || '')
  return xff.split(',')[0].trim() || String(req.headers['x-real-ip'] || '')
}

async function timedFetch(url, options, ms) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), ms)
  try {
    return await fetch(url, { ...options, signal: controller.signal })
  } finally {
    clearTimeout(timer)
  }
}

async function verifyTurnstile(token, ip) {
  const body = { secret: process.env.TURNSTILE_SECRET_KEY, response: token }
  if (ip) body.remoteip = ip
  const r = await timedFetch(
    SITEVERIFY_URL,
    { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) },
    SITEVERIFY_TIMEOUT_MS,
  )
  const json = await r.json()
  return Boolean(json && json.success === true)
}

export default async function handler(req, res) {
  try {
    // 1) POST only
    if (req.method !== 'POST') {
      res.setHeader('Allow', 'POST')
      return send(res, 405, { ok: false, code: 'error' })
    }

    // 2) Size and JSON checks
    const declared = Number(req.headers['content-length'] || 0)
    if (declared > MAX_BODY_BYTES) return send(res, 400, { ok: false, code: 'invalid' })
    if (!String(req.headers['content-type'] || '').toLowerCase().includes('application/json')) {
      return send(res, 400, { ok: false, code: 'invalid' })
    }
    let body
    try {
      body = req.body
    } catch {
      return send(res, 400, { ok: false, code: 'invalid' })
    }
    if (typeof body === 'string') {
      try { body = JSON.parse(body) } catch { return send(res, 400, { ok: false, code: 'invalid' }) }
    }
    if (!body || typeof body !== 'object' || Array.isArray(body)) return send(res, 400, { ok: false, code: 'invalid' })
    if (JSON.stringify(body).length > MAX_BODY_BYTES) return send(res, 400, { ok: false, code: 'invalid' })

    // 3) Origin allow-list (optional)
    const allowed = String(process.env.ALLOWED_ORIGINS || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
    if (allowed.length && !allowed.includes(String(req.headers.origin || ''))) {
      return send(res, 403, { ok: false, code: 'forbidden' })
    }

    // Server configuration (fail closed)
    const { APPS_SCRIPT_URL, FORM_TOKEN, TURNSTILE_SECRET_KEY } = process.env
    if (!APPS_SCRIPT_URL || !FORM_TOKEN || !TURNSTILE_SECRET_KEY) {
      console.error('Server is not configured (missing environment variables).')
      return send(res, 503, { ok: false, code: 'unconfigured' })
    }

    // 4) Honeypot: fake success, nothing forwarded
    if (typeof body.website === 'string' && body.website.trim() !== '') {
      return send(res, 200, { ok: true })
    }

    // 5) Turnstile
    const tsToken = typeof body.turnstileToken === 'string' ? body.turnstileToken : ''
    if (!tsToken || tsToken.length > 2048) return send(res, 403, { ok: false, code: 'bot' })
    let human = false
    try {
      human = await verifyTurnstile(tsToken, clientIp(req))
    } catch {
      console.error('Turnstile verification unavailable.')
      return send(res, 502, { ok: false, code: 'error' })
    }
    if (!human) return send(res, 403, { ok: false, code: 'bot' })

    // 6) Validate with the same rules as the form
    const str = (x) => (typeof x === 'string' ? x : '')
    const raw = {
      fullName: str(body.fullName),
      campus: str(body.campus),
      campusOther: str(body.campusOther),
      studentId: str(body.studentId),
      faculty: str(body.faculty),
      leadershipSkill: str(body.leadershipSkill),
      expectations: str(body.expectations),
      degree: str(body.degree),
      year: str(body.year),
      email: str(body.email),
      whatsapp: str(body.whatsapp),
      undergrad: body.undergrad === true,
    }
    const submissionId = str(body.submissionId)
    const errors = validateAll(raw)
    if (!/^[A-Za-z0-9-]{8,64}$/.test(submissionId)) errors.submissionId = 'Invalid submission.'
    if (Object.keys(errors).length) {
      const fields = {}
      for (const k of Object.keys(errors)) if (FIELD_ORDER.includes(k)) fields[k] = errors[k]
      return send(res, 400, { ok: false, code: 'invalid', fields })
    }
    const clean = cleanValues(raw)

    // 7) Forward ONLY allowed fields + submissionId + token
    let upstream
    try {
      const r = await timedFetch(
        APPS_SCRIPT_URL,
        {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({ ...clean, website: '', submissionId, token: FORM_TOKEN }),
          redirect: 'follow',
        },
        APPS_SCRIPT_TIMEOUT_MS,
      )
      upstream = JSON.parse(await r.text())
    } catch {
      console.error('Registration backend failed or timed out.')
      return send(res, 502, { ok: false, code: 'error' })
    }

    // 8) Return only {ok} or {ok:false, code, fields?}
    if (upstream && upstream.ok === true && typeof upstream.id === 'string' && /^LS26-[0-9]{4,}-[A-Z0-9]{4}$/.test(upstream.id)) {
      return send(res, 200, { ok: true })
    }
    const code = upstream && FORWARD_CODES.includes(upstream.code) ? upstream.code : 'error'
    const out = { ok: false, code }
    if (code === 'invalid' && upstream.fields && typeof upstream.fields === 'object') {
      const fields = {}
      for (const k of FIELD_ORDER) if (typeof upstream.fields[k] === 'string') fields[k] = upstream.fields[k].slice(0, 200)
      if (Object.keys(fields).length) out.fields = fields
    }
    return send(res, STATUS[code], out)
  } catch {
    console.error('Unexpected error in /api/register.')
    return send(res, 502, { ok: false, code: 'error' })
  }
}
