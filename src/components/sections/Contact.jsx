import { contact, contacts } from '../../content/contacts.js'
import SectionHeading from '../ui/SectionHeading.jsx'
import CallPill from '../ui/CallPill.jsx'

function initials(name) {
  const parts = name.trim().split(/\s+/)
  return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase()
}

export default function Contact() {
  return (
    <section id="contact" className="w-full py-16 lg:py-[120px] bg-page/75 text-heading relative overflow-hidden">
      <div className="max-w-[1100px] mx-auto px-5 sm:px-8 relative z-10">
        <div className="mb-12 lg:mb-16">
          <SectionHeading align="center" size="md" tag={contact.tag} before={contact.before} gold={contact.gold} sub={contact.sub} />
        </div>
        <div className="flex flex-wrap justify-center gap-6 md:gap-8">
          {contacts.map((c) => (
            <article key={c.tel} data-reveal="card" className="w-full md:w-[calc(50%-1rem)] lg:w-[calc(33.333%-1.34rem)] flex flex-col items-center text-center rounded-2xl border border-violet/20 bg-surface/70 px-6 py-8 sm:py-10">
              <div className="relative mb-6">
                <div aria-hidden="true" className="absolute -inset-5 rounded-full bg-[radial-gradient(circle,rgba(123,92,250,0.38)_0%,transparent_70%)] blur-md" />
                {c.image ? (
                  <img
                    src={c.image}
                    alt={c.name}
                    width="112"
                    height="112"
                    loading="lazy"
                    className="relative h-28 w-28 rounded-full object-cover border border-gold/60 ring-1 ring-inset ring-white/10"
                  />
                ) : (
                  <div
                    aria-hidden="true"
                    className="relative h-28 w-28 rounded-full border border-gold/60 ring-1 ring-inset ring-white/10 bg-[linear-gradient(135deg,#1A1238_0%,#0D0A1C_100%)] flex items-center justify-center font-headline font-medium text-4xl text-gold tracking-wide"
                  >
                    {initials(c.name)}
                  </div>
                )}
              </div>
              <span className="font-body text-xs font-medium uppercase tracking-[0.16em] text-gold">{c.role}</span>
              <h3 className="font-headline font-medium text-2xl sm:text-3xl text-heading mt-1 mb-5">{c.name}</h3>
              <CallPill person={c} />
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
