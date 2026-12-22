// Shared helpers for api/pp/*.js (Pitch Perfect). Files starting with "_" are not routes.
// Never log or return: APPS_SCRIPT_URL, FORM_TOKEN, TURNSTILE_SECRET_KEY, SIGNING_SECRET,
// Google errors, or personal data.
import { createHmac, timingSafeEqual } from 'node:crypto'
import { CODE_ALPHABET, CODE_LENGTH } from '../../src/lib/validation.js'

export const MAX_BODY_BYTES = 16 * 1024
export const DEFAULT_DEADLINE = '2026-12-31T23:59:59+05:30'
export const TOKEN_TTL_MS = 2 * 60 * 60 * 1000 // 2 hours
export const COMPLETE_GRACE_MS = 30 * 60 * 1000 // complete may finish 30 minutes after the deadline
export const SESSION_PREFIX = 'https://www.googleapis.com/upload/drive/v3/files?'
const SITEVERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify'
const SITEVERIFY_TIMEOUT_MS = 4000
const SCRIPT_TIMEOUT_MS = 25000

export function send(res, status, body) {
  res.status(status).setHeader('Cache-Control', 'no-store')
  res.json(body)
}

// Deadline from PP_DEADLINE (ISO, with offset) or the default. NaN = unreadable.
export function deadlineMs() {
  return Date.parse(process.env.PP_DEADLINE || DEFAULT_DEADLINE)
}

// Start closes exactly at the deadline. An unreadable deadline means closed (fail closed).
export function isClosed(now = Date.now()) {
  const t = deadlineMs()
  return !Number.isFinite(t) || now > t
}

// Complete is accepted up to 30 minutes after the deadline, so an upload that began before it can finish.
// The token must also have been issued at or before the deadline (see complete.js).
export function completeClosed(now = Date.now()) {
  const t = deadlineMs()
  return !Number.isFinite(t) || now > t + COMPLETE_GRACE_MS
}

export function serverConfig() {
  const { APPS_SCRIPT_URL, FORM_TOKEN, TURNSTILE_SECRET_KEY, SIGNING_SECRET } = process.env
  return { APPS_SCRIPT_URL, FORM_TOKEN, TURNSTILE_SECRET_KEY, SIGNING_SECRET }
}

// POST body as an object, or null. The browser sends JSON.
export function readBody(req) {
  const declared = Number(req.headers['content-length'] || 0)
  if (declared > MAX_BODY_BYTES) return null
  if (!String(req.headers['content-type'] || '').toLowerCase().includes('application/json')) return null
  let body = req.body
  if (typeof body === 'string') {
    try { body = JSON.parse(body) } catch { return null }
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) return null
  if (JSON.stringify(body).length > MAX_BODY_BYTES) return null
  return body
}

// Returns the request's origin if it is allowed, else ''. Allowed = this site's own host,
// or an entry of ALLOWED_ORIGINS (optional, comma separated).
export function allowedOrigin(req) {
  const raw = String(req.headers.origin || '')
  let url
  try { url = new URL(raw) } catch { return '' }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return ''
  const origin = url.origin
  const list = String(process.env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean)
  if (list.includes(origin)) return origin
  return url.host === String(req.headers.host || '') ? origin : ''
}

export function clientIp(req) {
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

export async function verifyTurnstile(token, ip) {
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

// Calls the Apps Script web app (text/plain avoids a CORS preflight on its side). Returns parsed JSON or throws.
export async function callScript(payload) {
  const { APPS_SCRIPT_URL, FORM_TOKEN } = serverConfig()
  const r = await timedFetch(
    APPS_SCRIPT_URL,
    {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ ...payload, token: FORM_TOKEN }),
      redirect: 'follow',
    },
    SCRIPT_TIMEOUT_MS,
  )
  return JSON.parse(await r.text())
}

// ---- signed token (HMAC-SHA256, not encrypted; holds no personal data) ----
const b64 = (buf) => Buffer.from(buf).toString('base64url')

export function signToken(payload) {
  const body = b64(JSON.stringify(payload))
  const sig = b64(createHmac('sha256', process.env.SIGNING_SECRET).update(body).digest())
  return `${body}.${sig}`
}

// Returns the payload, or null if the signature is wrong, the token is malformed, or it has expired.
export function verifyToken(token, now = Date.now()) {
  if (typeof token !== 'string' || token.length > 4096) return null
  const parts = token.split('.')
  if (parts.length !== 2) return null
  const expected = createHmac('sha256', process.env.SIGNING_SECRET).update(parts[0]).digest()
  let given
  try { given = Buffer.from(parts[1], 'base64url') } catch { return null }
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null
  let payload
  try { payload = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8')) } catch { return null }
  if (!payload || payload.v !== 1 || !Number.isFinite(payload.exp) || now > payload.exp) return null
  return payload
}

// ---- secret submission code ----
// The code is derived from a random nonce (made with crypto.randomBytes when registration starts and kept in the
// signed token) and SIGNING_SECRET, so it can only be rebuilt by this server and a repeated "complete" call gives
// the same code. Only a keyed hash of it is stored (in the Sheet). The code itself is never stored or logged.
// Characters are picked from a 31-character alphabet by rejection sampling (no modulo bias).
export function deriveCode(teamId, nonce) {
  let out = ''
  for (let counter = 0; out.length < CODE_LENGTH && counter < 64; counter++) {
    const block = createHmac('sha256', process.env.SIGNING_SECRET).update(`pp-code|${teamId}|${nonce}|${counter}`).digest()
    for (const byte of block) {
      if (byte < 248) { // 248 = 8 x 31
        out += CODE_ALPHABET[byte % CODE_ALPHABET.length]
        if (out.length === CODE_LENGTH) break
      }
    }
  }
  return out
}

// HMAC-SHA256 (hex) of "pp-hash|TEAMID|CODE" keyed with SIGNING_SECRET. apps-script/Code.gs (hashCode_) must match exactly.
export function hashCode(teamId, code) {
  return createHmac('sha256', process.env.SIGNING_SECRET).update(`pp-hash|${teamId}|${code}`).digest('hex')
}
