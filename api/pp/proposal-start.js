// POST /api/pp/proposal-start: a team sends its team ID, secret code and the size of its proposal PDF.
// After Turnstile and the deadline check, Apps Script checks the code (constant time, 5 wrong tries lock the team for
// 30 minutes) and makes a Drive resumable upload link. The browser then uploads straight to Drive.
// Returns { ok:true, token, expiresAt, url } or { ok:false, code }. The code "denied" never says whether the team exists.
import { validateProposalSubmit } from '../../src/lib/validation.js'
import {
  send, readBody, allowedOrigin, isClosed, serverConfig, clientIp, verifyTurnstile,
  callScript, signToken, hashCode, SESSION_PREFIX, TOKEN_TTL_MS,
} from '../_lib/pp.js'

const STATUS = { invalid: 400, denied: 403, busy: 429, error: 502 }

export default async function handler(req, res) {
  try {
    if (req.method !== 'POST') {
      res.setHeader('Allow', 'POST')
      return send(res, 405, { ok: false, code: 'error' })
    }
    const body = readBody(req)
    if (!body) return send(res, 400, { ok: false, code: 'invalid' })
    const origin = allowedOrigin(req)
    if (!origin) return send(res, 403, { ok: false, code: 'forbidden' })
    if (isClosed()) return send(res, 403, { ok: false, code: 'closed' })
    const cfg = serverConfig()
    if (!cfg.APPS_SCRIPT_URL || !cfg.FORM_TOKEN || !cfg.TURNSTILE_SECRET_KEY || !cfg.SIGNING_SECRET || cfg.SIGNING_SECRET.length < 32) {
      console.error('Server is not configured (missing or weak environment variables).')
      return send(res, 503, { ok: false, code: 'unconfigured' })
    }
    if (typeof body.website === 'string' && body.website.trim() !== '') return send(res, 200, { ok: true })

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

    const { errors, clean } = validateProposalSubmit(body)
    if (Object.keys(errors).length) return send(res, 400, { ok: false, code: 'invalid', fields: errors })

    let up
    try {
      up = await callScript({
        action: 'proposal_start',
        origin,
        teamId: clean.teamId,
        codeHash: hashCode(clean.teamId, clean.code), // the plain code goes no further than this function
        proposalSize: clean.proposalSize,
      })
    } catch {
      console.error('Registration backend failed or timed out.')
      return send(res, 502, { ok: false, code: 'error' })
    }

    const good = up && up.ok === true && up.teamId === clean.teamId && typeof up.url === 'string' && up.url.startsWith(SESSION_PREFIX)
    if (!good) {
      const code = up && up.ok === false && STATUS[up.code] ? up.code : 'error'
      return send(res, STATUS[code], { ok: false, code })
    }
    const iat = Date.now()
    const exp = iat + TOKEN_TTL_MS
    const token = signToken({ v: 1, k: 'proposal', tid: clean.teamId, iat, exp, size: clean.proposalSize })
    return send(res, 200, { ok: true, token, expiresAt: exp, url: up.url })
  } catch {
    console.error('Unexpected error in /api/pp/proposal-start.')
    return send(res, 502, { ok: false, code: 'error' })
  }
}
