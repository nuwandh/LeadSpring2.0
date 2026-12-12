import { formatBytes } from '../../lib/ppRegister.js'

export const inputCls =
  'w-full px-4 py-3.5 rounded-xl bg-[#090615]/80 border text-heading placeholder-body/40 font-body text-base focus:border-violet focus:ring-1 focus:ring-violet focus:outline-none transition-colors'
export const labelCls = 'font-body text-xs font-medium uppercase tracking-[0.14em] text-gold'
const errCls = 'font-body text-sm text-[#ff9b9b]'

// DOM id for a field key such as "members.0.email".
export const fieldId = (key) => `pp-${key.replace(/\./g, '-')}`

// Label + control + hint + error beside the field.
export function Field({ id, label, error, hint, children }) {
  return (
    <div className="flex flex-col gap-2 min-w-0">
      <label htmlFor={id} className={labelCls}>{label}</label>
      {children}
      {hint && !error && <p className="font-body text-xs text-body/70">{hint}</p>}
      {error && <p id={`${id}-err`} className={errCls}>{error}</p>}
    </div>
  )
}

export function TextInput({ id, error, ...rest }) {
  return (
    <input
      id={id}
      aria-invalid={error ? 'true' : undefined}
      aria-describedby={error ? `${id}-err` : undefined}
      className={`${inputCls} ${error ? 'border-[#ff9b9b]/70' : 'border-violet/25'}`}
      {...rest}
    />
  )
}

// A big, tappable file box. The real <input type="file"> covers it, so it works with keyboard and phone pickers.
// The chosen file is shown from `file` (state), so it survives the form being re-shown.
export function FileBox({ id, error, accept, file, chooseText, changeText, onPick }) {
  return (
    <div className="relative">
      <input
        id={id}
        type="file"
        accept={accept}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={error ? `${id}-err` : undefined}
        onChange={(e) => {
          const f = e.target.files && e.target.files[0]
          e.target.value = '' // lets the same file be chosen again
          if (f) onPick(f)
        }}
        className="peer absolute inset-0 w-full h-full opacity-0 cursor-pointer"
      />
      <div
        className={`flex items-center justify-between gap-3 px-4 py-3 min-h-[3.5rem] rounded-xl bg-[#090615]/80 border border-dashed transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-violet peer-hover:border-gold ${error ? 'border-[#ff9b9b]/70' : 'border-violet/40'}`}
      >
        <span className="min-w-0 font-body text-sm text-heading">
          {file ? (
            <>
              <span className="block truncate">{file.name}</span>
              <span className="block text-xs text-body/70">{formatBytes(file.size)}</span>
            </>
          ) : (
            <span className="text-body/60">No file chosen</span>
          )}
        </span>
        <span className="shrink-0 inline-flex items-center rounded-full border border-violet/40 px-4 py-1.5 font-body text-xs uppercase tracking-[0.12em] text-gold">
          {file ? changeText : chooseText}
        </span>
      </div>
    </div>
  )
}
