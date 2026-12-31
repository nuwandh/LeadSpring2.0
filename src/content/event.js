// All editable site text lives in src/content. Unknown facts = "To be announced".
import { registrationOpen, registrationSoonLabel, proposalPortalOpen, ppPage } from './pitchperfect.js'

// When registration is closed (registrationOpen = false in pitchperfect.js) every register button shows
// "Registration opens soon" and is not clickable.
const registerLabel = registrationOpen ? 'Register for Pitch Perfect' : registrationSoonLabel
export const TBA = 'To be announced'

// Official Pitch Perfect WhatsApp group. The invite link lives only here.
export const whatsappGroupUrl = 'https://chat.whatsapp.com/JBFOdTxyHWWG9ToUOfzUoR'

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

// Main navigation (shared header). `href` starting with "/#" jumps to a section of the home page, from any page.
export const nav = [
  { label: 'About', href: '/#about' },
  {
    label: 'Events',
    children: [
      // `sub: true` = a Pitch Perfect page or section, shown smaller and indented under it.
      { label: 'Webinar Series', href: '/webinars' },
      { label: 'Pitch Perfect', href: '/pitch-perfect' },
      ...(proposalPortalOpen ? [{ label: 'Submit proposal', href: '/pitch-perfect/submit', sub: true }] : []), // only while the proposal page is open
      ...(ppPage.booklet.show || ppPage.template.show ? [{ label: 'Booklet & template', href: '/pitch-perfect#resources', sub: true }] : []),
      { label: 'Discover Track (Coming soon)', disabled: true }, // teaser only: no page, no link
    ],
  },
  { label: 'FAQ', href: '/#faq' },
  { label: 'Contact', href: '/#contact' },
]
export const navCta = { label: registerLabel, href: '/pitch-perfect/register', disabled: !registrationOpen }

export const hero = {
  badge: 'LEAD SPRING 2.0',
  titleBefore: 'Lead the',
  titleGold: 'Next',
  titleAfter: 'Wave',
  subtext: 'A premier leadership summit empowering undergraduates from any campus to make their defining move.',
  primaryCta: { label: registerLabel, href: '/pitch-perfect/register', disabled: !registrationOpen },
  secondaryCta: { label: 'View webinars', href: '/webinars' },
  imageAlt: 'Black chess knight piece with gold accents',
}

// Pitch Perfect finale venue. The map link is stored here once; every place that shows the venue uses it.
export const venue = {
  name: 'SLIIT Malabe Campus',
  mapUrl: 'https://maps.app.goo.gl/4qwL2Snw6n5BU6Lz7',
  mapLabel: 'View on Google Maps',
}

export const stats = [
  { value: 'All campuses', label: 'Open to' },
  { value: 'Undergraduates', label: 'Eligibility' },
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
  schedule: { tag: 'SCHEDULE', before: 'The', gold: 'Three', after: 'Webinars' },
  partners: { tag: 'PARTNERS', before: 'Sponsors will be', gold: 'announced', after: 'soon', cta: 'Become a sponsor' },
  faq: { tag: 'FAQ', before: 'Frequently Asked', gold: 'Questions', after: '' },
}

export const mystery = { title: 'Next speaker to be revealed', note: 'Stay tuned' }

export const footer = {
  org: 'Organised by IEEE student chapters at SLIIT.',
  copy: '© 2026 Lead Spring 2.0 · Organised by IEEE student chapters at SLIIT',
  links: [
    { label: 'About', href: '/#about' },
    { label: 'Webinar Series', href: '/webinars' },
    { label: 'Pitch Perfect', href: '/pitch-perfect' },
    ...(registrationOpen ? [{ label: 'Register', href: '/pitch-perfect/register' }] : []), // hidden while closed
    { label: 'FAQ', href: '/#faq' },
    { label: 'Contact', href: '/#contact' },
  ],
}

// Home page: the two cards that lead to the detail pages. Keep them short; the details live on those pages.
export const homeCards = {
  tag: 'EVENTS',
  before: 'Ways to',
  gold: 'take part',
  after: '',
  items: [
    {
      title: 'Webinar Series',
      text: 'Three webinars on leadership, turning ideas into enterprise, and growing a business.',
      cta: { label: 'View webinars', href: '/webinars' },
    },
    {
      title: 'Pitch Perfect',
      text: 'From Ideas to Impact: a pitching competition for undergraduates.',
      cta: { label: 'View Pitch Perfect', href: '/pitch-perfect' },
      sub: proposalPortalOpen ? { label: 'Submit proposal', href: '/pitch-perfect/submit' } : null, // small text link under the button
    },
    // Teaser only. Not clickable. Do not add a date, venue, time or activities here.
    {
      title: 'Discover Track',
      text: 'Something new is on the way. Stay tuned.',
      teaser: true,
      label: 'Coming soon',
    },
  ],
}

// /webinars page header
export const webinarsPage = {
  docTitle: 'Webinar Series | Lead Spring 2.0',
  badge: 'LEAD SPRING 2.0',
  before: 'Webinar',
  gold: 'Series',
  after: '',
  tagline: 'Forge: Make Your Move, Shape Your Future',
  intro: 'Three webinars for undergraduates from any campus. Registration for each one opens on its own link.',
}
