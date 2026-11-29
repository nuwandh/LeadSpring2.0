import { useEffect } from 'react'

// One shared IntersectionObserver for every [data-reveal] element. Each element reveals once.
//  - It fires only when the element has clearly entered from the bottom (rootMargin -12%, threshold 0.15).
//  - Items that appear in the same moment are staggered 0.12s apart in page order
//    (label, heading, intro, then each card or row), capped so the last one starts within 0.6s.
//  - Elements the visitor has already scrolled past reveal immediately (no blank areas).
//  - With reduced motion / no js-motion class nothing is hidden, so nothing needs to run.
const THRESHOLD = 0.15
const STAGGER = 0.12
const MAX_STAGGER = 0.6

export function useReveal() {
  useEffect(() => {
    const els = [...document.querySelectorAll('[data-reveal]')]
    if (!document.documentElement.classList.contains('js-motion') || !('IntersectionObserver' in window)) {
      els.forEach((el) => el.classList.add('is-in'))
      return undefined
    }

    const pending = new Set(els)
    let first = true
    let ticking = false

    const show = (el, instant) => {
      if (!pending.delete(el)) return
      if (instant) el.classList.add('is-instant')
      el.classList.add('is-in')
      io.unobserve(el)
    }

    function revealBatch(batch, mode) {
      batch.sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1))
      batch.forEach((el, i) => {
        if (mode === 'rise') el.style.setProperty('--sd', Math.min(i * STAGGER, MAX_STAGGER) + 's')
        if (mode === 'load') el.classList.add('is-load') // already visible at load: waits for the hero
        show(el, mode === 'instant')
      })
    }

    const io = new IntersectionObserver(
      (entries) => {
        const initial = first
        first = false
        const rise = []
        const passed = []
        for (const e of entries) {
          const el = e.target
          if (!pending.has(el)) continue
          const vh = e.rootBounds ? e.rootBounds.height : window.innerHeight
          const seen = e.isIntersecting && (e.intersectionRatio >= THRESHOLD || e.intersectionRect.height >= vh * THRESHOLD)
          if (seen) rise.push(el)
          else if (e.boundingClientRect.bottom < 0) passed.push(el) // scrolled past before it could animate
        }
        if (passed.length) revealBatch(passed, 'instant')
        if (rise.length) revealBatch(rise, initial ? (window.scrollY > 50 ? 'instant' : 'load') : 'rise')
      },
      { rootMargin: '0px 0px -12% 0px', threshold: [0, THRESHOLD] },
    )
    els.forEach((el) => io.observe(el))

    // Fast scrolling / jumps can skip the observer: anything above the viewport shows at once.
    function sweep() {
      ticking = false
      const gone = []
      const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4
      const onScreen = []
      pending.forEach((el) => {
        const r = el.getBoundingClientRect()
        if (r.bottom < 0) gone.push(el)
        else if (atEnd && r.top < window.innerHeight) onScreen.push(el) // page end: nothing more can scroll in
      })
      if (gone.length) revealBatch(gone, 'instant')
      if (onScreen.length) revealBatch(onScreen, 'rise')
    }
    const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(sweep) } }
    window.addEventListener('scroll', onScroll, { passive: true })

    return () => {
      io.disconnect()
      window.removeEventListener('scroll', onScroll)
    }
  }, [])
}
