// Pitch Perfect: landing-page teaser and the /pitch-perfect info page.
// All text here. Only facts from the Round 01 booklet / owner. Unknown = "To be announced".

// ---- Teaser section on the landing page ----
export const pitchPerfect = {
  tag: 'PITCH PERFECT',
  before: 'Pitch',
  gold: 'Perfect',
  after: '',
  facts: [
    { label: 'Finale', value: '23 Jan 2027', note: 'SLIIT Malabe' },
    { label: 'Team size', value: '1 to 5', note: 'members per team' },
    { label: 'Submissions close', value: '27 Dec 2026', note: '' },
  ],
  cta: { label: 'View and register', href: '/pitch-perfect' },
}

// ---- /pitch-perfect page ----
export const ppPage = {
  docTitle: 'Pitch Perfect: From Ideas to Investment | Lead Spring 2.0',
  home: { label: 'Back to Lead Spring 2.0', href: '/' },

  footerLinks: [
    { label: 'Lead Spring 2.0', href: '/' },
    { label: 'Webinars', href: '/#schedule' },
    { label: 'Help', href: '#help' },
  ],

  // Set show to true after adding public/PitchPerfect_Round01_Booklet.pdf
  booklet: { show: false, label: 'Download booklet (PDF)', href: '/PitchPerfect_Round01_Booklet.pdf' },

  hero: {
    badge: 'ROUND 01',
    before: 'Pitch Perfect:',
    gold: 'From Ideas',
    after: 'to Investment',
    closes: 'Submissions close 27 December 2026',
    finale: 'Finale: 23 January 2027, SLIIT Malabe',
  },

  timeline: {
    tag: 'TIMELINE',
    before: 'Key',
    gold: 'Dates',
    after: '',
    items: [
      { date: '25 Dec 2026', text: 'Last day for emergency team change requests' },
      { date: '27 Dec 2026', text: 'Submissions close' },
      { date: '28 Dec 2026', text: 'Submissions handed over to the judges' },
      { date: '8 Jan 2027', text: 'Top 10 teams announced' },
      { date: '23 Jan 2027', text: 'Finale at SLIIT Malabe' },
    ],
  },

  who: {
    tag: 'ELIGIBILITY',
    before: 'Who Can',
    gold: 'Join',
    after: '',
    items: [
      { title: 'Undergraduates', text: 'Open to undergraduates of any university in Sri Lanka.' },
      { title: 'Teams of 1 to 5', text: 'Join alone or with up to four teammates.' },
      { title: 'Early-stage ideas', text: 'Ideas must be early-stage and pre-commercial.' },
    ],
    notEligible: 'Not eligible: existing startups, registered companies and revenue-earning businesses.',
  },

  submit: {
    tag: 'SUBMISSION',
    before: 'What to',
    gold: 'Submit',
    after: '',
    intro: 'Submit one ZIP file, maximum 100 MB, containing:',
    items: [
      { title: 'Video', text: '4 to 5 minutes, with 1 to 2 presenters.' },
      { title: 'Proposal', text: 'A PDF of 6 to 9 pages, A4 size.' },
    ],
    rules: ['English only.', 'No external links.'],
    proposalTitle: 'The proposal covers',
    proposal: [
      'Cover and summary',
      'Problem',
      'Solution and value',
      'Market and competition',
      'Business model and go-to-market',
      'Traction, roadmap, risks and team',
    ],
  },

  judging: {
    tag: 'JUDGING',
    before: 'How Teams Are',
    gold: 'Judged',
    after: '',
    sub: 'Each entry is scored out of 100.',
    criteria: [
      { name: 'Feasibility and business model', weight: 20 },
      { name: 'Problem and market', weight: 15 },
      { name: 'Innovation and value', weight: 15 },
      { name: 'Financial awareness', weight: 15 },
      { name: 'Presentation', weight: 15 },
      { name: 'Risk', weight: 10 },
      { name: 'Team', weight: 10 },
    ],
  },

  prizes: {
    tag: 'RECOGNITION',
    before: 'Prizes and',
    gold: 'Certificates',
    after: '',
    cards: [
      { label: 'Finalist certificate', value: 'Top 10 teams' },
      { label: 'Winner certificate', value: 'Top 3 teams' },
    ],
    notes: [
      'A Round 01 entry alone does not earn a certificate.',
      'Prize details: To be announced.',
      'Funding is never guaranteed. Any investment is at the investors’ discretion.',
    ],
  },

  faq: {
    tag: 'FAQ',
    before: 'Frequently Asked',
    gold: 'Questions',
    after: '',
    items: [
      { q: 'Can I join alone?', a: 'Yes. Teams have 1 to 5 members.' },
      { q: 'Do we need a prototype?', a: 'No. Strong, feasible ideas without a prototype are equally eligible.' },
      { q: 'Can I submit a Drive or YouTube link?', a: 'No. Submit only one ZIP file, uploaded through the registration form.' },
      { q: 'My ZIP is over 100 MB. What should I do?', a: 'Re-encode the video at a smaller size, keeping it clear.' },
      { q: 'When should we upload?', a: 'Upload early, at least 12 to 24 hours before closing.' },
      { q: 'Can I change my submission?', a: 'Yes, until 27 December. Contact the Program Co-Leads.' },
      { q: 'Can we replace a team member?', a: 'Only for documented emergencies, by written request by 25 December.' },
      { q: 'Can we reuse an earlier idea?', a: 'Yes, if your team fully owns it and it is not an operating business.' },
      { q: 'Who owns the idea?', a: 'Your team keeps 100% of it.' },
      {
        q: 'Is my submission confidential?',
        a: 'Proposals and videos are seen only by organisers and judges. Team names, project titles and event photos may be used for promotion unless you opt out in writing.',
      },
      { q: 'Is funding guaranteed?', a: 'No. Any investment is at the investors’ discretion.' },
    ],
  },

  register: {
    tag: 'REGISTRATION',
    before: 'Register Your',
    gold: 'Team',
    after: '',
    status: 'Registration opens soon',
    note: 'The registration form will appear here when it opens.',
  },

  help: {
    tag: 'HELP',
    before: 'Need',
    gold: 'Help',
    after: '',
    sub: 'Contact the Program Co-Leads.',
    // Matched by role in contacts.js, so numbers are kept in one place.
    roles: ['Program Co-Lead 01', 'Program Co-Lead 02'],
  },
}
