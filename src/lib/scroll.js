// Clean in-page navigation: smooth scroll to a section without ever putting a #hash in the URL.
// Links keep a real href="#id", so they still work if JavaScript is off.

const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

function focusHeading(section) {
  const target = section.querySelector('h1, h2') || section
  if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1')
  target.focus({ preventScroll: true })
}

export function scrollToId(id, { smooth = true } = {}) {
  const section = id ? document.getElementById(id) : null
  if (!section) return false
  const behavior = smooth && !reduceMotion() ? 'smooth' : 'instant'
  if (id === 'top') window.scrollTo({ top: 0, behavior })
  else section.scrollIntoView({ behavior, block: 'start' }) // CSS scroll-margin-top clears the fixed header
  focusHeading(section)
  return true
}

// The #id a link points to ON THE CURRENT PAGE, or ''. Handles "#about" and "/#about" (when already on "/").
function sameTabTarget(a) {
  const raw = a.getAttribute('href') || ''
  if (raw.startsWith('#')) return decodeURIComponent(raw.slice(1))
  try {
    const u = new URL(a.href, window.location.href)
    const norm = (p) => p.replace(/\/+$/, '') || '/'
    if (u.origin === window.location.origin && norm(u.pathname) === norm(window.location.pathname) && u.hash.length > 1) {
      return decodeURIComponent(u.hash.slice(1))
    }
  } catch { /* not a URL */ }
  return ''
}

export function initCleanAnchors() {
  function onClick(e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    const a = e.target.closest && e.target.closest('a[href]')
    if (!a || (a.target && a.target !== '_self')) return
    const id = sameTabTarget(a)
    if (!id) return
    if (scrollToId(id)) e.preventDefault()
  }
  document.addEventListener('click', onClick)

  // Opened with a #hash (old link, shared link): go to the section, then clean the URL.
  if (window.location.hash) {
    const id = decodeURIComponent(window.location.hash.slice(1))
    requestAnimationFrame(() => {
      scrollToId(id, { smooth: false })
      history.replaceState(null, '', window.location.pathname + window.location.search)
    })
  }
  return () => document.removeEventListener('click', onClick)
}
