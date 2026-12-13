// Static checks for the site structure (no browser, no network): node scripts/test-site.mjs  (npm run test:site)
//  - every page route in src/main.jsx has a Vercel rewrite, so a refresh works
//  - every internal link in the content files goes to a real page, a real file, or a real section id
//  - one shared header and footer; every page uses the shared layout
//  - no text promises an email or self-editing; the browser deadline equals the server default
import { readFileSync, existsSync, readdirSync } from 'node:fs'
import { event } from '../src/content/event.js'
import { nav, navCta, hero, footer, homeCards, venue } from '../src/content/event.js'
import { ppPage, ppForm, submissionsCloseAt, registrationOpen, registrationRules } from '../src/content/pitchperfect.js'
import { universities, OTHER_UNIVERSITY } from '../src/content/universities.js'
import { schedule } from '../src/content/schedule.js'
import { faq } from '../src/content/faq.js'
import { DEFAULT_DEADLINE } from '../api/_lib/pp.js'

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
check('main.jsx lists the 4 pages', JSON.stringify(routes) === JSON.stringify(['/', '/webinars', '/pitch-perfect', '/pitch-perfect/register']), JSON.stringify(routes))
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
for (const [label, href] of hrefs) {
  const [path, hash] = href.split('#')
  const known = routes.includes(path || '/')
  check(`${label} -> ${href}`, known && (!hash || (path === '/' || path === '') && homeIds.has(hash)), known ? `(no section id "${hash}" on the home page)` : '(unknown page)')
}
const bookletFile = existsSync(new URL('../public' + ppPage.booklet.href, import.meta.url))
check(`booklet button (${ppPage.booklet.show ? 'shown' : 'hidden'}) matches the file (${bookletFile ? 'exists' : 'missing'}) when built`, ppPage.booklet.show === false || bookletFile, 'the button is on but the file is missing')

