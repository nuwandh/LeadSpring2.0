// Compact page header used by /webinars and /pitch-perfect/register (same look as the Pitch Perfect hero).
export default function PageHero({ badge, before, gold, after, children, compact = false }) {
  const style = (y, d, delay) => ({ '--hy': y, '--hd': d, '--hdelay': delay })
  return (
    <section id="top" className={`relative w-full bg-page/60 overflow-hidden ${compact ? 'pt-28 pb-6 lg:pt-36 lg:pb-8' : 'pt-32 pb-12 lg:pt-44 lg:pb-[100px]'}`}>
      <div aria-hidden="true" className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-[10%] left-[20%] w-[580px] h-[580px] rounded-full bg-[radial-gradient(circle,rgba(123,92,250,0.18)_0%,transparent_70%)] blur-3xl" />
        <div className="absolute top-0 left-0 right-0 h-[280px] dot-matrix-top" />
        <div className="absolute inset-0 dot-matrix-full opacity-50" />
      </div>
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 md:px-16 relative z-10 flex flex-col items-start">
        <div style={style('16px', '0.8s', '0.1s')} className="hero-in inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-violet/10 border border-violet/25 mb-5 lg:mb-6 backdrop-blur-md">
          <span className="w-1.5 h-1.5 rounded-full bg-gold animate-pulse" />
          <span className="font-body text-xs font-medium uppercase tracking-[0.16em] text-gold">{badge}</span>
        </div>
        <h1 style={style('40px', '1s', '0.2s')} className={`hero-in font-headline font-medium leading-[1.08] text-heading tracking-[-0.015em] ${compact ? 'text-[38px] sm:text-6xl lg:text-7xl mb-4' : 'text-[40px] sm:text-7xl lg:text-[88px] lg:leading-none mb-6 lg:mb-8'}`}>
          {before} <span className="gold-gradient">{gold}</span> {after}
        </h1>
        <div style={style('32px', '1s', '0.45s')} className="hero-in w-full">{children}</div>
      </div>
    </section>
  )
}
