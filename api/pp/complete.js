// POST /api/pp/complete: after the browser has uploaded every file, asks Apps Script to confirm that
// each file exists with the exact size, then marks the team Complete.
// Accepted until 30 minutes after the deadline, only with a signed token issued before the deadline.
// Returns { ok:true, id, proposal:'submitted'|'missing', code? } or { ok:false, code, missing? }. Nothing else.
// code = the secret submission code (XXXX-XXXX-XXXX). It is returned only when this call stored its hash, is never
// logged, and cannot be shown again later. A missing proposal does not stop the registration.
import { formatCode } from '../../src/lib/validation.js'
import { send, readBody, allowedOrigin, completeClosed, deadlineMs, serverConfig, callScript, verifyToken, deriveCode, hashCode } from '../_lib/pp.js'

const STATUS = { incomplete: 409, busy: 429, error: 502 }

export default async function handler(req, res) {
  try {
    if (req.method !== 'POST') {
      res.setHeader('Allow', 'POST')
      return send(res, 405, { ok: false, code: 'error' })
    }
    const body = readBody(req)
    if (!body) return send(res, 400, { ok: false, code: 'invalid' })
    if (!allowedOrigin(req)) return send(res, 403, { ok: false, code: 'forbidden' })
    // Up to 30 minutes after the deadline, and only for a token issued before the deadline (checked below).
    if (completeClosed()) return send(res, 403, { ok: false, code: 'closed' })
    const cfg = serverConfig()
    if (!cfg.APPS_SCRIPT_URL || !cfg.FORM_TOKEN || !cfg.SIGNING_SECRET || cfg.SIGNING_SECRET.length < 32) {
      console.error('Server is not configured (missing or weak environment variables).')
      return send(res, 503, { ok: false, code: 'unconfigured' })
    }

    // The signed token says which team and which files (names and exact sizes) to expect.
    const t = verifyToken(body.token)
    if (!t || !/^PP26-[0-9]{3,}$/.test(String(t.tid)) || !Array.isArray(t.files) || t.files.length < 1 || t.files.length > 5 || typeof t.n !== 'string' || !/^[0-9a-f]{32}$/.test(t.n)) {
      return send(res, 400, { ok: false, code: 'invalid' })
    }
    if (!Number.isFinite(t.iat)) return send(res, 400, { ok: false, code: 'invalid' })
    if (t.iat > deadlineMs()) return send(res, 403, { ok: false, code: 'closed' })

    let up
    try {
      up = await callScript({
        action: 'complete',
        teamId: t.tid,
        files: t.files.map((f) => ({ role: f.r, name: f.n, size: f.s })),
        codeHash: hashCode(t.tid, deriveCode(t.tid, t.n)),
      })
    } catch {
      console.error('Registration backend failed or timed out.')
      return send(res, 502, { ok: false, code: 'error' })
    }

    if (up && up.ok === true && typeof up.id === 'string' && up.id === t.tid) {
      const out = { ok: true, id: up.id, proposal: up.proposal === 'Submitted' ? 'submitted' : 'missing' }
      if (up.codeSet === true) out.code = formatCode(deriveCode(t.tid, t.n))
      return send(res, 200, out)
    }
    const code = up && up.ok === false && STATUS[up.code] ? up.code : 'error'
    const out = { ok: false, code }
    if (code === 'incomplete' && Array.isArray(up.missing)) {
      out.missing = up.missing.filter((r) => /^(proposal|photo[1-4])$/.test(String(r)))
    }
    return send(res, STATUS[code], out)
  } catch {
    console.error('Unexpected error in /api/pp/complete.')
    return send(res, 502, { ok: false, code: 'error' })
  }
}