console.log('\nOne shared header and footer')
const pages = walk('src/components/pages').filter((f) => f.endsWith('Page.jsx'))
check('4 page files', pages.length === 4, pages.join(','))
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
check('never on /pitch-perfect/register', /"\/pitch-perfect\/register"/.test(indexHtml))
check('tap or key skips it, with a 1.7 s fail-safe', /pointerdown/.test(indexHtml) && /keydown/.test(indexHtml) && /setTimeout\(end,\s*1700\)/.test(indexHtml))
check('uses the existing logo file, no new image or outside script', /src="\/images\/leadspring-logo\.svg"/.test(indexHtml) && !/<script[^>]+src="https?:/.test(indexHtml))

console.log('\nDiscover Track teaser, venue link, booklet')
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
check('booklet.show is false', ppPage.booklet.show === false)
check('no booklet PDF in public/', !existsSync(new URL('../public/PitchPerfect_Round01_Booklet.pdf', import.meta.url)))
check('consent no longer mentions a booklet; rules are on the Pitch Perfect page', !/booklet/i.test(ppForm.consent) && /competition rules on the Pitch Perfect page/.test(ppForm.consent))
const bookletText = ['src/content/event.js', 'src/content/faq.js', 'src/content/schedule.js', 'src/content/contacts.js'].filter((f) => /booklet/i.test(read(f)))
check('no other page text mentions the booklet', bookletText.length === 0, bookletText.join(','))

console.log('\nProposal only, pitching competition, registration rules')
const textFiles = [...walk('src'), ...walk('api'), ...walk('apps-script'), 'index.html', 'README.md'].filter((f) => /\.(jsx?|html|md|gs|json)$/.test(f))
const banned = textFiles.flatMap((f) => [...read(f).matchAll(/\b(videos?|zip|zipped|presenters?|youtube|shark\s*tank)\b/gi)].map((m) => `${f}: ${m[0]}`))
// Apps Script may mention the old header "ZIP File ID" once, for the one-time rename (see OLD_PROPOSAL_HEADER).
const bannedReal = banned.filter((b) => !/Code\.gs: ZIP$/.test(b))
check('no mention of video, ZIP, presenters, YouTube or Shark Tank in site, API or content', bannedReal.length === 0, bannedReal.slice(0, 5).join(' | '))
check('Apps Script mentions ZIP only for renaming the old header', banned.filter((b) => /Code\.gs/.test(b)).length <= 3 && read('apps-script/Code.gs').split('\n').filter((l) => /zip/i.test(l)).every((l) => /OLD_PROPOSAL_HEADER|ZIP File ID/.test(l)))
check('proposal limit is 20 MB, PDF, in browser and server code', /proposalBytes: 20 \* 1024 \* 1024/.test(read('src/lib/validation.js')) && /PROPOSAL_MAX = 20971520/.test(read('apps-script/Code.gs')) && /\.pdf\$\/i/.test(read('src/lib/validation.js')))
check('submission section asks for one PDF proposal only', ppPage.submit.items.length === 1 && ppPage.submit.items[0].title === 'Proposal' && /20 MB/.test(ppPage.submit.intro))
const allRules = [
  /can register only once/i,
  /details cannot be changed after you submit/i,
  /replace your proposal until the deadline by sending the new PDF to the Program Co-Leads/i,
  /cannot attend for a valid reason, such as illness, contact the Program Co-Leads/i,
]
const rulesList = registrationRules.join(' | ')
check('the 4 registration rules are written once, exactly as agreed', registrationRules.length === 4 && allRules.every((re, i) => re.test(registrationRules[i])), rulesList)
const usesRules = (f) => /registrationRules/.test(read(f))
check('rules shown on the register page', usesRules('src/components/pages/RegisterPage.jsx'))
check('rules shown beside the consent checkbox', usesRules('src/components/registration/PitchPerfectForm.jsx') && /registration rules/i.test(ppForm.consent))
check('rules shown on the success screen', usesRules('src/components/registration/Panels.jsx'))
const faqText = JSON.stringify(ppPage.faq.items)
check('FAQ answers the 4 rules', allRules.every((re) => re.test(faqText)) || (/register only once/i.test(faqText) && /cannot be changed after you submit/i.test(faqText) && /Send the new PDF to the Program Co-Leads/i.test(faqText) && /cannot attend for a valid reason, such as illness, contact the Program Co-Leads/i.test(faqText)))
check('no text still says a submission or details can be changed by the team', !/change (my|your|our) (submission|details)|edit your submission|Change my details/i.test(JSON.stringify({ ppPage, ppForm }) + read('src/components/registration/PitchPerfectForm.jsx')))

console.log('\nUniversity drop-down')
check('list has at least 25 universities, no duplicates, no empty names', universities.length >= 25 && new Set(universities.map((u) => u.toLowerCase())).size === universities.length && universities.every((u) => u.trim() === u && u.length >= 2 && u.length <= 100))
check('list is sorted A to Z', JSON.stringify(universities) === JSON.stringify([...universities].sort((a, b) => a.localeCompare(b, 'en'))))
check('the "Other" marker cannot clash with a real name', !universities.includes(OTHER_UNIVERSITY))
check('form uses the drop-down and the "Other" box', /universities\.map/.test(read('src/components/registration/PitchPerfectForm.jsx')) && /OTHER_UNIVERSITY/.test(read('src/components/registration/PitchPerfectForm.jsx')))

console.log('\nContent rules')
check('Webinar 03 date is "To be announced"', schedule.find((w) => w.n === '03').date === 'To be announced')
check('3 webinars', schedule.length === 3)
const allText = JSON.stringify({ event, hero, nav, footer, homeCards, ppPage, ppForm, schedule, faq })
const promises = allText.match(/confirmation e-?mail|we will e-?mail|will receive an e-?mail|check your inbox|e-?mail (you|the team)|edit your submission|edit link|change it yourself/gi)
check('no text promises an email or self-editing', !promises, String(promises))
check('browser deadline equals the server default deadline', submissionsCloseAt === DEFAULT_DEADLINE, `${submissionsCloseAt} vs ${DEFAULT_DEADLINE}`)
check('registrationOpen is a boolean', typeof registrationOpen === 'boolean')
console.log(`        (registrationOpen is ${registrationOpen}; booklet button is ${ppPage.booklet.show ? 'shown' : 'hidden'} in this run)`)

console.log(`\n${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
