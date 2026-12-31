// Static checks for the site structure (no browser, no network): node scripts/test-site.mjs  (npm run test:site)
//  - every page route in src/main.jsx has a Vercel rewrite, so a refresh works
//  - every internal link in the content files goes to a real page, a real file, or a real section id
//  - one shared header and footer; every page uses the shared layout
//  - no text promises an email or self-editing; the browser deadline equals the server default
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs'
import { event } from '../src/content/event.js'
import { nav, navCta, hero, footer, homeCards, venue } from '../src/content/event.js'
import { ppPage, ppForm, ppSubmitPage, proposalPortalOpen, submissionsCloseAt, registrationOpen, registrationRules } from '../src/content/pitchperfect.js'
import { universities, OTHER_UNIVERSITY } from '../src/content/universities.js'
import { schedule } from '../src/content/schedule.js'
import { webinarStatus } from '../src/lib/webinar.js'
import { awareness } from '../src/content/awareness.js'
import { faq } from '../src/content/faq.js'
import { DEFAULT_DEADLINE } from '../api/_lib/pp.js'
import { LIMITS, PROTOTYPE_TYPES, PROTOTYPE_OTHER, PROTOTYPE_NONE } from '../src/lib/validation.js'
import { webinarsPage } from '../src/content/event.js'

let pass = 0
let fail = 0
const check = (name, cond, detail = '') => {
  if (cond) { pass++; console.log(`  PASS  ${name}`) } else { fail++; console.log(`  FAIL  ${name} ${detail}`) }
}
const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8')
const walk = (dir) => readdirSync(new URL('../' + dir, import.meta.url), { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? walk(`${dir}/${d.name}`) : [`${dir}/${d.name}`]))

console.log('\nRoutes and rewrites')
const main = read('src/main.jsx')
const routes = [...main.matchAll(/^\s*'(\/[^']*)':\s*\w+,/gm)].map((m) => m[1])
check('main.jsx lists the 5 pages', JSON.stringify(routes) === JSON.stringify(['/', '/webinars', '/pitch-perfect', '/pitch-perfect/register', '/pitch-perfect/submit']), JSON.stringify(routes))
const rewrites = JSON.parse(read('vercel.json')).rewrites.map((r) => r.source)
const covered = (route) => rewrites.some((src) => src === route || (src.endsWith('/:path*') && (route === src.slice(0, -7) || route.startsWith(src.slice(0, -6)))))
for (const r of routes.filter((x) => x !== '/')) check(`rewrite covers ${r}`, covered(r), JSON.stringify(rewrites))
check('no rewrite touches /api or static files', rewrites.every((s) => !s.startsWith('/api') && !s.includes('.') && s !== '/(.*)'), JSON.stringify(rewrites))

