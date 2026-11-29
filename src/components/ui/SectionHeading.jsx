export default function SectionHeading({ tag, before, gold, after, sub, align = 'left', size = 'lg' }) {
  const centered = align === 'center'
  const sizeCls =
    size === 'md' ? 'text-4xl sm:text-5xl lg:text-[68px]' : 'text-[44px] sm:text-6xl lg:text-[72px]'
  return (
    <div className={`flex flex-col ${centered ? 'items-center text-center' : 'items-start'}`}>
      <div data-reveal="rise" className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-violet/10 border border-violet/20 mb-4 backdrop-blur-md">
        <span className="font-body text-xs font-medium uppercase tracking-[0.16em] text-gold">{tag}</span>
      </div>
      <h2 data-reveal="rise" className={`font-headline font-medium ${sizeCls} text-heading leading-[1.05] tracking-tight`}>
        {before} <span className="gold-gradient">{gold}</span> {after}
      </h2>
      {sub && <p data-reveal="rise" className="font-body font-light text-[17px] leading-[1.7] text-body mt-4">{sub}</p>}
    </div>
  )
}
