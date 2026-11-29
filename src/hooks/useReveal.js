import { useEffect } from 'react'

// One shared IntersectionObserver for every [data-reveal] element. Each element reveals once.
// Elements already on screen when the page loads appear instantly (the hero has its own timing).
// With reduced motion or no js-motion class nothing is hidden, so nothing needs to run.
const NEED = { row: 0.3 } // share of the element (or of the viewport) that must be visible; default 0.2

export function useReveal() {
  useEffect(() => {
    if (!document.documentElement.classList.contains('js-motion') || !('IntersectionObserver' in window)) {
      document.querySelectorAll('[data-reveal]').forEach((el) => el.classList.add('is-in'))
      return undefined
    }
    let first = true
    const io = new IntersectionObserver(
      (entries) => {
        const initial = first
        first = false
        for (const e of entries) {
          const el = e.target
          const need = NEED[el.dataset.reveal] ?? 0.2
          const vh = e.rootBounds ? e.rootBounds.height : window.innerHeight
          const seen = e.isIntersecting && (e.intersectionRatio >= need || e.intersectionRect.height >= vh * need)
          if (!seen) continue
          if (initial) el.classList.add('is-instant')
          el.classList.add('is-in')
          io.unobserve(el)
        }
      },
      { threshold: [0, 0.2, 0.3, 0.5] },
    )
    const els = document.querySelectorAll('[data-reveal]')
    els.forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [])
}
