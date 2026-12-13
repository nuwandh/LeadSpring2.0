import { venue } from '../../content/event.js'

// Venue line: map pin + venue name + a "View on Google Maps" link (opens in a new tab; no embedded map).
// Never put this inside a card or row that is itself a link.
export default function VenueLink({ className = '' }) {
  return (
    <p className={`flex flex-wrap items-center gap-x-4 gap-y-1.5 font-body text-base lg:text-[17px] text-heading ${className}`}>
      <span className="inline-flex items-center gap-2">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0 text-gold">
          <path d="M12 21s-7-6.2-7-11.2A7 7 0 0 1 19 9.8C19 14.8 12 21 12 21z" />
          <circle cx="12" cy="9.8" r="2.5" />
        </svg>
        {venue.name}
      </span>
      <a
        href={venue.mapUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="text-sm text-gold underline underline-offset-4 decoration-gold/40 hover:decoration-gold transition-colors"
      >
        {venue.mapLabel}<span className="sr-only"> (opens in a new tab)</span>
      </a>
    </p>
  )
}
