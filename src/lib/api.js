// The browser only talks to our own server function. The Google Apps Script URL and the
// form token live on the server (api/register.js) and never appear in this code.
const TIMEOUT_MS = 20000

export const turnstileSiteKey = import.meta.env.VITE_TURNSTILE_SITE_KEY || ''
export const isConfigured = Boolean(turnstileSiteKey)

// Resolves to { ok:true, id } or { ok:false, code, fields? } where code is one of:
// invalid | duplicate | busy | bot | error | timeout | network | unconfigured
export async function submitRegistration(data, submissionId, turnstileToken) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)
  try {
    const res = await fetch('/api/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...data, submissionId, turnstileToken }),
      signal: controller.signal,
    })
    let json = null
    try {
      json = await res.json()
    } catch {
      return { ok: false, code: 'error' }
    }
    if (json && json.ok === true && typeof json.id === 'string') return { ok: true, id: json.id }
    return { ok: false, code: (json && json.code) || 'error', fields: json && json.fields }
  } catch (err) {
    if (err && err.name === 'AbortError') return { ok: false, code: 'timeout' }
    return { ok: false, code: 'network' }
  } finally {
    clearTimeout(timer)
  }
}
