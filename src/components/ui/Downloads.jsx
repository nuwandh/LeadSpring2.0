import { ppPage } from '../../content/pitchperfect.js'
import Button from './Button.jsx'

// Booklet and proposal template downloads. Paths, type and size live in src/content/pitchperfect.js.
const meta = (f) => `${f.type}, ${f.size}`
const linkCls = 'text-gold underline underline-offset-4 decoration-gold/40 hover:decoration-gold transition-colors'

function FileIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0 text-gold">
      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5z" />
      <path d="M14 3v5h5M12 11.5v6M9.5 15l2.5 2.5 2.5-2.5" />
    </svg>
  )
}

// One outlined button. `download` saves the file instead of opening it.
export function DownloadButton({ file }) {
  return (
    <Button href={file.href} variant="ghost" download className="gap-x-2.5 gap-y-1 text-center flex-wrap max-w-full">
      <FileIcon />
      <span>{file.label}</span>
      <span className="text-xs text-body">({meta(file)})</span>
    </Button>
  )
}

// A short sentence followed by small text links.
export function DownloadLine({ text, files = [ppPage.booklet, ppPage.template], className = '' }) {
  const shown = files.filter((f) => f.show)
  if (!shown.length) return null
  return (
    <p className={`font-body text-[15px] leading-[1.6] text-body ${className}`}>
      {text && `${text} `}
      {shown.map((f, i) => (
        <span key={f.href}>
          {i > 0 && ' · '}
          <a href={f.href} download className={linkCls}>{f.short}</a> <span className="text-xs">({meta(f)})</span>
        </span>
      ))}
    </p>
  )
}
