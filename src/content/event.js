// All editable site text lives in src/content. Unknown facts = "To be announced".
export const TBA = 'To be announced'

export const event = {
  name: 'Lead Spring 2.0',
  wordmark: 'LEAD SPRING 2.0',
  organiser: 'IEEE SLIIT',
  tagline: 'Inspire Influence Innovate',
  date: null, // set an ISO date (e.g. '2026-12-20T09:00:00+05:30') to enable a countdown later
  dateText: TBA,
  venueText: TBA,
  contactEmail: '', // set to show Contact + footer email link
  sponsorEmail: '', // set to show the "Become a sponsor" button
}

export const nav = [
  { label: 'About', href: '#about' },
  { label: 'Speakers', href: '#speakers' },
  { label: 'Schedule', href: '#schedule' },
  { label: 'FAQ', href: '#faq' },
]

export const hero = {
  badge: 'LEAD SPRING 2.0',
  titleBefore: 'Lead the',
  titleGold: 'Next',
  titleAfter: 'Wave',
  subtext: 'A premier leadership summit empowering undergraduates from any campus to make their defining move.',
  primaryCta: { label: 'Make your move', href: '#register' },
  secondaryCta: { label: 'View schedule', href: '#schedule' },
  imageAlt: 'Black chess knight piece with gold accents',
}

export const stats = [
  { value: 'All campuses', label: 'Open to' },
  { value: 'Undergraduates', label: 'Eligibility' },
  { value: TBA, label: 'Date' },
  { value: TBA, label: 'Venue' },
]

export const about = {
  tag: 'ABOUT',
  statement: 'Great leaders do not wait for their turn. They create the momentum.',
  pillars: [
    { title: 'Inspire', text: 'Igniting vision and purpose across campuses.' },
    { title: 'Influence', text: 'Mastering the art of strategic conviction.' },
    { title: 'Innovate', text: 'Architecting initiatives that endure.' },
  ],
}

export const sections = {
  speakers: { tag: 'SPEAKERS', before: '', gold: 'Voices', after: 'worth following', sub: 'More speakers will be revealed soon.' },
  schedule: { tag: 'SCHEDULE', before: 'The', gold: 'Three', after: 'Phases' },
  partners: { tag: 'PARTNERS', before: 'Sponsors will be', gold: 'announced', after: 'soon', cta: 'Become a sponsor' },
  faq: { tag: 'FAQ', before: 'Frequently Asked', gold: 'Questions', after: '' },
  register: { tag: 'REGISTRATION', before: 'Secure Your', gold: 'Seat', after: '', sub: 'Register for the LEADSPRING 2.0 Webinar Series.' },
}

export const mystery = { title: 'Next speaker to be revealed', note: 'Stay tuned' }

export const footer = {
  org: 'Organised by IEEE student chapters at SLIIT.',
  copy: '© 2026 Lead Spring 2.0 · Organised by IEEE student chapters at SLIIT',
  links: [
    { label: 'About', href: '#about' },
    { label: 'Schedule', href: '#schedule' },
    { label: 'Register', href: '#register' },
    { label: 'Contact', href: '#contact' },
  ],
}
