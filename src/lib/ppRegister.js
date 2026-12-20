// Browser helpers for the Pitch Perfect registration form (Phase 5).
// Talks only to this site's own /api/pp/* functions and to the upload links they return.
// Nothing here ever sees a secret: the upload links are one-time Google session URLs.

// ---------------------------------------------------------------- API calls

async function postJson(path, body) {
  let res
  try {
    res = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
  } catch {
    return { network: true, status: 0, json: null }
  }
  let json = null
  try { json = await res.json() } catch { /* not JSON */ }
  return { network: false, status: res.status, json }
}

export const startRequest = (body) => postJson('/api/pp/start', body)
export const completeRequest = (token) => postJson('/api/pp/complete', { token })
// Proposal page (team ID + secret code)
export const proposalStartRequest = (body) => postJson('/api/pp/proposal-start', body)
export const proposalCompleteRequest = (token) => postJson('/api/pp/proposal-complete', { token })

// ---------------------------------------------------------------- file checks (by content, not just by name)

async function head(file, n = 8) {
  try {
    return new Uint8Array(await file.slice(0, n).arrayBuffer())
  } catch {
    return new Uint8Array(0)
  }
}

// 'image/jpeg', 'image/png' or '' when the bytes are neither (e.g. a HEIC renamed to .jpg).
export async function detectPhotoType(file) {
  const b = await head(file)
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg'
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return 'image/png'
  return ''
}

// A PDF starts with "%PDF-" (readers allow a little junk before it, so look in the first 1024 bytes).
export async function looksLikePdf(file) {
  const b = await head(file, 1024)
  for (let i = 0; i + 4 < b.length; i++) {
    if (b[i] === 0x25 && b[i + 1] === 0x50 && b[i + 2] === 0x44 && b[i + 3] === 0x46 && b[i + 4] === 0x2d) return true
  }
  return false
}

// ---------------------------------------------------------------- upload to Google

/**
 * PUTs one file straight to its Google upload session URL.
 * Resolves (never rejects) with one of:
 *   { outcome: 'done' }                        Google answered 2xx
 *   { outcome: 'sent' }                        every byte was sent but the browser could not read Google's reply
 *                                              (CORS). The server's `complete` call checks the real file.
 *   { outcome: 'failed', restart?: true }      interrupted or refused. restart = the link itself is not usable (4xx),
 *                                              so a new start is needed.
 */
export function putFile(url, file, contentType, { onProgress, signal, stallMs = 60000 } = {}) {
  return new Promise((resolve) => {
    const xhr = new XMLHttpRequest()
    let sent = false
    let settled = false
    let timer = null

    const onAbort = () => end({ outcome: 'failed', aborted: true }, true)
    const end = (result, abort = false) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      if (signal) signal.removeEventListener('abort', onAbort)
      resolve(result)
      if (abort) try { xhr.abort() } catch { /* ignore */ }
    }
    // No progress for a while = the connection is stuck.
    const arm = () => {
      clearTimeout(timer)
      timer = setTimeout(() => end(sent ? { outcome: 'sent' } : { outcome: 'failed', stalled: true }, true), stallMs)
    }

    if (signal) {
      if (signal.aborted) return end({ outcome: 'failed', aborted: true })
      signal.addEventListener('abort', onAbort)
    }

    xhr.upload.onprogress = (e) => {
      arm()
      if (onProgress) onProgress(Math.min(e.loaded, file.size))
    }
    xhr.upload.onload = () => {
      sent = true
      if (onProgress) onProgress(file.size)
      arm()
    }
    xhr.onload = () => {
      const s = xhr.status
      if (s >= 200 && s < 300) return end({ outcome: 'done', status: s })
      // 4xx other than "too many / timeout" means this link cannot be used any more.
      end({ outcome: 'failed', status: s, restart: s >= 400 && s < 500 && s !== 408 && s !== 429 })
    }
    xhr.onerror = () => end(sent ? { outcome: 'sent' } : { outcome: 'failed', network: true })
    xhr.onabort = () => end({ outcome: 'failed', aborted: true })
    xhr.ontimeout = () => end({ outcome: 'failed', stalled: true })

    try {
      xhr.open('PUT', url)
      xhr.setRequestHeader('Content-Type', contentType)
      arm()
      xhr.send(file)
    } catch {
      end({ outcome: 'failed', network: true })
    }
  })
}

// ---------------------------------------------------------------- display helpers

export function formatBytes(n) {
  if (n >= 1048576) return `${(n / 1048576).toFixed(n >= 10485760 ? 0 : 1)} MB`
  if (n >= 1024) return `${Math.round(n / 1024)} KB`
  return `${n} B`
}

// "about 3 min left" / "less than a minute left". null when unknown.
export function formatEta(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return null
  if (seconds < 45) return 'less than a minute left'
  const m = Math.round(seconds / 60)
  if (m < 60) return `about ${m} min left`
  const h = Math.floor(m / 60)
  return `about ${h} h ${m % 60} min left`
}

export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    try {
      const ta = document.createElement('textarea')
      ta.value = text
      ta.setAttribute('readonly', '')
      ta.style.position = 'fixed'
      ta.style.opacity = '0'
      document.body.appendChild(ta)
      ta.select()
      const ok = document.execCommand('copy')
      document.body.removeChild(ta)
      return ok
    } catch {
      return false
    }
  }
}
