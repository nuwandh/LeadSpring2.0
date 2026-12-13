// Pitch Perfect: the /pitch-perfect info page, the /pitch-perfect/register page and the registration form text.
// All text here. Only facts from the Round 01 booklet / owner. Unknown = "To be announced".

// ---- /pitch-perfect page ----
const BOOKLET_ON = false

// The four registration rules. One list, shown on the register page, in the consent box and on the success screen.
export const registrationRules = [
  'A team can register only once.',
  'Team and member details cannot be changed after you submit.',
  'You can replace your proposal until the deadline by sending the new PDF to the Program Co-Leads.',
  'If a member cannot attend for a valid reason, such as illness, contact the Program Co-Leads.',
]

export const ppPage = {
  docTitle: 'Pitch Perfect: From Ideas to Investment | Lead Spring 2.0',
  // The booklet is HIDDEN for now (BOOKLET_ON = false): no button or link on any page.
  // To show it again: put the PDF at public/PitchPerfect_Round01_Booklet.pdf, set BOOKLET_ON = true, rebuild.
  // (It also needs the file to exist when the site is built, checked by vite.config.js.)
  registerCta: { label: 'Register for Pitch Perfect', href: '/pitch-perfect/register' },
  booklet: {
    show: BOOKLET_ON && typeof __BOOKLET_EXISTS__ !== 'undefined' && __BOOKLET_EXISTS__ === true,
    label: 'Download booklet (PDF)',
    href: '/PitchPerfect_Round01_Booklet.pdf',
  },

  hero: {
    badge: 'ROUND 01',
    before: 'Pitch Perfect:',
    gold: 'From Ideas',
    after: 'to Investment',
    closes: 'Submissions close 27 December 2026',
    finale: 'Finale: 23 January 2027',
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
      { date: '23 Jan 2027', text: 'Finale', venue: true },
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
    intro: 'Submit one PDF proposal, maximum 20 MB.',
    items: [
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
      { q: 'Can I submit a link to my proposal?', a: 'No. Submit only your PDF proposal, uploaded through the registration form. No external links.' },
      { q: 'My PDF is over 20 MB. What should I do?', a: 'Compress the PDF or reduce the size of the images in it, keeping the text clear.' },
      { q: 'When should we upload?', a: 'Upload early, at least 12 to 24 hours before closing.' },
      { q: 'Can we register more than once?', a: 'No. A team can register only once.' },
      { q: 'Can we change our team or member details after registering?', a: 'No. Team and member details cannot be changed after you submit, so please check them before you press Register.' },
      { q: 'Can I replace my proposal?', a: 'Yes, until the deadline. Send the new PDF to the Program Co-Leads.' },
      { q: 'What if a member cannot attend?', a: 'If a member cannot attend for a valid reason, such as illness, contact the Program Co-Leads.' },
      { q: 'Can we reuse an earlier idea?', a: 'Yes, if your team fully owns it and it is not an operating business.' },
      { q: 'Who owns the idea?', a: 'Your team keeps 100% of it.' },
      {
        q: 'Is my submission confidential?',
        a: 'Proposals are seen only by organisers and judges. Team names, project titles and event photos may be used for promotion unless you opt out in writing.',
      },
      { q: 'Is funding guaranteed?', a: 'No. Any investment is at the investors’ discretion.' },
    ],
  },

  // Closing banner at the bottom of /pitch-perfect (the form itself is on /pitch-perfect/register)
  cta: {
    tag: 'READY?',
    before: 'Register Your',
    gold: 'Team',
    after: '',
    note: 'Registration takes a few minutes. You will need your team details, a photo of each member and your PDF proposal.',
  },

  // /pitch-perfect/register
  register: {
    docTitle: 'Register for Pitch Perfect | Lead Spring 2.0',
    badge: 'ROUND 01',
    before: 'Register for',
    gold: 'Pitch Perfect',
    after: '',
    closes: 'Submissions close 27 December 2026, 11:59 PM',
    bookletLink: 'Read the booklet (PDF)',
    rulesLink: { label: 'Read the competition rules', href: '/pitch-perfect' },
    beforeTitle: 'Before you start',
    before_items: [
      'Teams have 1 to 5 members. Member 1 is the team leader.',
      'Each member needs a professional photo (JPG or PNG, up to 5 MB).',
      'One PDF proposal, up to 20 MB.',
      'Keep this page open until you see your team ID, then take a screenshot of it.',
    ],
    rulesTitle: 'Registration rules',
    status: 'Registration opens soon',
    note: 'The registration form will appear here when it opens.',
    // Shown by the form after the deadline. The server decides for real (PP_DEADLINE); this only hides the form.
    closedTitle: 'Submissions are closed',
    closedNote: 'The deadline for Round 01 has passed. If you have a question, contact the Program Co-Leads.',
  },

  help: {
    tag: 'HELP',
    before: 'Need',
    gold: 'Help',
    after: '',
    sub: 'Contact the Program Co-Leads.',
    // Everyone with this role in contacts.js (both Program Co-Leads), so numbers are kept in one place.
    roles: ['Program Co-Lead'],
  },
}

