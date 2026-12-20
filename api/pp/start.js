// POST /api/pp/start: validates a Pitch Perfect registration and asks Apps Script for the team ID,
// the Drive folder and one resumable upload link per file.
// The proposal PDF is optional: without one, only the photo links are made.
// Returns { ok:true, token, uploads:[{role,url}] } or { ok:false, code, fields? }. Nothing else.
import { randomBytes } from 'node:crypto'
import { validateStart } from '../../src/lib/validation.js'
import {
  send, readBody, allowedOrigin, isClosed, serverConfig, clientIp, verifyTurnstile,
  callScript, signToken, SESSION_PREFIX, TOKEN_TTL_MS,
} from '../_lib/pp.js'

const STATUS = { invalid: 400, duplicate: 409, busy: 429, error: 502 }

export default async function handler(req, res) {
  try {
    // 1) POST only
    if (req.method !== 'POST') {
      res.setHeader('Allow', 'POST')
      return send(res, 405, { ok: false, code: 'error' })
    }
    // 2) Size and JSON
    const body = readBody(req)
    if (!body) return send(res, 400, { ok: false, code: 'invalid' })
    // 3) Origin
    const origin = allowedOrigin(req)
    if (!origin) return send(res, 403, { ok: false, code: 'forbidden' })
    // 4) Deadline
    if (isClosed()) return send(res, 403, { ok: false, code: 'closed' })
    // Server configuration (fail closed)
    const cfg = serverConfig()
    if (!cfg.APPS_SCRIPT_URL || !cfg.FORM_TOKEN || !cfg.TURNSTILE_SECRET_KEY || !cfg.SIGNING_SECRET || cfg.SIGNING_SECRET.length < 32) {
      console.error('Server is not configured (missing or weak environment variables).')
      return send(res, 503, { ok: false, code: 'unconfigured' })
    }
    // 5) Honeypot: pretend success, forward nothing
    if (typeof body.website === 'string' && body.website.trim() !== '') return send(res, 200, { ok: true })
    // 6) Turnstile
    const ts = typeof body.turnstileToken === 'string' ? body.turnstileToken : ''
    if (!ts || ts.length > 2048) return send(res, 403, { ok: false, code: 'bot' })
    let human = false
    try {
      human = await verifyTurnstile(ts, clientIp(req))
    } catch {
      console.error('Turnstile verification unavailable.')
      return send(res, 502, { ok: false, code: 'error' })
    }
    if (!human) return send(res, 403, { ok: false, code: 'bot' })
    // 7) Validate team, members and files
    const { errors, clean } = validateStart(body)
    if (Object.keys(errors).length) return send(res, 400, { ok: false, code: 'invalid', fields: errors })

    // 8) Forward only allowed fields
    let up
    try {
      up = await callScript({
        action: 'start',
        origin,
        teamName: clean.teamName,
        projectTitle: clean.projectTitle,
        proposalSize: clean.proposalSize, // 0 = no proposal chosen yet
        prototypeType: clean.prototypeType, // optional; "No prototype yet" by default
        prototypeOther: clean.prototypeOther, // empty unless the type is "Other"
        members: clean.members,
      })
    } catch {
      console.error('Registration backend failed or timed out.')
      return send(res, 502, { ok: false, code: 'error' })
    }

    // 9) Build the response from what Apps Script created. Anything unexpected fails closed.
    const expected = (clean.proposalSize > 0 ? 1 : 0) + clean.members.length // the proposal is optional
    const good =
      up && up.ok === true && /^PP26-[0-9]{3,}$/.test(String(up.teamId)) && Array.isArray(up.uploads) && up.uploads.length === expected &&
      up.uploads.every((u) => u && typeof u.role === 'string' && typeof u.name === 'string' && Number.isInteger(u.size) && typeof u.url === 'string' && u.url.startsWith(SESSION_PREFIX))
    if (!good) {
      const code = up && up.ok === false && STATUS[up.code] ? up.code : 'error'
      return send(res, STATUS[code], { ok: false, code })
    }
    const iat = Date.now()
    const exp = iat + TOKEN_TTL_MS
    const token = signToken({ v: 1, tid: up.teamId, n: randomBytes(16).toString('hex'), iat, exp, files: up.uploads.map((u) => ({ r: u.role, n: u.name, s: u.size })) })
    return send(res, 200, { ok: true, token, expiresAt: exp, uploads: up.uploads.map((u) => ({ role: u.role, url: u.url })) })
  } catch {
    console.error('Unexpected error in /api/pp/start.')
    return send(res, 502, { ok: false, code: 'error' })
  }
}
