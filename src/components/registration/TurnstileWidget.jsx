import { useEffect, useRef } from 'react'
import { turnstileSiteKey } from '../../lib/turnstile.js'

const SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
let loader = null

function loadScript() {
  if (window.turnstile) return Promise.resolve(window.turnstile)
  if (!loader) {
    loader = new Promise((resolve, reject) => {
      const s = document.createElement('script')
      s.src = SRC
      s.async = true
      s.defer = true
      s.onload = () => (window.turnstile ? resolve(window.turnstile) : reject(new Error('missing')))
      s.onerror = () => {
        loader = null
        reject(new Error('load'))
      }
      document.head.appendChild(s)
    })
  }
  return loader
}

// Tokens are single-use and expire: the parent bumps `resetKey` after every submit attempt.
export default function TurnstileWidget({ onToken, onFail, resetKey }) {
  const box = useRef(null)
  const widgetId = useRef(null)
  const cb = useRef({ onToken, onFail })
  cb.current = { onToken, onFail }

  useEffect(() => {
    let cancelled = false
    loadScript()
      .then((ts) => {
        if (cancelled || !box.current) return
        widgetId.current = ts.render(box.current, {
          sitekey: turnstileSiteKey,
          theme: 'dark',
          callback: (t) => cb.current.onToken(t),
          'expired-callback': () => cb.current.onToken(''),
          'timeout-callback': () => cb.current.onToken(''),
          'error-callback': () => {
            cb.current.onToken('')
            cb.current.onFail()
            return true
          },
        })
      })
      .catch(() => !cancelled && cb.current.onFail())
    return () => {
      cancelled = true
      if (window.turnstile && widgetId.current !== null) {
        try { window.turnstile.remove(widgetId.current) } catch { /* ignore */ }
        widgetId.current = null
      }
    }
  }, [])

  useEffect(() => {
    if (resetKey === 0) return
    if (window.turnstile && widgetId.current !== null) {
      try { window.turnstile.reset(widgetId.current) } catch { /* ignore */ }
    }
  }, [resetKey])

  return <div ref={box} className="flex justify-center min-h-[65px]" data-testid="turnstile" />
}
