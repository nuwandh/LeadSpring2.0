export default function SpeakerCard({ speaker, index }) {
  const n = String(index + 1).padStart(2, '0')
  return (
    <article data-reveal="card" style={{ '--i': index }} className="group flex flex-col">
      <div className="flex items-center gap-3 mb-3">
        <span className="font-body font-medium text-xs tracking-widest text-gold">{n}</span>
        <div className="h-px flex-1 bg-gold/30" />
      </div>
      <div className="aspect-[3/4] w-full relative overflow-hidden rounded-xl border border-gold/25 bg-page transition-all duration-300 group-hover:border-[#E8CF8E]/60 group-hover:shadow-[0_0_25px_rgba(201,165,92,0.22)] mb-4">
        {speaker.image && (
          <img
            src={speaker.image}
            alt={speaker.name}
            loading="lazy"
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
            style={{ filter: 'grayscale(85%) contrast(105%)' }}
          />
        )}
        {/* tones down a light photo background so it sits on the dark page */}
        <div className="absolute inset-0 pointer-events-none mix-blend-multiply" style={{ background: 'linear-gradient(180deg, rgba(90,66,200,0.8) 0%, rgba(50,38,110,0.8) 100%)' }} />
        <div className="absolute inset-0 pointer-events-none" style={{ background: 'linear-gradient(180deg, transparent 40%, rgba(6,5,12,0.9) 100%)' }} />
        <div className="absolute inset-0 pointer-events-none rounded-xl ring-1 ring-inset ring-white/10" />
        {speaker.tag && (
          <span className="absolute left-3 bottom-3 rounded-full border border-gold/40 bg-page/70 px-3 py-1 font-body text-[11px] uppercase tracking-[0.14em] text-gold">
            {speaker.tag}
          </span>
        )}
      </div>
      <h3 className="font-headline font-medium text-xl text-heading group-hover:text-[#E8CF8E] transition-colors">{speaker.name}</h3>
      {speaker.role && <p className="font-body text-[13px] text-gold uppercase tracking-wider mt-0.5">{speaker.role}</p>}
      {speaker.org && <p className="font-body font-light text-[13px] mt-1 text-body">{speaker.org}</p>}
      {speaker.topic && <p className="font-body font-light text-[13px] mt-1 text-body">{speaker.topic}</p>}
    </article>
  )
}
