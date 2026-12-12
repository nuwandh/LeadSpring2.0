// Public by design (Cloudflare Turnstile site key). The secret key lives only on the server.
export const turnstileSiteKey = import.meta.env.VITE_TURNSTILE_SITE_KEY || ''