console.log('\nLinks go somewhere real')
// (section ids on the home page: id="x" in the section files, plus the default `id = 'x'` of the shared Faq section)
const homeIds = new Set(walk('src/components/sections').flatMap((f) => [...read(f).matchAll(/\bid(?:="|\s*=\s*')([\w-]+)["']/g)].map((m) => m[1])))
const hrefs = []
const add = (label, href) => hrefs.push([label, href])
nav.forEach((n) => (n.children ? n.children.filter((c) => !c.disabled).forEach((c) => add(`nav ${c.label}`, c.href)) : add(`nav ${n.label}`, n.href)))
add('header button', navCta.href)
add('hero primary', hero.primaryCta.href); add('hero secondary', hero.secondaryCta.href)
footer.links.forEach((l) => add(`footer ${l.label}`, l.href))
homeCards.items.filter((c) => c.cta).forEach((c) => add(`card ${c.title}`, c.cta.href))
add('pp register button', ppPage.registerCta.href); add('rules link', ppPage.register.rulesLink.href)
const ppSections = read('src/components/pitchperfect/Sections.jsx')
for (const [label, href] of hrefs) {
  const [path, hash] = href.split('#')
  const known = routes.includes(path || '/')
  const anchored = !hash || ((path === '/' || path === '') && homeIds.has(hash)) || (path === '/pitch-perfect' && ppSections.includes(`id="${hash}"`))
  check(`${label} -> ${href}`, known && anchored, known ? `(no section id "${hash}" on that page)` : '(unknown page)')
}
const bookletFile = existsSync(new URL('../public' + ppPage.booklet.href, import.meta.url))
check(`booklet button (${ppPage.booklet.show ? 'shown' : 'hidden'}) matches the file (${bookletFile ? 'exists' : 'missing'}) when built`, ppPage.booklet.show === false || bookletFile, 'the button is on but the file is missing')

console.log('\nOne shared header and footer')
const pages = walk('src/components/pages').filter((f) => f.endsWith('Page.jsx'))
check('5 page files', pages.length === 5, pages.join(','))
for (const f of pages) check(`${f.split('/').pop()} uses SiteLayout`, /<SiteLayout\b/.test(read(f)))
const importers = walk('src').filter((f) => /\.jsx?$/.test(f)).filter((f) => /[./](Header|Footer)\.jsx'/.test(read(f)))
check('Header and Footer are imported only by SiteLayout', importers.length === 1 && importers[0].endsWith('SiteLayout.jsx'), importers.join(','))
check('old App.jsx is gone', !existsSync(new URL('../src/App.jsx', import.meta.url)))

console.log('\nOpening animation (index.html)')
const indexHtml = read('index.html')
check('intro overlay exists and is hidden from screen readers', /<div id="intro" aria-hidden="true">/.test(indexHtml))
check('plays on arrival from outside (referrer check), inside try/catch', /document\.referrer/.test(indexHtml) && /origin === location\.origin/.test(indexHtml) && /try\s*\{[\s\S]*document\.referrer[\s\S]*\}\s*catch/.test(indexHtml))
check('no "first visit only" rule: nothing is stored', !/localStorage|sessionStorage|ls_intro_seen/.test(indexHtml))
check('skipped for reduced motion in the script and in CSS', /prefers-reduced-motion: reduce\)"\)\.matches/.test(indexHtml) && /@media \(prefers-reduced-motion: reduce\)\s*\{\s*#intro\s*\{\s*display:\s*none/.test(indexHtml))
check('never on /pitch-perfect/register or /pitch-perfect/submit', /"\/pitch-perfect\/register"/.test(indexHtml) && /"\/pitch-perfect\/submit"/.test(indexHtml))
check('tap or key skips it, with a 1.7 s fail-safe', /pointerdown/.test(indexHtml) && /keydown/.test(indexHtml) && /setTimeout\(end,\s*1700\)/.test(indexHtml))
check('uses the existing logo file, no new image or outside script', /src="\/images\/leadspring-logo\.svg"/.test(indexHtml) && !/<script[^>]+src="https?:/.test(indexHtml))

console.log('\nDiscover Track teaser, venue link, downloads')
const dt = homeCards.items.find((i) => i.title === 'Discover Track')
check('Discover Track is the 3rd home card, after the other two', homeCards.items.length === 3 && homeCards.items[2] === dt)
check('teaser text and label are exactly as agreed', dt && dt.label === 'Coming soon' && dt.text === 'Something new is on the way. Stay tuned.')
check('teaser has no link or button', dt && !dt.cta && !('href' in dt))
const dtNav = nav.find((n) => n.children).children.find((c) => /Discover Track/.test(c.label))
check('Events menu has "Discover Track (Coming soon)", disabled, no href', dtNav && dtNav.label === 'Discover Track (Coming soon)' && dtNav.disabled === true && !dtNav.href)
const srcFiles = [...walk('src'), 'index.html', 'package.json'].filter((f) => /\.(jsx?|html|json|css)$/.test(f))
const dtHits = srcFiles.filter((f) => /discover track/i.test(read(f)))
check('"Discover Track" appears only in src/content/event.js', dtHits.length === 1 && dtHits[0] === 'src/content/event.js', dtHits.join(','))
check('no date, venue, time or activity next to the teaser', !/discover track[^\n]{0,200}(\d{4}|venue|workshop|hackathon|compet)/i.test(read('src/content/event.js')))
check('map link is stored once, in event.js', venue.mapUrl === 'https://maps.app.goo.gl/4qwL2Snw6n5BU6Lz7' && srcFiles.filter((f) => read(f).includes('maps.app.goo.gl')).join() === 'src/content/event.js')
check('venue name is "SLIIT Malabe Campus"', venue.name === 'SLIIT Malabe Campus')
const vl = read('src/components/ui/VenueLink.jsx')
check('venue link opens in a new tab with noopener noreferrer, no embedded map', /target="_blank"/.test(vl) && /rel="noopener noreferrer"/.test(vl) && !/<iframe/.test(vl))
check('venue is shown through VenueLink (hero + timeline), not as plain text', (read('src/components/pitchperfect/Sections.jsx').match(/<VenueLink/g) || []).length === 2 && !/SLIIT Malabe/.test(read('src/content/pitchperfect.js')))
const downloads = [ppPage.booklet, ppPage.template]
for (const f of downloads) {
  const url = new URL('../public' + f.href, import.meta.url)
  const size = existsSync(url) ? `${(statSync(url).size / 1048576).toFixed(1)} MB` : 'missing'
  check(`${f.label}: shown, file exists, type and size are right (${f.type}, ${f.size})`, f.show === true && size === f.size && f.href.endsWith('.' + f.type.toLowerCase()), `(file is ${size})`)
  check(`${f.label}: path is written once`, srcFiles.filter((x) => read(x).includes(f.href)).join() === 'src/content/pitchperfect.js')
}
const dl = read('src/components/ui/Downloads.jsx')
check('download buttons are outlined, have a file icon and the download attribute', /variant="ghost" download/.test(dl) && /<FileIcon \/>/.test(dl) && /<a href=\{f\.href\} download/.test(dl))
check('Resources block follows the callout on /pitch-perfect', /<PpCallout \/>\s*<PpResources \/>/.test(read('src/components/pages/PitchPerfectPage.jsx')))
check('register and submit pages link to the downloads', /DownloadLine text=\{r\.downloadsLine\}/.test(read('src/components/pages/RegisterPage.jsx')) && ppPage.register.downloadsLine === 'Read the booklet before you register.' && /DownloadLine text=\{t\.templateLine\}/.test(read('src/components/registration/ProposalForm.jsx')))
check('Events menu has "Booklet & template" -> /pitch-perfect#resources', nav.find((n) => n.children).children.some((c) => c.label === 'Booklet & template' && c.href === '/pitch-perfect#resources'))
check('FAQ answers where to find the booklet and template, with both links', ppPage.faq.items.some((i) => i.q === 'Where can I find the booklet and template?' && i.files.length === 2))
check('consent wording is exact and "booklet" is a download link; data-use note is kept', ppForm.consent === 'I have read the booklet and agree to the competition rules' && /store your details and files/.test(ppForm.dataNote) && /href=\{ppPage\.booklet\.href\} download[^>]*>booklet</.test(read('src/components/registration/PitchPerfectForm.jsx')))
check('timeline has the six agreed dates', ppPage.timeline.items.map((i) => i.date).join() === '17 Dec 2026,8 Jan 2027,10 Jan 2027,11 Jan 2027,16 Jan 2027,23 Jan 2027')
check('deadline is 10 January 2027, 23:59:59 Sri Lanka time', submissionsCloseAt === '2027-01-10T23:59:59+05:30')

console.log('\nProposal only, pitching competition, registration rules')
const textFiles = [...walk('src'), ...walk('api'), ...walk('apps-script'), 'index.html', 'README.md'].filter((f) => /\.(jsx?|html|md|gs|json)$/.test(f))
// The FAQ may say plainly that no video is needed (V2 booklet FAQ); nothing else may mention video.
const faqVideoOk = (t) => t.replace(/Do we need a video\?/g, '').replace(/No video is needed\./g, '')
const banned = textFiles.flatMap((f) => [...faqVideoOk(read(f)).matchAll(/\b(videos?|zip|zipped|presenters?|youtube|shark\s*tank)\b/gi)].map((m) => `${f}: ${m[0]}`))
// Apps Script may mention the old header "ZIP File ID" once, for the one-time rename (see OLD_PROPOSAL_HEADER).
const bannedReal = banned.filter((b) => !/Code\.gs: ZIP$/.test(b))
check('no mention of video, ZIP, presenters, YouTube or Shark Tank in site, API or content', bannedReal.length === 0, bannedReal.slice(0, 5).join(' | '))
check('Apps Script mentions ZIP only for renaming the old header', banned.filter((b) => /Code\.gs/.test(b)).length <= 3 && read('apps-script/Code.gs').split('\n').filter((l) => /zip/i.test(l)).every((l) => /OLD_PROPOSAL_HEADER|ZIP File ID/.test(l)))
check('proposal limit is 20 MB, PDF, in browser and server code', /proposalBytes: 20 \* 1024 \* 1024/.test(read('src/lib/validation.js')) && /PROPOSAL_MAX = 20971520/.test(read('apps-script/Code.gs')) && /\.pdf\$\/i/.test(read('src/lib/validation.js')))
check('submission section asks for one PDF proposal only', ppPage.submit.items.length === 1 && ppPage.submit.items[0].title === 'Proposal' && /20 MB/.test(ppPage.submit.intro))
const allRules = [
  /Each team can register only once/i,
  /Team members and team details are locked after you register/i,
  /Use the proposal page with your team ID and secret code to submit or replace your proposal until the deadline\. Lost your code\? Contact the Program Co-Leads/i,
  /For emergencies, such as illness or a member being unable to take part, send a written request with supporting proof to the Program Co-Leads by 8 January 2027/i,
]
const rulesList = registrationRules.join(' | ')
check('the 4 registration rules are written once, exactly as agreed', registrationRules.length === 4 && allRules.every((re, i) => re.test(registrationRules[i])), rulesList)
const usesRules = (f) => /registrationRules/.test(read(f))
check('rules shown on the register page', usesRules('src/components/pages/RegisterPage.jsx'))
check('rules shown beside the consent checkbox', usesRules('src/components/registration/PitchPerfectForm.jsx') && /registration rules/i.test(ppForm.dataNote))
check('success screen has the 4 "Please remember" points', ppForm.success.remember.length === 4 && /Lost your code\? Contact the Program Co-Leads/.test(ppForm.success.remember[2]) && /by 8 January 2027/.test(ppForm.success.remember[3]) && /ppForm|t\.success/.test(read('src/components/registration/Panels.jsx')))
const faqText = JSON.stringify(ppPage.faq.items)
check('FAQ answers the 4 rules', /can register only once/i.test(faqText) && /locked after you register/i.test(faqText) && /Can I replace my proposal/.test(faqText) && /team ID and secret code/i.test(faqText) && /Lost your code\? Contact the Program Co-Leads/i.test(faqText) && /supporting proof to the Program Co-Leads by 8 January 2027/i.test(faqText))
check('no text still says a submission or details can be changed by the team', !/change (my|your|our) (submission|details)|edit your submission|Change my details/i.test(JSON.stringify({ ppPage, ppForm }) + read('src/components/registration/PitchPerfectForm.jsx')))

console.log('\nUniversity drop-down')
check('list has at least 25 universities, no duplicates, no empty names', universities.length >= 25 && new Set(universities.map((u) => u.toLowerCase())).size === universities.length && universities.every((u) => u.trim() === u && u.length >= 2 && u.length <= 100))
check('list is sorted A to Z', JSON.stringify(universities) === JSON.stringify([...universities].sort((a, b) => a.localeCompare(b, 'en'))))
check('the "Other" marker cannot clash with a real name', !universities.includes(OTHER_UNIVERSITY))
check('form uses the drop-down and the "Other" box', /universities\.map/.test(read('src/components/registration/PitchPerfectForm.jsx')) && /OTHER_UNIVERSITY/.test(read('src/components/registration/PitchPerfectForm.jsx')))

console.log('\nWebinar 02 date, no Shark Tank, awareness session')
const w2 = schedule.find((w) => w.n === '02')
check('Webinar 02 date is 21 Dec 2026', w2.date === '21 Dec 2026', w2.date)
check('Webinar 02 closes at 19:00 on 21 Dec (same time as before)', w2.closesAt === '2026-12-21T19:00:00+05:30', w2.closesAt)
check('Webinar 02 is still open before that moment and closed from it', webinarStatus(w2, new Date('2026-12-21T18:59:59+05:30').getTime()) !== 'closed' && webinarStatus(w2, new Date('2026-12-21T19:00:00+05:30').getTime()) === 'closed' && webinarStatus(w2, new Date('2026-12-17T20:00:00+05:30').getTime()) !== 'closed')
const oldDates = [...walk('src'), ...walk('api'), ...walk('apps-script'), 'index.html', '.env.example'].filter((f) => /\b(14|25|27|28) Dec|\b[13] Jan(uary)? 2027|\b8 Jan(uary)? 2027[^\n]*Top 10|2026-12-27|2027-01-03/.test(read(f)))
check('no old Pitch Perfect date is left in the site, API or Apps Script', oldDates.length === 0, oldDates.join(','))
const sharkHits = [...walk('src'), ...walk('api'), ...walk('apps-script'), 'index.html', 'README.md'].filter((f) => /\.(jsx?|html|md|gs|json|css)$/.test(f)).filter((f) => /shark|\btank\b/i.test(read(f)))
check('no "shark" or "tank" anywhere in the site, API or Apps Script', sharkHits.length === 0, sharkHits.join(','))
check('Pitch Perfect is described as a pitching competition', /pitching competition/.test(homeCards.items.find((i) => i.title === 'Pitch Perfect').text))
check('awareness card: exact text, no date, link, time or venue', awareness.title === 'Pitch Perfect Awareness Session' && awareness.text === 'Learn what Pitch Perfect is and how to take part.' && awareness.dateTba === 'Date to be announced.' && awareness.date === '' && !Object.keys(awareness).some((k) => /href|link|url|time|venue/i.test(k)))
const an = read('src/components/ui/AwarenessNote.jsx')
check('awareness card is plain text: no link, button or click handler', !/<a\b|<button|onClick|href=|Button/.test(an))
check('awareness card is on the home page and on /pitch-perfect', /AwarenessNote/.test(read('src/components/sections/EventCards.jsx')) && /<PpAwareness/.test(read('src/components/pages/PitchPerfectPage.jsx')))
check('Events dropdown has no "Awareness Session" item (kept out on purpose)', !nav.find((n) => n.children).children.some((c) => /awareness/i.test(c.label)))

console.log('\nContent rules')
check('Webinar 03 date is "To be announced"', schedule.find((w) => w.n === '03').date === 'To be announced')
check('3 webinars', schedule.length === 3)
const allText = JSON.stringify({ event, hero, nav, footer, homeCards, ppPage, ppForm, schedule, faq })
const promises = allText.match(/confirmation e-?mail|we will e-?mail|will receive an e-?mail|check your inbox|e-?mail (you|the team)|edit your submission|edit link|change it yourself/gi)
check('no text promises an email or self-editing', !promises, String(promises))
check('browser deadline equals the server default deadline', submissionsCloseAt === DEFAULT_DEADLINE, `${submissionsCloseAt} vs ${DEFAULT_DEADLINE}`)
check('registrationOpen is a boolean', typeof registrationOpen === 'boolean')
console.log(`        (registrationOpen is ${registrationOpen}; booklet button is ${ppPage.booklet.show ? 'shown' : 'hidden'} in this run)`)


console.log('\nRound 01 booklet V2')
const ppAll = JSON.stringify({ ppPage, ppForm, registrationRules })
const formSrc = read('src/components/registration/PitchPerfectForm.jsx')
check('team size is 1 to 4 (validation, form text, Apps Script)', LIMITS.maxMembers === 4 && /MAX_MEMBERS = 4/.test(read('apps-script/Code.gs')) && /1 to 4/.test(ppAll) && !/1 to 5|up to four teammates|6 to 9/i.test(ppAll + formSrc))
check('tagline is "From Ideas to Impact" and the old one is gone', /From Ideas to Impact/.test(JSON.stringify({ event, homeCards, ppPage })) && !/Investment/i.test(ppAll + JSON.stringify({ event, homeCards })))
check('prototype list has the 9 agreed choices: "No prototype yet" first, "Other" last', PROTOTYPE_TYPES.length === 9 && PROTOTYPE_TYPES[0] === PROTOTYPE_NONE && PROTOTYPE_NONE === 'No prototype yet (business proposal only)' && PROTOTYPE_TYPES[8] === PROTOTYPE_OTHER && PROTOTYPE_OTHER === 'Other')
check('Apps Script has the same prototype choices', PROTOTYPE_TYPES.filter((t) => t !== PROTOTYPE_NONE).every((t) => read('apps-script/Code.gs').includes(`'${t}'`)) && read('apps-script/Code.gs').includes(`var PROTOTYPE_NONE = '${PROTOTYPE_NONE}'`))
check('form: prototype type drop-down (default "No prototype yet") and Other text; NO prototype checkbox', /fieldId\('prototypeType'\)/.test(formSrc) && /fieldId\('prototypeOther'\)/.test(formSrc) && /useState\(PROTOTYPE_NONE\)/.test(formSrc) && !/fieldId\('prototype'\)/.test(formSrc) && !/setPrototype\(/.test(formSrc))
check('a prototype is not required anywhere (wording, form, API, Apps Script)', !/mandatory|strictly|must have a (working )?prototype|working prototype or MVP \(|Please confirm that your team has/i.test(ppAll + formSrc + read('src/lib/validation.js') + read('api/pp/start.js') + read('apps-script/Code.gs')) && !/prototype: true|d\.prototype !== true/.test(read('api/pp/start.js') + read('apps-script/Code.gs')))
check('eligibility says a business proposal is enough and a prototype is encouraged', /business proposal is enough/.test(JSON.stringify(ppPage.who)) && /highly encouraged/.test(JSON.stringify(ppPage.who)) && /registered commercial entities/.test(ppPage.who.notEligible) && /revenue-generating/.test(ppPage.who.notEligible))
check('FAQ "Do we need a prototype?" has the agreed answer', ppPage.faq.items.some((i) => i.q === 'Do we need a prototype?' && i.a === 'No. A strong business proposal is enough. A prototype or MVP is highly encouraged if you have one, shown in Section 3 of your proposal.'))
check('proposal Section 3 keeps its name and says prototype evidence is optional', ppPage.submit.proposal[2] === 'Solution, Prototype & Value Proposition' && /encouraged where available, and optional/.test(ppPage.submit.proposalNote))
check('judging gives no bonus or advantage for a prototype (it says so, and only that)', !/extra marks|advantage|extra points/i.test(JSON.stringify(ppPage.judging)) && /prototype \(if available\)[^"]*no bonus marks/i.test(JSON.stringify(ppPage.judging.notes)) && !/bonus/i.test(JSON.stringify(ppPage.judging.notes).replace(/no bonus marks/gi, '')))
check('API forwards the prototype fields', /prototypeType/.test(read('api/pp/start.js')) && /prototypeOther/.test(read('api/pp/start.js')))
check('new sheet columns are appended at the END of the header list (older columns never move)', /'Prototype Type', 'Prototype Details',[^\n]*\n\s*'Proposal Status', 'Proposal Submitted At', 'Code Hash', 'Failed Attempts', 'Locked Until'[^\n]*\n\]/.test(read('apps-script/Code.gs')) && /'Folder ID', 'Proposal File ID', 'Confirmation Email'/.test(read('apps-script/Code.gs')))
check('proposal: 12 to 15 pages, A4, English, 20 MB, 6 sections', /12 to 15/.test(ppAll) && /A4/.test(ppAll) && /English/.test(ppAll) && /20 MB/.test(ppAll) && ppPage.submit.proposal.length === 6)
check('no code counts PDF pages (page limit is text only)', !/page ?count|numPages|pdf-lib|pdfjs/i.test(read('src/lib/validation.js') + formSrc + read('api/pp/start.js') + read('apps-script/Code.gs')))
check('deadline is shown as 10 January 2027 with no time', /10 January 2027/.test(ppAll) && !/11:59|23:59/.test(ppAll))
check('webinar 02 is Beyond Checkmate (From Idea to Enterprise), 21 Dec 2026, 7:00 PM to 8:30 PM', schedule[1].name === 'Beyond Checkmate (From Idea to Enterprise)' && schedule[1].date === '21 Dec 2026' && schedule[1].time === '7:00 PM to 8:30 PM')
check('webinars page tagline is "Forge: Make Your Move, Shape Your Future" and appears nowhere else', webinarsPage.tagline === 'Forge: Make Your Move, Shape Your Future' && !/Forge: Make/.test(JSON.stringify({ homeCards, ppPage, hero, ppForm })))
const wt = ppPage.judging.criteria
check('judging weights sum to 100 and are 15/15/20/15/10/10/15', wt.reduce((a, c) => a + c.weight, 0) === 100 && wt.map((c) => c.weight).join('/') === '15/15/20/15/10/10/15')
check('judging names the tie-break order and says the panel decision is final', /Feasibility, then Problem & Market, then Innovation/.test(JSON.stringify(ppPage.judging.notes)) && /decision is final/.test(JSON.stringify(ppPage.judging.notes)))
check('FAQ has the V2 answers', ['join alone', 'need a prototype', 'need a video', 'submit a link', 'over 20 MB', 'When should we upload', 'owns the idea', 'confidential', 'certificates', 'judges the Grand Finale'].every((k) => new RegExp(k, 'i').test(JSON.stringify(ppPage.faq.items))))

console.log('\nWebinar 02 link, proposal page, secret code')
const w2b = schedule.find((w) => w.n === '02')
const W2_LINK = 'https://docs.google.com/forms/d/e/1FAIpQLSe2FcjgHzDcc9jyaH7h6-UlSchHarA_cBk2VYWJ2WNPr1zfdw/viewform?usp=header'
check('Webinar 02 registration link is stored once, in schedule.js', w2b.link === W2_LINK && srcFiles.filter((f) => read(f).includes('1FAIpQLSe2FcjgHzDcc9jyaH7h6')).join() === 'src/content/schedule.js')
check('Webinar 02 button is ACTIVE before closesAt and CLOSED from 7:00 PM on 21 Dec 2026', webinarStatus(w2b, new Date('2026-12-20T10:00:00+05:30').getTime()) === 'open' && webinarStatus(w2b, new Date('2026-12-21T18:59:59+05:30').getTime()) === 'open' && webinarStatus(w2b, new Date('2026-12-21T19:00:00+05:30').getTime()) === 'closed' && webinarStatus(w2b, new Date('2026-12-22T09:00:00+05:30').getTime()) === 'closed')
const wa = read('src/components/ui/WebinarAction.jsx')
check('active button opens in a new tab with noopener noreferrer; "closed" and "Opens soon" are plain text, not links', /target="_blank"/.test(wa) && /rel="noopener noreferrer"/.test(wa) && /<span className=\{muted\}>Registration closed/.test(wa) && /<span className=\{muted\}>Opens soon/.test(wa))
const w3 = schedule.find((w) => w.n === '03')
check('Webinar 03: name, date "To be announced", no link, stays "Opens soon"', w3.name === 'Beyond the Board (Managing & Growing a Business)' && w3.date === 'To be announced' && w3.link === '' && webinarStatus(w3, new Date('2030-01-01').getTime()) === 'soon')
check('proposalPortalOpen exists, is a boolean, and is separate from registrationOpen', typeof proposalPortalOpen === 'boolean' && /export const proposalPortalOpen/.test(read('src/content/pitchperfect.js')))
console.log(`        (proposalPortalOpen is ${proposalPortalOpen})`)
check('/pitch-perfect "Submit / Replace proposal" button, the Events item and the home-card link show only when proposalPortalOpen is true; no second button in the top bar', ppPage.submitCta.label === 'Submit / Replace proposal' && ppPage.submitCta.show === proposalPortalOpen && /c\.submitCta\.show/.test(read('src/components/pitchperfect/Sections.jsx')) && !nav.some((n) => n.href === '/pitch-perfect/submit') && !JSON.stringify(navCta).includes('pitch-perfect/submit') && nav.find((n) => n.children).children.some((c) => c.href === '/pitch-perfect/submit') === proposalPortalOpen && homeCards.items.find((i) => i.title === 'Pitch Perfect').sub?.href === (proposalPortalOpen ? '/pitch-perfect/submit' : undefined))
check('the submit page says "Proposal submissions open soon" while the switch is off and "Submissions closed" after the deadline', ppSubmitPage.soonTitle === 'Proposal submissions open soon' && ppSubmitPage.closedTitle === 'Submissions closed' && /proposalPortalOpen \?/.test(read('src/components/pages/SubmitPage.jsx')))
check('the proposal page asks for Team ID, Secret code, one PDF and Turnstile', /teamId/.test(read('src/components/registration/ProposalForm.jsx')) && /code/.test(read('src/components/registration/ProposalForm.jsx')) && /TurnstileWidget/.test(read('src/components/registration/ProposalForm.jsx')) && /accept="\.pdf/.test(read('src/components/registration/ProposalForm.jsx')))
check('wrong team ID or code says exactly "Team ID or code is incorrect" (never reveals if the team exists)', /^Team ID or code is incorrect\./.test(ppSubmitPage.msg.denied) && !/exist|not found|locked for this team/i.test(ppSubmitPage.msg.denied))
check('success screen: screenshot line and "cannot show it again" are inside the code box; both buttons go to /pitch-perfect/submit', ppForm.successCode.shot === 'Take a screenshot now.' && /We cannot show it again\./.test(ppForm.successCode.warn) && !('linkNote' in ppForm.successCode) && !('shot' in ppForm.success) && (read('src/components/registration/Panels.jsx').match(/href="\/pitch-perfect\/submit"/g) || []).length === 2)
check('success screen next-step and proposal-received texts are exactly as agreed', ppForm.successCode.next.none.join('') === 'You registered without a proposal. Submit it before 10 January 2027 using your team ID and secret code.' && ppForm.successCode.next.failed.join('') === 'Your proposal upload did not finish. You are registered, so submit it before 10 January 2027 using your team ID and secret code.' && ppForm.successCode.next.button === 'Submit your proposal now' && ppForm.successCode.received.button === 'Replace proposal' && ppForm.successCode.received.text.join('') === 'Your proposal is saved. You can replace it with a new PDF until 10 January 2027, using your team ID and secret code.')
check('code is never put in a URL, storage or a log', !/localStorage|sessionStorage|location\.(search|hash)|\?code=|searchParams/.test(read('src/components/registration/ProposalForm.jsx') + read('src/components/registration/Panels.jsx') + read('src/components/registration/PitchPerfectForm.jsx')) && !/console\.(log|error|warn)\([^)]*(code|hash)/i.test(read('api/pp/complete.js') + read('api/pp/proposal-start.js') + read('api/pp/proposal-complete.js') + read('api/_lib/pp.js')))
check('only a keyed hash is stored: the API hashes with SIGNING_SECRET, Apps Script never writes the plain code', /createHmac\('sha256', process\.env\.SIGNING_SECRET\)/.test(read('api/_lib/pp.js')) && !/setValue\(code\)|\['Code'\]/.test(read('apps-script/Code.gs')))
check('Apps Script locks after 5 wrong codes for 30 minutes and compares in constant time', /MAX_WRONG_CODES = 5/.test(read('apps-script/Code.gs')) && /LOCK_MINUTES = 30/.test(read('apps-script/Code.gs')) && /safeEqual_\(stored, codeHash\)/.test(read('apps-script/Code.gs')))
check('old text "replace your proposal only by contacting the Co-Leads" is gone', !/only by contacting the Program Co-Leads|There is no self-service button/.test(JSON.stringify({ ppPage, ppForm, ppSubmitPage }) + read('apps-script/Code.gs')))
const vj = JSON.parse(read('vercel.json'))
check('vercel.json lists all 4 functions', ['start', 'complete', 'proposal-start', 'proposal-complete'].every((n) => vj.functions[`api/pp/${n}.js`]))
if (existsSync(new URL('../dist', import.meta.url))) {
  const built = walk('dist').filter((f) => /\.(js|html|css|json)$/.test(f)).map(read).join('\n')
  check('built site contains no secret names or the Apps Script address', !/APPS_SCRIPT_URL|FORM_TOKEN|SIGNING_SECRET|TURNSTILE_SECRET|script\.google\.com|macros\/s\//.test(built))
}


// ---- WhatsApp group (added with a deadline extension) ----
{
  const { whatsappGroupUrl } = await import('../src/content/event.js')
  const { ppWhatsApp } = await import('../src/content/pitchperfect.js')
  const panels = read('src/components/registration/Panels.jsx')
  const hits = () => srcFiles.filter((f) => read(f).includes('chat.whatsapp.com')).length
  check('WhatsApp link is stored once (src/content/event.js) and nowhere else in src', whatsappGroupUrl === 'https://chat.whatsapp.com/JBFOdTxyHWWG9ToUOfzUoR' && hits() === 1)
  check('WhatsApp box text is exactly as agreed', ppWhatsApp.title === 'Join our official WhatsApp group' && ppWhatsApp.text === 'All future updates about Pitch Perfect will be shared here. Every team member should join.' && ppWhatsApp.button === 'Join WhatsApp group')
  check('WhatsApp links open in a new tab with noopener noreferrer, box sits between the next-step box and "Please remember"', /target="_blank"\s+rel="noopener noreferrer"/.test(panels) && panels.indexOf('<WhatsAppBox />') > panels.indexOf('c.next.button') && panels.indexOf('<WhatsAppBox />') < panels.indexOf('s.rulesTitle'))
  check('WhatsApp box is on the proposal success screen and the /pitch-perfect hero line exists', /<WhatsAppBox compact/.test(read('src/components/registration/ProposalForm.jsx')) && /ppWhatsApp\.lineLink/.test(read('src/components/pitchperfect/Sections.jsx')))
  check('FAQ has "How will we get updates?"', ppPage.faq.items.some((i) => i.q === 'How will we get updates?' && i.a === 'Join our official WhatsApp group. All Pitch Perfect updates will be shared there.'))
}


// ---- "Proposal not ready yet?" callout ----
{
  const { ppCallout } = await import('../src/content/pitchperfect.js')
  const { contacts } = await import('../src/content/contacts.js')
  const cal = read('src/components/ui/RegisterCallout.jsx')
  check('callout text is exactly as agreed', ppCallout.tag === 'Proposal not ready yet?' && ppCallout.title === 'Register your team now' && ppCallout.button === 'Register your team' && ppCallout.steps[0].text === 'Interested? Secure your spot now. You can upload your proposal later, before 10 January 2027, using your team ID and secret code.' && ppCallout.steps[1].button === 'Join WhatsApp group' && ppCallout.steps[2].text === 'Questions? Contact the Program Co-Leads.')
  check('callout takes the WhatsApp link and Co-Lead numbers from content (no numbers typed in the component)', /whatsappGroupUrl/.test(cal) && /contacts\.filter/.test(cal) && !/\+94|chat\.whatsapp/.test(cal) && contacts.filter((c) => c.role === 'Program Co-Lead').length === 2)
  check('callout button and step 1 text are hidden when registrationOpen is false; one filled button only', /registrationOpen && \(\s*<div/.test(cal) && /\{registrationOpen && <p/.test(cal) && (cal.match(/<Button /g) || []).length === 1)
  check('callout is on /pitch-perfect (after the hero), the home page (own section) and the register page note', /<PpHero \/>\s*<PpCallout \/>/.test(read('src/components/pages/PitchPerfectPage.jsx')) && /<EventCards \/>\s*<HomeCallout \/>/.test(read('src/components/pages/HomePage.jsx')) && /ppCallout\.registerNote/.test(read('src/components/pages/RegisterPage.jsx')) && ppCallout.registerNote === 'No proposal yet? You can still register now and upload it later, before 10 January 2027.')
  check('register page checklist no longer repeats the "submit later" line', !ppPage.register.before_items.some((t) => /submit it later|later on the proposal page/i.test(t)))
}

console.log(`\n${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
