// POST /api/pp/proposal-complete: after the browser has uploaded the PDF, asks Apps Script to check the file
// (exact size), replace the team's old proposal (the old file goes to the Drive trash) and set the status to Submitted.
// Accepted until 30 minutes after the deadline, only with a signed token issued before the deadline.
// Returns { ok:true } or { ok:false, code }. Nothing else.
import { send, readBody, allowedOrigin, completeClosed, deadlineMs, serverConfig, callScript, verifyToken } from '../_lib/pp.js'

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
    if (completeClosed()) return send(res, 403, { ok: false, code: 'closed' })
    const cfg = serverConfig()
    if (!cfg.APPS_SCRIPT_URL || !cfg.FORM_TOKEN || !cfg.SIGNING_SECRET || cfg.SIGNING_SECRET.length < 32) {
      console.error('Server is not configured (missing or weak environment variables).')
      return send(res, 503, { ok: false, code: 'unconfigured' })
    }
    const t = verifyToken(body.token)
    if (!t || t.k !== 'proposal' || !/^PP26-[0-9]{3,}$/.test(String(t.tid)) || !Number.isInteger(t.size) || t.size < 1) {
      return send(res, 400, { ok: false, code: 'invalid' })
    }
    if (!Number.isFinite(t.iat)) return send(res, 400, { ok: false, code: 'invalid' })
    if (t.iat > deadlineMs()) return send(res, 403, { ok: false, code: 'closed' })

    let up
    try {
      up = await callScript({ action: 'proposal_complete', teamId: t.tid, proposalSize: t.size })
    } catch {
      console.error('Registration backend failed or timed out.')
      return send(res, 502, { ok: false, code: 'error' })
    }
    if (up && up.ok === true) return send(res, 200, { ok: true })
    const code = up && up.ok === false && STATUS[up.code] ? up.code : 'error'
    return send(res, STATUS[code], { ok: false, code })
  } catch {
    console.error('Unexpected error in /api/pp/proposal-complete.')
    return send(res, 502, { ok: false, code: 'error' })
  }
}
