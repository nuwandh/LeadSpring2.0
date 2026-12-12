function PhoneIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z" />
    </svg>
  )
}

// Tap-to-call phone pill.
export default function CallPill({ person }) {
  return (
    <a
      href={`tel:${person.tel}`}
      aria-label={`Call ${person.name}, ${person.role}`}
      className="inline-flex items-center justify-center gap-2.5 rounded-full min-h-12 px-6 py-3 bg-[#120D26]/70 backdrop-blur-md border border-violet/30 text-heading font-body text-sm tracking-[0.05em] transition-all duration-300 hover:border-gold hover:bg-violet/15 hover:shadow-[0_0_20px_rgba(123,92,250,0.25)]"
    >
      <span className="text-gold"><PhoneIcon /></span>
      <span>{person.phone}</span>
      <span className="ml-1 pl-3 border-l border-violet/30 text-gold uppercase text-xs tracking-[0.14em]">Call</span>
    </a>
  )
}