// ---- Registration form (Phase 5) ----
// Master switch. true = the registration form is shown (opened 14 Dec 2026, if this build is deployed).
// Set to false and redeploy to hide the form: the page then shows "Registration opens soon".
export const registrationOpen = true

// Browser-side deadline, only used to hide the form and show "Submissions are closed".
// The server (PP_DEADLINE on Vercel) is the real check. Keep both the same.
export const submissionsCloseAt = '2026-12-27T23:59:59+05:30'

export const ppForm = {
  intro: 'Fill in your details, choose your files, then press Register. Keep this page open until the upload finishes.',
  teamHeading: 'Your team',
  teamName: { label: 'Team name' },
  projectTitle: { label: 'Project title' },
  membersHeading: 'Team members',
  membersNote: 'Member 1 is the team leader. A team has 1 to 5 members.',
  memberTitle: (n) => (n === 1 ? 'Member 1 (team leader)' : `Member ${n}`),
  name: { label: 'Full name' },
  university: { label: 'University or academic institution' }, // choices live in src/content/universities.js
  whatsapp: { label: 'WhatsApp number', placeholder: '07XXXXXXXX' },
  email: { label: 'Email', leaderHint: 'The leader’s email identifies your team.' },
  photo: { label: 'Professional photo', hint: 'JPG or PNG, up to 5 MB.' },
  addMember: 'Add a team member',
  removeMember: 'Remove',
  filesHeading: 'Your submission',
  proposal: { label: 'Proposal (PDF)', hint: 'One PDF file, up to 20 MB.', bad: 'This does not look like a PDF file. Please save your proposal as a PDF again and choose it.' },
  choose: 'Choose file',
  change: 'Change file',
  rulesNote: 'Read the competition rules:',
  rulesPage: 'Pitch Perfect page',
  consent: 'We agree that the organisers may store these details and files to run the competition, accept the competition rules on the Pitch Perfect page, and understand the registration rules below.',
  consentRulesTitle: 'Registration rules',
  security: { label: 'Security check', needed: 'Please complete the security check above.', failed: 'The security check could not load. Check your connection, turn off any content blocker, then reload this page.', unavailable: 'Registration is not available right now. Please try again later.' },
  submit: 'Register',
  fixErrors: 'Please fix the highlighted fields.',
  upload: {
    heading: 'Uploading your submission',
    warn: 'Keep this tab open until it says you are registered.',
    starting: 'Checking your details…',
    completing: 'Confirming your files…',
    retry: 'Retry upload',
    retryConfirm: 'Try again',
  },
  success: {
    tag: 'REGISTERED',
    title: 'Your team is registered',
    idLabel: 'Your team ID',
    copy: 'Copy ID',
    copied: 'Copied',
    shot: 'Take a screenshot of this screen now and keep it. Quote your team ID if you contact the organisers.',
    rulesTitle: 'Please remember',
  },
  help: 'Need help? Call a Program Co-Lead:',
  msg: {
    network: 'We could not reach the server. Check your internet connection. Your details and files are still here.',
    error: 'Something went wrong on our side and nothing was saved. Please try again in a few minutes. Your details and files are still here.',
    busy: 'Many teams are registering right now. Please wait a minute and try again. Your details and files are still here.',
    bot: 'The security check did not pass. Please complete it again and press Register.',
    invalid: 'Some details were not accepted. Please check the highlighted fields.',
    restart: 'The upload session could not continue (it may have expired). Your details and files are still here. Complete the security check and press Register again; the files will upload again from the start.',
    duplicateTitle: 'This team is already registered',
    duplicate: 'A team with this leader email has already been registered. If this was you, your registration is complete and nothing more is needed. If you think this is a mistake, please call a Program Co-Lead. Team and member details cannot be changed after submitting. To replace your proposal before the deadline, send the new PDF to the Program Co-Leads.',
    closedTitle: 'Submissions are closed',
    closed: 'The deadline has passed, so we cannot accept this registration. Please call a Program Co-Lead if you have a question.',
    failTitle: 'We could not finish your registration',
    interrupted: 'The upload was interrupted. This can happen if your internet connection dropped. Your details are still here. Press Retry upload to continue.',
    offline: 'Your internet connection dropped, so the upload stopped. Reconnect, then press Retry upload. Your details are still here.',
    missing: 'Some files did not arrive. Press Retry upload and we will send them again.',
    completeFailed: 'All files were sent, but we could not confirm them yet. Press Try again.',
  },
}
