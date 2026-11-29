import { mystery } from '../../content/event.js'

export default function MysteryCard({ index }) {
  const n = String(index + 1).padStart(2, '0')
  return (
    <article className="group flex flex-col snap-center min-w-[70vw] md:min-w-0">
      <div className="flex items-center gap-3 mb-3">
        <span className="font-body font-medium text-xs tracking-widest text-gold">{n}</span>
        <div className="h-px flex-1 bg-gold/30" />
      </div>
      <div className="aspect-[3/4] w-full relative overflow-hidden rounded-xl border border-dashed border-gold/35 bg-surface/70 flex items-center justify-center mb-4 transition-all duration-300 group-hover:border-[#E8CF8E]/60 group-hover:shadow-[0_0_25px_rgba(201,165,92,0.22)]">
        <div aria-hidden="true" className="absolute inset-0 dot-matrix-full opacity-70" />
        <span aria-hidden="true" className="relative font-headline text-[120px] leading-none text-gold/60">?</span>
      </div>
      <h3 className="font-headline font-medium text-xl text-heading">{mystery.title}</h3>
      <p className="font-body text-[13px] text-gold uppercase tracking-wider mt-0.5">{mystery.note}</p>
    </article>
  )
}
