// Pitch Perfect: the /pitch-perfect info page, the /pitch-perfect/register page and the registration form text.
// All text here. Only facts from the Round 01 booklet / owner. Unknown = "To be announced".

// ---- /pitch-perfect page ----
// Downloads (files in public/downloads/). Each path is written once, here. `show: false` hides that file everywhere.
// After replacing a file, update `type` and `size` too (npm run test:site checks them).
const booklet = {
  show: true,
  label: 'Download booklet',
  short: 'Booklet',
  href: '/downloads/pitch-perfect-booklet.pdf',
  type: 'PDF',
  size: '3.2 MB',
  description: 'Rules, dates, judging and proposal guidance for Round 01.',
}
const template = {
  show: true,
  label: 'Download proposal template',
  short: 'Proposal template',
  href: '/downloads/pitch-perfect-proposal-template.pdf',
  type: 'PDF',
  size: '2.1 MB',
  description: 'The suggested structure for your proposal.',
}

// Master switch (kept at the top because the register buttons below depend on it).
// true  = the registration form is shown and every "Register for Pitch Perfect" button is a link.
// false = CLOSED for now: /pitch-perfect/register shows "Registration opens soon" (no form) and every register
//         button reads "Registration opens soon" and cannot be clicked. The form code is kept.
// Change it, rebuild and redeploy to switch. The server (api/pp/start) does not read this switch (it uses PP_DEADLINE).
export const registrationOpen = true
export const registrationSoonLabel = 'Registration opens soon'

// Proposal page switch (separate from registrationOpen).
// false = /pitch-perfect/submit shows "Proposal submissions open soon" and the "Submit / Replace proposal" button
//         on /pitch-perfect is hidden.
// true  = the proposal page works (team ID + secret code + PDF) and the button is shown on /pitch-perfect.
// Change it, rebuild and redeploy to switch. The server decides for real with PP_DEADLINE (it refuses uploads after it).
export const proposalPortalOpen = true

// The four registration rules. One list, shown on the register page, in the consent box and on the success screen.
export const registrationRules = [
  'Each team can register only once.',
  'Team members and team details are locked after you register.',
  'Use the proposal page with your team ID and secret code to submit or replace your proposal until the deadline. Lost your code? Contact the Program Co-Leads.',
  'For emergencies, such as illness or a member being unable to take part, send a written request with supporting proof to the Program Co-Leads by 8 January 2027.',
]

// Official WhatsApp group box (success screens) and the one-line link on /pitch-perfect.
export const ppWhatsApp = {
  title: 'Join our official WhatsApp group',
  text: 'All future updates about Pitch Perfect will be shared here. Every team member should join.',
  button: 'Join WhatsApp group',
  line: 'Registered already?',
  lineLink: 'Join our WhatsApp group for updates.',
}

// "Proposal not ready yet?" callout: /pitch-perfect (full) and home page (compact lines).
export const ppCallout = {
  tag: 'Proposal not ready yet?',
  title: 'Register your team now',
  steps: [
    { title: 'Register your team first.', text: 'Interested? Secure your spot now. You can upload your proposal later, before 10 January 2027, using your team ID and secret code.' },
    { title: 'Join our official WhatsApp group.', text: 'Get all Pitch Perfect updates as they happen.', button: 'Join WhatsApp group' },
    { title: 'Get in touch with us.', text: 'Questions? Contact the Program Co-Leads.' },
  ],
  compactLines: ['Register your team first.', 'Join our official WhatsApp group.', 'Contact the Program Co-Leads.'],
  button: 'Register your team',
  // One line above the registration form (shown only while registrationOpen).
  registerNote: 'No proposal yet? You can still register now and upload it later, before 10 January 2027.',
}

