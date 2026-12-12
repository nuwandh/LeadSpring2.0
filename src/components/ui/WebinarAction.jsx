import { useEffect, useState } from 'react'
import { webinarStatus } from '../../lib/webinar.js'

const pill = 'inline-flex items-center justify-center rounded-full font-body text-sm tracking-[0.05em]'
const muted = `${pill} border border-violet/20 bg-[#120D26]/50 text-body/70 px-6 py-3 select-none`

// "Registration closed" and "Opens soon" are plain text (not links, not buttons): they cannot be
// clicked or focused. "Register" is a real link that opens in a new tab.
export default function WebinarAction({ webinar }) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30000)
    return () => clearInterval(t)
  }, [])
  const status = webinarStatus(webinar, now)
  if (status === 'closed') return <span className={muted}>Registration closed</span>
  if (status === 'soon') return <span className={muted}>Opens soon</span>
  return (
    <a
      href={webinar.link}
      target="_blank"
      rel="noopener noreferrer"
      className={`${pill} bg-cta text-page font-semibold hover:scale-105 hover:bg-[#ffaa3b] shadow-[0_0_24px_rgba(245,154,31,0.3)] px-6 py-3 transition-all duration-200 active:scale-[0.98]`}
    >
      Register<span className="sr-only"> for webinar {webinar.n} (opens in a new tab)</span>
    </a>
  )
}
