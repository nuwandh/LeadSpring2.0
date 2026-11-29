import { useState } from 'react'
import { downloadIdImage } from '../../lib/idImage.js'

async function copyText(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    /* fall through to legacy copy */
  }
  try {
    const ta = document.createElement('textarea')
    ta.value = text
    ta.setAttribute('readonly', '')
    ta.style.position = 'fixed'
    ta.style.top = '0'
    ta.style.opacity = '0'
    document.body.appendChild(ta)
    ta.select()
    ta.setSelectionRange(0, text.length)
    const ok = document.execCommand('copy')
    ta.remove()
    return ok
  } catch {
    return false
  }
}

const btn =
  'inline-flex items-center justify-center rounded-full px-6 py-3 font-body text-sm tracking-[0.05em] transition-all duration-300 min-h-12'

export default function SuccessCard({ id, name }) {
  const [copyState, setCopyState] = useState('')
  const [dlState, setDlState] = useState('')

  async function onCopy() {
    const ok = await copyText(id)
    setCopyState(ok ? 'Copied' : 'Copy failed — select the ID and copy it manually')
    setTimeout(() => setCopyState(''), 3000)
  }
  async function onDownload() {
    setDlState('Preparing image…')
    const r = await downloadIdImage({ name, id })
    setDlState(
      r === 'downloaded' ? 'Image saved' : r === 'opened' ? 'Image opened — press and hold it to save' : 'Could not create the image. Please screenshot this card instead.',
    )
  }

  return (
    <div role="status" className="flex flex-col items-center text-center gap-5">
      <span className="font-body text-xs font-medium uppercase tracking-[0.16em] text-gold">Registration confirmed</span>
      <p className="font-headline text-2xl text-heading">Thank you, {name}</p>
      <div className="w-full rounded-2xl border border-gold/40 bg-page/70 px-4 py-6">
        <p className="font-body text-xs uppercase tracking-[0.14em] text-body mb-2">Your registration ID</p>
        <p className="font-headline font-semibold text-[34px] sm:text-5xl text-cta tracking-wide break-all select-all" data-testid="reg-id">
          {id}
        </p>
      </div>
      <p className="font-body text-base text-heading">Save this ID — you&apos;ll need it at the event.</p>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <button type="button" onClick={onCopy} className={`${btn} bg-cta text-page font-semibold hover:bg-[#ffaa3b]`}>
          Copy ID
        </button>
        <button type="button" onClick={onDownload} className={`${btn} border border-violet/40 text-heading hover:border-gold`}>
          Download as image
        </button>
      </div>
      <p aria-live="polite" className="font-body text-sm text-gold min-h-5">
        {copyState || dlState}
      </p>
    </div>
  )
}