export const ppPage = {
  docTitle: 'Pitch Perfect: From Ideas to Impact | Lead Spring 2.0',
  // "Submit / Replace proposal" button on /pitch-perfect: shown only while proposalPortalOpen is true. Not in the nav.
  submitCta: { label: 'Submit / Replace proposal', href: '/pitch-perfect/submit', show: proposalPortalOpen },
  registerCta: { label: registrationOpen ? 'Register for Pitch Perfect' : registrationSoonLabel, href: '/pitch-perfect/register', disabled: !registrationOpen },
  booklet,
  template,
  // "Resources" block on /pitch-perfect (the Events menu links to /pitch-perfect#resources).
  resources: { tag: 'RESOURCES', before: 'Booklet and', gold: 'template' },

  hero: {
    badge: 'ROUND 01',
    before: 'Pitch Perfect:',
    gold: 'From Ideas',
    after: 'to Impact',
    closes: 'Submissions close 10 January 2027',
    finale: 'Grand Finale: 210 January 2027',
  },

  timeline: {
    tag: 'TIMELINE',
    before: 'Key',
    gold: 'Dates',
    after: '',
    items: [
      { date: '17 Dec 2026', text: 'Registration and submissions open' },
      { date: '8 Jan 2027', text: 'Team modification and withdrawal requests close' },
      { date: '10 Jan 2027', text: 'Registration and proposal submission close' },
      { date: '11 Jan 2027', text: 'Submissions handed over to the judging panel' },
      { date: '16 Jan 2027', text: 'Top 10 finalists announced' },
      { date: '23 Jan 2027', text: 'Physical Grand Finale', venue: true },
    ],
  },

  who: {
    tag: 'ELIGIBILITY',
    before: 'Who Can',
    gold: 'Join',
    after: '',
    items: [
      { title: 'Undergraduates', text: 'Open to undergraduates of any university in Sri Lanka.' },
      { title: 'Teams of 1 to 4', text: 'Join alone or with up to three teammates.' },
      { title: 'Early-stage, pre-commercial concepts', text: 'Only early-stage, pre-commercial student concepts are eligible. A business proposal is enough.' },
      { title: 'Prototype or MVP: encouraged', text: 'A working prototype or MVP is highly encouraged where possible. It is optional.' },
    ],
    notEligible: 'Not eligible: existing startups, registered commercial entities and already-operating, revenue-generating businesses.',
  },

  submit: {
    tag: 'SUBMISSION',
    before: 'What to',
    gold: 'Submit',
    after: '',
    intro: 'Submit one PDF proposal, maximum 20 MB. You can add it when you register or later on the proposal page, before 10 January 2027.',
    items: [
      { title: 'Proposal', text: 'A PDF of 12 to 15 pages including the cover page, A4 size.' },
    ],
    rules: ['English only.', 'No external links.'],
    proposalTitle: 'The proposal covers',
    proposalNote: 'In Section 3, prototype or MVP evidence is encouraged where available, and optional.',
    proposal: [
      'Cover Page & Executive Summary',
      'Problem Statement',
      'Solution, Prototype & Value Proposition',
      'Market Opportunity & Competition',
      'Business Model & Go-to-Market Strategy',
      'Traction, Roadmap, Risks & Team',
    ],
  },

  judging: {
    tag: 'JUDGING',
    before: 'How Teams Are',
    gold: 'Judged',
    after: '',
    sub: 'Each entry is scored out of 100.',
    criteria: [
      { name: 'Problem & Market Understanding', weight: 15 },
      { name: 'Innovation & Value Proposition', weight: 15 },
      { name: 'Feasibility & Business Model', weight: 20 },
      { name: 'Financial & Resource Awareness', weight: 15 },
      { name: 'Risk Awareness & Mitigation', weight: 10 },
      { name: 'Leadership & Team Execution', weight: 10 },
      { name: 'Presentation Delivery & Communication', weight: 15, note: 'Clarity and structure of the proposal.' },
    ],
    notes: [
      'Tie-break order: Feasibility, then Problem & Market, then Innovation.',
      'Several judges score each entry and the panel’s decision is final.',
      'A prototype (if available) can be shown in Section 3 of your proposal. It earns no bonus marks.',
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
    ],
  },

  faq: {
    tag: 'FAQ',
    before: 'Frequently Asked',
    gold: 'Questions',
    after: '',
    items: [
      { q: 'Where can I find the booklet and template?', a: 'Download them here, or from the Resources block on this page.', files: [booklet, template] },
      { q: 'Can I join alone?', a: 'Yes. Teams have 1 to 4 members.' },
      { q: 'Do we need a prototype?', a: 'No. A strong business proposal is enough. A prototype or MVP is highly encouraged if you have one, shown in Section 3 of your proposal.' },
      { q: 'Do we need a video?', a: 'No. No video is needed. Pitch Perfect is a pitching competition, and Round 01 is a written PDF proposal.' },
      { q: 'How long should the proposal be?', a: 'A PDF of 12 to 15 pages including the cover page, A4 size, in English.' },
      { q: 'Can I submit a link to my proposal?', a: 'No. Submit only your PDF proposal, uploaded on the registration form or on the proposal page. No external links.' },
      { q: 'My PDF is over 20 MB. What should I do?', a: 'Compress the PDF or reduce the size of the images in it, keeping the text clear.' },
      { q: 'Can we register without a proposal?', a: 'Yes. Register now and submit your proposal on the proposal page before 10 January 2027. Teams without a proposal by the deadline will not be evaluated.' },
      { q: 'When should we upload?', a: 'Upload early, at least 12 to 24 hours before closing.' },
      { q: 'Can we register more than once?', a: 'No. Each team can register only once.' },
      { q: 'Can we change our team or members after registering?', a: 'No. Team members and team details are locked after you register, so please check them before you press Register.' },
      { q: 'Can I replace my proposal?', a: 'Yes, until the deadline. Use the proposal page with your team ID and secret code. Lost your code? Contact the Program Co-Leads.' },
      { q: 'What is the secret code?', a: 'When you register you get a team ID and a secret code. Save the code. You need both to submit or replace your proposal, and we cannot show the code again.' },
      { q: 'What if there is an emergency?', a: 'For emergencies, such as illness or a member being unable to take part, send a written request with supporting proof to the Program Co-Leads by 8 January 2027.' },
      { q: 'Can we reuse an earlier idea or prototype?', a: 'Yes. Ideas or prototypes shown in other competitions are allowed if your team fully owns them and it is not a running business.' },
      { q: 'Who owns the idea?', a: 'Your team keeps 100% of its IP.' },
      {
        q: 'Is my submission confidential?',
        a: 'Proposals stay confidential. The organisers may use team names, project titles and public summaries for promotion unless your team opts out in writing.',
      },
      { q: 'Who gets certificates?', a: 'Certificates go to the Top 10 finalists, with extra winner certificates for the top 3. A Round 01 submission alone does not earn a certificate.' },
      { q: 'How will we get updates?', a: 'Join our official WhatsApp group. All Pitch Perfect updates will be shared there.' },
      { q: 'Who judges the Grand Finale?', a: 'An expert judging panel.' },
    ],
  },

  // Closing banner at the bottom of /pitch-perfect (the form itself is on /pitch-perfect/register)
  cta: {
    tag: 'READY?',
    before: 'Register Your',
    gold: 'Team',
    after: '',
    note: 'Registration takes a few minutes. You will need your team details and a photo of each member. Your PDF proposal can be added now or later.',
  },

  // /pitch-perfect/register
  register: {
    docTitle: 'Register for Pitch Perfect | Lead Spring 2.0',
    badge: 'ROUND 01',
    before: 'Register for',
    gold: 'Pitch Perfect',
    after: '',
    closes: 'Submissions close 10 January 2027',
    submitLink: 'Already registered? Submit your proposal →',
    downloadsLine: 'Read the booklet before you register.',
    rulesLink: { label: 'Read the competition rules', href: '/pitch-perfect' },
    beforeTitle: 'Before you start',
    before_items: [
      'Teams have 1 to 4 members. Member 1 is the team leader.',
      'A business proposal is enough. A working prototype or MVP is highly encouraged where possible, but optional.',
      'Each member needs a professional photo (JPG or PNG, up to 5 MB).',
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
// Browser-side deadline, only used to hide the form and show "Submissions are closed".
// The server (PP_DEADLINE on Vercel) is the real check. Keep both the same.
export const submissionsCloseAt = '2027-01-10T23:59:59+05:30'

export const ppForm = {
  intro: 'Fill in your details, choose your files, then press Register. Keep this page open until the upload finishes.',
  teamHeading: 'Your team',
  teamName: { label: 'Team name' },
  projectTitle: { label: 'Project title' },
  membersHeading: 'Team members',
  membersNote: 'Member 1 is the team leader. A team has 1 to 4 members.',
  memberTitle: (n) => (n === 1 ? 'Member 1 (team leader)' : `Member ${n}`),
  name: { label: 'Full name' },
  university: { label: 'University or academic institution' }, // choices live in src/content/universities.js
  whatsapp: { label: 'WhatsApp number', placeholder: '07XXXXXXXX' },
  email: { label: 'Email', leaderHint: 'The leader’s email identifies your team.' },
  photo: { label: 'Professional photo', hint: 'JPG or PNG, up to 5 MB.' },
  addMember: 'Add a team member',
  removeMember: 'Remove',
  prototypeHeading: 'Your prototype (optional)',
  prototypeType: { label: 'Prototype type (optional)', hint: 'Leave as “No prototype yet” if you only have a business proposal. A prototype or MVP is encouraged, not required.', other: 'Other' },
  prototypeOther: { label: 'Describe your prototype type', placeholder: 'For example: wearable health device', hint: '2 to 100 characters.' },
  filesHeading: 'Your proposal (optional)',
  proposal: { label: 'Proposal (PDF, optional)', hint: 'One PDF file, up to 20 MB, 12 to 15 pages. You can also submit it later on the proposal page.', bad: 'This does not look like a PDF file. Please save your proposal as a PDF again and choose it.' },
  choose: 'Choose file',
  change: 'Change file',
  rulesNote: 'Read the competition rules:',
  rulesPage: 'Pitch Perfect page',
  consent: 'I have read the booklet and agree to the competition rules',
  dataNote: 'The organisers may store your details and files to run the competition. Please also read the registration rules below.',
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
    tag: 'Registered',
    title: 'Your team is registered',
    idLabel: 'Your team ID',
    copy: 'Copy ID',
    copied: 'Copied',
    rulesTitle: 'Please remember',
    remember: [
      'Each team can register only once.',
      'Team members and details are locked after you register.',
      'Lost your code? Contact the Program Co-Leads.',
      'Emergencies such as illness: send a written request with proof to the Program Co-Leads by 8 January 2027.',
    ],
  },
  successCode: {
    idLabel: 'Your secret code',
    copy: 'Copy code',
    shot: 'Take a screenshot now.',
    warn: 'You need your team ID and this code to submit or replace your proposal. We cannot show it again.',
    gone: 'Your secret code was shown when this team first registered and cannot be shown again. If you lost it, contact the Program Co-Leads.',
    // Text is split around the date so the date can be bold: [before, bold, after].
    next: {
      tag: 'Next step',
      title: 'Submit your proposal',
      none: ['You registered without a proposal. Submit it before ', '10 January 2027', ' using your team ID and secret code.'],
      failed: ['Your proposal upload did not finish. You are registered, so submit it before ', '10 January 2027', ' using your team ID and secret code.'],
      button: 'Submit your proposal now',
      note: 'Teams without a proposal by the deadline will not be evaluated.',
    },
    received: {
      title: 'Proposal received',
      text: ['Your proposal is saved. You can replace it with a new PDF until ', '10 January 2027', ', using your team ID and secret code.'],
      button: 'Replace proposal',
    },
  },
  msg: {
    network: 'We could not reach the server. Check your internet connection. Your details and files are still here.',
    error: 'Something went wrong on our side and nothing was saved. Please try again in a few minutes. Your details and files are still here.',
    busy: 'Many teams are registering right now. Please wait a minute and try again. Your details and files are still here.',
    bot: 'The security check did not pass. Please complete it again and press Register.',
    invalid: 'Some details were not accepted. Please check the highlighted fields.',
    restart: 'The upload session could not continue (it may have expired). Your details and files are still here. Complete the security check and press Register again; the files will upload again from the start.',
    duplicateTitle: 'This team is already registered',
    duplicate: 'A team with this leader email has already been registered. If this was you, your registration is complete and nothing more is needed. If you think this is a mistake, please call a Program Co-Lead. Team members and team details are locked after registering. To submit or replace your proposal before the deadline, use the proposal page with your team ID and secret code. Lost your code? Contact the Program Co-Leads.',
    closedTitle: 'Submissions are closed',
    closed: 'The deadline has passed, so we cannot accept this registration. Please call a Program Co-Lead if you have a question.',
    failTitle: 'We could not finish your registration',
    interrupted: 'The upload was interrupted. This can happen if your internet connection dropped. Your details are still here. Press Retry upload to continue.',
    offline: 'Your internet connection dropped, so the upload stopped. Reconnect, then press Retry upload. Your details are still here.',
    missing: 'Some files did not arrive. Press Retry upload and we will send them again.',
    completeFailed: 'All files were sent, but we could not confirm them yet. Press Try again.',
  },
}

// ---- /pitch-perfect/submit (proposal page) ----
export const ppSubmitPage = {
  href: '/pitch-perfect/submit',
  docTitle: 'Submit your proposal | Pitch Perfect | Lead Spring 2.0',
  badge: 'ROUND 01',
  before: 'Submit your',
  gold: 'Proposal',
  after: '',
  closes: 'Submissions close 10 January 2027',
  intro: 'Enter the team ID and secret code you received when you registered, then choose your PDF proposal (A4, 12 to 15 pages including the cover page, up to 20 MB). Sending a new PDF replaces the old one, until the deadline. Lost your code? Contact the Program Co-Leads.',
  soonTitle: 'Proposal submissions open soon',
  soonNote: 'This page will accept proposals when submissions open.',
  closedTitle: 'Submissions closed',
  closedNote: 'The deadline for Round 01 has passed, so proposals can no longer be submitted or replaced. If you have a question, contact the Program Co-Leads.',
  teamId: { label: 'Team ID', placeholder: 'PP26-001' },
  code: { label: 'Secret code', placeholder: 'ABCD-EFGH-JKMN', hint: 'The 12-character code shown when you registered.' },
  proposal: { label: 'Proposal (PDF)', hint: 'One PDF file, up to 20 MB. A new file replaces the old one.' },
  templateLine: 'Use the proposal template.',
  submit: 'Submit proposal',
  uploading: 'Uploading your proposal',
  warn: 'Keep this tab open until it says your proposal was received.',
  checking: 'Checking your team ID and code…',
  confirming: 'Confirming your file…',
  retry: 'Retry upload',
  successTitle: 'Proposal received',
  successNote: 'Your proposal was saved. If you send another PDF before the deadline, it replaces this one.',
  another: 'Submit another file',
  msg: {
    denied: 'Team ID or code is incorrect. After 5 wrong tries a team is locked for 30 minutes. Lost your code? Contact the Program Co-Leads.',
    network: 'We could not reach the server. Check your internet connection and try again.',
    error: 'Something went wrong on our side and nothing was saved. Please try again in a few minutes.',
    busy: 'Many teams are submitting right now. Please wait a minute and try again.',
    bot: 'The security check did not pass. Please complete it again and press Submit proposal.',
    interrupted: 'The upload was interrupted. If your internet connection dropped, reconnect, then press Retry upload.',
    notConfirmed: 'The file did not arrive in full. Press Retry upload to send it again.',
    restart: 'The upload session could not continue (it may have expired). Complete the security check and press Submit proposal again.',
  },
}
