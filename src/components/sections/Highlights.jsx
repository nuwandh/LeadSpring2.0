import { stats } from '../../content/event.js'

export default function Highlights() {
  return (
    <section aria-label="Event highlights" className="w-full py-10 lg:py-[140px] bg-violet-band relative overflow-hidden">
      <div aria-hidden="true" className="absolute inset-0 dot-matrix-full opacity-60 pointer-events-none" />
      <div aria-hidden="true" className="absolute -top-32 left-1/2 -translate-x-1/2 w-[min(700px,100vw)] h-[300px] bg-[radial-gradient(ellipse,rgba(123,92,250,0.18)_0%,transparent_70%)] blur-2xl pointer-events-none" />
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 md:px-16 relative z-10">
        <dl className="grid grid-cols-2 lg:grid-cols-4 items-stretch rounded-2xl frosted-glass-subtle divide-y lg:divide-y-0 lg:divide-x divide-violet/20 py-2 lg:py-6">
          {stats.map((s, i) => (
            <div
              key={s.label}
              className={`flex flex-col-reverse items-center justify-center text-center py-7 px-3 lg:px-8 ${i % 2 === 0 ? 'border-r border-violet/20 lg:border-r-0' : ''}`}
            >
              <dt className="font-body text-xs font-medium uppercase tracking-[0.16em] text-gold mt-4 lg:mt-5">{s.label}</dt>
              <dd className="font-headline font-medium text-2xl sm:text-4xl lg:text-[40px] text-heading leading-tight tracking-tight break-words">
                {s.value}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}
