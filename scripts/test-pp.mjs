// Local test for the Pitch Perfect backend (api/pp/start, complete, proposal-start, proposal-complete).
//
//   node scripts/test-pp.mjs                         refusal tests, plus the whole flow against the REAL apps-script/Code.gs
//                                                    running on an in-memory fake of Sheets/Drive (scripts/lib/fake-apps-script.mjs).
//                                                    Nothing reaches Google.
//   node scripts/test-pp.mjs --live                  also runs the full flow against YOUR Apps Script
//   node scripts/test-pp.mjs --live --email me@x.com  use this leader email (the confirmation email is OFF, so it is not mailed)
//
// It mounts the two handlers on a temporary local server, so `vercel dev` is not needed.
// Turnstile: uses Cloudflare's official TEST keys (always pass / always fail). Needs internet.
// Live mode reads APPS_SCRIPT_URL and FORM_TOKEN from .env.local. It creates REAL test rows and
// Drive files (delete them afterwards). Secrets are never printed.
import http from 'node:http'
import { existsSync } from 'node:fs'
import { signToken, deriveCode, hashCode } from '../api/_lib/pp.js'
import { validateStart, validateProposalSubmit, normaliseCode, formatCode, CODE_ALPHABET, LIMITS, PROTOTYPE_TYPES, PROTOTYPE_NONE } from '../src/lib/validation.js'
import { createFakeApps } from './lib/fake-apps-script.mjs'

if (existsSync('.env.local')) process.loadEnvFile('.env.local')

const LIVE = process.argv.includes('--live')
const emailArg = process.argv.includes('--email') ? process.argv[process.argv.indexOf('--email') + 1] : process.env.PP_TEST_EMAIL
const TS_PASS = '1x0000000000000000000000000000000AA' // Cloudflare test secret: always passes
const TS_FAIL = '2x0000000000000000000000000000000AA' // Cloudflare test secret: always fails
const TEST_SIGNING = 'test-signing-secret-test-signing-secret-1234'
const DEAD_SCRIPT = 'http://127.0.0.1:9/never' // offline tests: proves nothing is forwarded

const realScript = { url: process.env.APPS_SCRIPT_URL, token: process.env.FORM_TOKEN }
if (LIVE && (!realScript.url || !realScript.token)) {
  console.error('Live mode needs APPS_SCRIPT_URL and FORM_TOKEN in .env.local.')
  process.exit(2)
}

function setEnv(overrides = {}) {
  const base = {
    TURNSTILE_SECRET_KEY: TS_PASS,
    SIGNING_SECRET: TEST_SIGNING,
    ALLOWED_ORIGINS: '',
    PP_DEADLINE: '',
    APPS_SCRIPT_URL: LIVE ? realScript.url : DEAD_SCRIPT,
    FORM_TOKEN: LIVE ? realScript.token : 'offline-token',
  }
  for (const [k, v] of Object.entries({ ...base, ...overrides })) {
    if (v === '' || v === undefined) delete process.env[k]
    else process.env[k] = v
  }
}

// ---- tiny local server that runs the real handlers ----
const handlers = {
  '/api/pp/start': (await import('../api/pp/start.js')).default,
  '/api/pp/complete': (await import('../api/pp/complete.js')).default,
  '/api/pp/proposal-start': (await import('../api/pp/proposal-start.js')).default,
  '/api/pp/proposal-complete': (await import('../api/pp/proposal-complete.js')).default,
}
const server = http.createServer((req, res) => {
  const chunks = []
  req.on('data', (c) => chunks.push(c))
  req.on('end', async () => {
    const raw = Buffer.concat(chunks).toString('utf8')
    if ((req.headers['content-type'] || '').includes('application/json')) {
      try { req.body = JSON.parse(raw) } catch { req.body = raw }
    }
    res.status = (c) => { res.statusCode = c; return res }
    res.json = (o) => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(o)) }
    const h = handlers[req.url]
    if (!h) { res.statusCode = 404; return res.end() }
    await h(req, res)
  })
})
await new Promise((r) => server.listen(0, '127.0.0.1', r))
const BASE = `http://127.0.0.1:${server.address().port}`

async function post(path, body, { headers = {}, method = 'POST' } = {}) {
  const r = await fetch(BASE + path, {
    method,
    headers: { 'Content-Type': 'application/json', Origin: BASE, ...headers },
    body: method === 'GET' ? undefined : JSON.stringify(body),
  })
  let json = null
  try { json = await r.json() } catch { /* empty */ }
  return { status: r.status, json }
}

// ---- valid payload builder ----
const stamp = Date.now()
const leaderEmail = emailArg || `pp-test-${stamp}@example.com`
const member = (i, extra = {}) => ({
  name: `Test Member ${i + 1}`,
  university: 'Test University',
  whatsapp: `07123456${String(10 + i).padStart(2, '0')}`,
  email: i === 0 ? leaderEmail : `pp-test-${stamp}-m${i + 1}@example.com`,
  photo: { type: 'image/jpeg', size: 3000 },
  ...extra,
})
const valid = (over = {}) => ({
  teamName: `Test Team ${stamp}`,
  projectTitle: 'Test Project',
  consent: true,
  prototypeType: 'Mobile app',
  proposal: { name: 'proposal.pdf', size: 20000 },
  members: [member(0)],
  turnstileToken: 'XXXX.DUMMY.TOKEN.XXXX',
  website: '',
  ...over,
})

// ---- test runner ----
let passed = 0
let failed = 0
function check(name, cond, detail = '') {
  if (cond) { passed++; console.log(`  PASS  ${name}`) }
  else { failed++; console.log(`  FAIL  ${name} ${detail}`) }
}
const is = (r, status, code) => r.status === status && (code === undefined || (r.json && r.json.code === code))
const show = (r) => `(got ${r.status} ${JSON.stringify(r.json)})`

console.log('\nProposal rules (validation only, nothing is sent anywhere)')
const vp = (proposal) => validateStart({ teamName: 'Team', projectTitle: 'Project', consent: true, prototypeType: 'Mobile app', proposal, members: [{ name: 'Test One', university: 'Uni', whatsapp: '0712345678', email: 'a@b.lk', photo: { type: 'image/png', size: 100 } }] })
check('limit is 20 MB', LIMITS.proposalBytes === 20 * 1024 * 1024)
check('a PDF of exactly 20 MB is accepted', !vp({ name: 'p.pdf', size: 20 * 1024 * 1024 }).errors.proposal)
check('an upper-case .PDF name is accepted', !vp({ name: 'P.PDF', size: 1000 }).errors.proposal)
check('a PDF of 20 MB + 1 byte is refused', !!vp({ name: 'p.pdf', size: 20 * 1024 * 1024 + 1 }).errors.proposal)
check('an empty PDF (0 bytes) is refused', !!vp({ name: 'p.pdf', size: 0 }).errors.proposal)
check('.zip, .docx, .mp4, no extension, .pdf.exe are refused; a missing proposal is allowed (it is optional)', ['p.zip', 'p.docx', 'p.mp4', 'p', 'p.pdf.exe'].every((n) => !!vp({ name: n, size: 1000 }).errors.proposal) && !vp(undefined).errors.proposal && !vp(null).errors.proposal && vp(undefined).clean.proposalSize === 0)
check('an old "zip" field is ignored (nothing is uploaded for it)', validateStart({ teamName: 'Team', projectTitle: 'Project', consent: true, prototypeType: 'Mobile app', zip: { name: 'a.zip', size: 10 }, members: [] }).clean.proposalSize === 0)

console.log('\nPrototype and team size rules (validation only)')
const vf = (over) => validateStart({ teamName: 'Team', projectTitle: 'Project', consent: true, prototypeType: 'Mobile app', proposal: { name: 'p.pdf', size: 1000 }, members: [{ name: 'Test One', university: 'Uni', whatsapp: '0712345678', email: 'a@b.lk', photo: { type: 'image/png', size: 100 } }], ...over })
const mem = (i) => ({ name: 'Test ' + i, university: 'Uni', whatsapp: '0712345678', email: `a${i}@b.lk`, photo: { type: 'image/png', size: 100 } })
check('team size limit is 4', LIMITS.maxMembers === 4)
check('4 members are accepted', Object.keys(vf({ members: [1, 2, 3, 4].map(mem) }).errors).length === 0)
check('5 members are refused', !!vf({ members: [1, 2, 3, 4, 5].map(mem) }).errors.members)
check('the 9 prototype choices are the agreed list ("No prototype yet" first)', PROTOTYPE_NONE === 'No prototype yet (business proposal only)' && JSON.stringify(PROTOTYPE_TYPES) === JSON.stringify([PROTOTYPE_NONE, 'Website / Web app', 'Mobile app', 'Software system / platform', 'Hardware / IoT device', 'AI / ML model', 'Robotics / Embedded', 'Game', 'Other']))
check('every listed type is accepted (Other needs text)', PROTOTYPE_TYPES.every((t) => Object.keys(vf(t === 'Other' ? { prototypeType: t, prototypeOther: 'Smart garden' } : { prototypeType: t }).errors).length === 0))
check('text for "Other" is ignored for every other type (even if invalid)', PROTOTYPE_TYPES.filter((t) => t !== 'Other').every((t) => { const r = vf({ prototypeType: t, prototypeOther: 'x' }); return !r.errors.prototypeOther && r.clean.prototypeOther === '' }))
check('"Other" text is trimmed and kept; 2 and 100 characters are accepted', vf({ prototypeType: 'Other', prototypeOther: '  Smart garden  ' }).clean.prototypeOther === 'Smart garden' && !vf({ prototypeType: 'Other', prototypeOther: 'ab' }).errors.prototypeOther && !vf({ prototypeType: 'Other', prototypeOther: 'a'.repeat(100) }).errors.prototypeOther)
check('prototype is OPTIONAL: no prototype fields at all registers as "No prototype yet"', (() => { const r = validateStart({ teamName: 'Team', projectTitle: 'Project', consent: true, proposal: { name: 'p.pdf', size: 1000 }, members: [mem(1)] }); return Object.keys(r.errors).length === 0 && r.clean.prototypeType === PROTOTYPE_NONE && r.clean.prototypeOther === '' })())
check('an empty prototype type counts as "No prototype yet"; the old "prototype" flag is ignored', [vf({ prototypeType: '' }), vf({ prototypeType: undefined }), vf({ prototypeType: PROTOTYPE_NONE, prototype: false })].every((r) => Object.keys(r.errors).length === 0 && r.clean.prototypeType === PROTOTYPE_NONE))
check('an unknown prototype type is refused', !!vf({ prototypeType: 'Time machine' }).errors.prototypeType && !!vf({ prototypeType: 5 }).errors.prototypeType)
check('a control character in the "Other" text is refused', !!vf({ prototypeType: 'Other', prototypeOther: 'bad\u0007text' }).errors.prototypeOther)

console.log('\nRefusals (nothing may reach Apps Script)')
setEnv()
let r = await post('/api/pp/start', {}, { method: 'GET' })
check('GET is refused', is(r, 405), show(r))
r = await post('/api/pp/start', valid(), { headers: { Origin: 'https://evil.example' } })
check('wrong origin is refused', is(r, 403, 'forbidden'), show(r))
r = await post('/api/pp/start', valid(), { headers: { Origin: '' } })
check('missing origin is refused', is(r, 403, 'forbidden'), show(r))
r = await post('/api/pp/start', valid({ website: 'http://spam.example' }))
check('honeypot gets a fake success and no token', is(r, 200) && r.json.ok === true && !r.json.token, show(r))
r = await post('/api/pp/start', valid({ turnstileToken: '' }))
check('missing Turnstile token is refused', is(r, 403, 'bot'), show(r))
setEnv({ TURNSTILE_SECRET_KEY: TS_FAIL })
r = await post('/api/pp/start', valid())
check('bad Turnstile (always-fail key) is refused', is(r, 403, 'bot'), show(r))
setEnv()
r = await post('/api/pp/start', valid({ proposal: { name: 'proposal.zip', size: 20000 } }))
check('a ZIP instead of a PDF is refused', is(r, 400, 'invalid') && r.json.fields.proposal, show(r))
r = await post('/api/pp/start', valid({ proposal: { name: 'clip.mp4', size: 20000 } }))
check('a video file is refused', is(r, 400, 'invalid') && r.json.fields.proposal, show(r))
r = await post('/api/pp/start', valid({ proposal: undefined }))
check('missing proposal is NOT refused (optional: it passes validation and reaches the backend)', r.status !== 400 && !(r.json && r.json.fields), show(r))
r = await post('/api/pp/start', valid({ members: [member(0, { photo: { type: 'image/gif', size: 3000 } })] }))
check('wrong photo type is refused', is(r, 400, 'invalid') && r.json.fields['members.0.photo'], show(r))
r = await post('/api/pp/start', valid({ proposal: { name: 'a.pdf', size: 20 * 1024 * 1024 + 1 } }))
check('oversize PDF (20 MB + 1 byte) is refused', is(r, 400, 'invalid') && r.json.fields.proposal, show(r))
r = await post('/api/pp/start', valid({ members: [member(0, { photo: { type: 'image/png', size: 5 * 1024 * 1024 + 1 } })] }))
check('oversize photo (5 MB + 1 byte) is refused', is(r, 400, 'invalid') && r.json.fields['members.0.photo'], show(r))
r = await post('/api/pp/start', valid({ members: [] }))
check('0 members is refused', is(r, 400, 'invalid') && r.json.fields.members, show(r))
r = await post('/api/pp/start', valid({ members: [0, 1, 2, 3, 4].map((i) => member(i)) }))
check('5 members is refused (the limit is 4)', is(r, 400, 'invalid') && r.json.fields.members, show(r))
r = await post('/api/pp/start', valid({ members: [0, 1, 2, 3, 4, 5].map((i) => member(i)) }))
check('6 members is refused', is(r, 400, 'invalid') && r.json.fields.members, show(r))
r = await post('/api/pp/start', valid({ prototypeType: 'Time machine' }))
check('prototype type not in the list is refused', is(r, 400, 'invalid') && r.json.fields.prototypeType, show(r))
r = await post('/api/pp/start', valid({ prototypeType: 'Other', prototypeOther: '' }))
check('"Other" without a description is refused', is(r, 400, 'invalid') && r.json.fields.prototypeOther, show(r))
r = await post('/api/pp/start', valid({ prototypeType: 'Other', prototypeOther: 'x' }))
check('"Other" with 1 character is refused', is(r, 400, 'invalid') && r.json.fields.prototypeOther, show(r))
r = await post('/api/pp/start', valid({ prototypeType: 'Other', prototypeOther: 'y'.repeat(101) }))
check('"Other" with 101 characters is refused', is(r, 400, 'invalid') && r.json.fields.prototypeOther, show(r))
r = await post('/api/pp/start', valid({ consent: false }))
check('missing consent is refused', is(r, 400, 'invalid') && r.json.fields.consent, show(r))
r = await post('/api/pp/start', valid({ members: [member(0, { email: 'not-an-email', whatsapp: '123', name: '' })] }))
check('bad email, phone and name are refused', is(r, 400, 'invalid') && r.json.fields['members.0.email'] && r.json.fields['members.0.whatsapp'] && r.json.fields['members.0.name'], show(r))
r = await post('/api/pp/start', valid({ members: [member(0, { photo: undefined })] }))
check('missing photo is refused', is(r, 400, 'invalid') && r.json.fields['members.0.photo'], show(r))
const big = await fetch(BASE + '/api/pp/start', { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: BASE }, body: JSON.stringify({ x: 'y'.repeat(20000) }) })
check('oversize request body is refused', big.status === 400, `(got ${big.status})`)
// A signed token as /api/pp/start would issue it (fake team 9999: never a real one).
const mkToken = (iatMs, expMs = Date.now() + 3600000, extra = {}) =>
  signToken({ v: 1, tid: 'PP26-9999', n: 'a'.repeat(32), iat: iatMs, exp: expMs, files: [{ r: 'proposal', n: 'PP26-9999_proposal.pdf', s: 1 }, { r: 'photo1', n: 'PP26-9999_M1_photo.jpg', s: 1 }], ...extra })
const token = mkToken(Date.now())
setEnv({ PP_DEADLINE: '2020-01-01T00:00:00+05:30' })
r = await post('/api/pp/start', valid())
check('start after the deadline is refused', is(r, 403, 'closed'), show(r))
r = await post('/api/pp/complete', { token })
check('complete long after the deadline is refused', is(r, 403, 'closed'), show(r))

console.log('\nDeadline and the 30-minute complete window')
const MIN = 60000
const isoAgo = (m) => new Date(Date.now() - m * MIN).toISOString()
setEnv({ PP_DEADLINE: isoAgo(10) })
r = await post('/api/pp/start', valid())
check('start 10 minutes after the deadline is refused (start closes exactly at the deadline)', is(r, 403, 'closed'), show(r))
r = await post('/api/pp/complete', { token: mkToken(Date.now() - 20 * MIN) })
check('complete 10 min after the deadline, token issued before it: accepted (reaches Apps Script)', r.json && r.json.code !== 'closed' && r.json.code !== 'invalid' && r.json.code !== 'forbidden', show(r))
r = await post('/api/pp/complete', { token: mkToken(Date.now() - 5 * MIN) })
check('complete with a token issued AFTER the deadline is refused', is(r, 403, 'closed'), show(r))
r = await post('/api/pp/complete', { token: mkToken(undefined, undefined, { iat: undefined }) })
check('complete with a token that has no issue time is refused', is(r, 400, 'invalid'), show(r))
setEnv({ PP_DEADLINE: isoAgo(29) })
r = await post('/api/pp/complete', { token: mkToken(Date.now() - 40 * MIN) })
check('complete 29 min after the deadline: still accepted', r.json && r.json.code !== 'closed' && r.json.code !== 'invalid', show(r))
setEnv({ PP_DEADLINE: isoAgo(31) })
r = await post('/api/pp/complete', { token: mkToken(Date.now() - 40 * MIN) })
check('complete 31 min after the deadline: refused', is(r, 403, 'closed'), show(r))
setEnv({ PP_DEADLINE: 'not a date' })
r = await post('/api/pp/start', valid())
check('an unreadable PP_DEADLINE closes start (fail closed)', is(r, 403, 'closed'), show(r))
r = await post('/api/pp/complete', { token })
check('an unreadable PP_DEADLINE closes complete (fail closed)', is(r, 403, 'closed'), show(r))
// The built-in deadline (no PP_DEADLINE): 10 January 2027, 23:59:59 Sri Lanka time. Date.now is faked only around these calls.
setEnv()
const realNow = Date.now
const atClock = async (iso, fn) => { Date.now = () => Date.parse(iso); try { return await fn() } finally { Date.now = realNow } }
const notClosed = (x) => x.json && x.json.code !== 'closed'
r = await atClock('2027-01-10T23:50:00+05:30', () => post('/api/pp/start', valid()))
check('start on 10 Jan 2027 (before 23:59:59) is accepted', notClosed(r), show(r))
r = await atClock('2027-01-11T00:00:01+05:30', () => post('/api/pp/start', valid()))
check('start just after the 10 Jan 2027 deadline is refused', is(r, 403, 'closed'), show(r))
r = await atClock('2027-01-11T00:10:00+05:30', () => post('/api/pp/complete', { token: mkToken(Date.parse('2027-01-10T23:30:00+05:30'), Date.parse('2027-01-11T01:00:00+05:30')) }))
check('complete 10 min after 10 Jan 2027 with a token issued before it is accepted (30-minute grace)', notClosed(r) && r.json.code !== 'invalid', show(r))
r = await atClock('2027-01-11T00:40:00+05:30', () => post('/api/pp/complete', { token: mkToken(Date.parse('2027-01-10T23:30:00+05:30'), Date.parse('2027-01-11T01:00:00+05:30')) }))
check('complete 40 min after 10 Jan 2027 is refused', is(r, 403, 'closed'), show(r))
setEnv()
r = await post('/api/pp/complete', { token: 'garbage' })
check('complete with a garbage token is refused', is(r, 400, 'invalid'), show(r))
r = await post('/api/pp/complete', { token: token.slice(0, -2) + 'xx' })
check('complete with a tampered token is refused', is(r, 400, 'invalid'), show(r))
const expired = mkToken(Date.now() - 7200000, Date.now() - 1)
r = await post('/api/pp/complete', { token: expired })
check('complete with an expired token is refused', is(r, 400, 'invalid'), show(r))
r = await post('/api/pp/complete', {}, { headers: { Origin: 'https://evil.example' } })
check('complete from a wrong origin is refused', is(r, 403, 'forbidden'), show(r))
setEnv({ SIGNING_SECRET: 'short' })
r = await post('/api/pp/start', valid())
check('a weak SIGNING_SECRET fails closed', is(r, 503, 'unconfigured'), show(r))
setEnv()

// ---- secret code helpers (no network) ----
console.log('\nSecret code: format, derivation and hash (no network)')
{
  process.env.SIGNING_SECRET = TEST_SIGNING
  const c1 = deriveCode('PP26-001', 'n'.repeat(32))
  check('code is 12 characters from the 31-character alphabet (no 0, O, 1, I, L)', /^[A-HJ-KM-NP-Z2-9]{12}$/.test(c1) && CODE_ALPHABET.length === 31 && !/[01OIL]/.test(CODE_ALPHABET))
  check('the same team + nonce always gives the same code; another nonce or team gives another', c1 === deriveCode('PP26-001', 'n'.repeat(32)) && c1 !== deriveCode('PP26-001', 'm'.repeat(32)) && c1 !== deriveCode('PP26-002', 'n'.repeat(32)))
  const sample = new Set(Array.from({ length: 300 }, (_, i) => deriveCode('PP26-001', String(i))))
  const seen = new Set([...sample].join(''))
  check('300 different nonces give 300 different codes and use most of the alphabet', sample.size === 300 && seen.size >= 28, `(${sample.size}, ${seen.size})`)
  check('formatCode gives XXXX-XXXX-XXXX and normaliseCode accepts it in any case or spacing', /^[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/.test(formatCode(c1)) && normaliseCode(formatCode(c1).toLowerCase()) === c1 && normaliseCode(' ' + formatCode(c1).replace(/-/g, ' ') + ' ') === c1)
  check('normaliseCode refuses a wrong length, 0/O/1/I/L and symbols', ['ABCD-EFGH-JKM', 'ABCD-EFGH-JKM0', 'ABCD-EFGH-JKMO', 'ABCD-EFGH-JKM1', 'ABCD-EFGH-JKMI', 'ABCD-EFGH-JKML', 'ABCD-EFGH-JKM!', '', null].every((x) => normaliseCode(x) === null))
  const h = hashCode('PP26-001', c1)
  check('hash is 64 hex characters, depends on team, code and secret, and does not contain the code', /^[0-9a-f]{64}$/.test(h) && h !== hashCode('PP26-002', c1) && h !== hashCode('PP26-001', deriveCode('PP26-001', 'z')) && !h.includes(c1))
  const vs = (o) => validateProposalSubmit({ teamId: 'pp26-001', code: formatCode(c1), proposal: { name: 'p.pdf', size: 1000 }, ...o })
  check('proposal page validation: good input passes (team ID upper-cased, code cleaned)', Object.keys(vs().errors).length === 0 && vs().clean.teamId === 'PP26-001' && vs().clean.code === c1)
  check('proposal page validation: bad team ID, bad code, no file, wrong type, over 20 MB are refused', !!vs({ teamId: 'x' }).errors.teamId && !!vs({ code: 'AAAA' }).errors.code && !!vs({ proposal: null }).errors.proposal && !!vs({ proposal: { name: 'p.zip', size: 5 } }).errors.proposal && !!vs({ proposal: { name: 'p.pdf', size: 20 * 1048576 + 1 } }).errors.proposal)
}

// ---- the real Code.gs on a fake Sheet/Drive, driven through the real Vercel handlers ----
console.log('\nWhole flow: Vercel handlers -> apps-script/Code.gs (running on an in-memory fake of Google)')
{
  const SIM_TOKEN = 'sim-form-token-sim-form-token'
  const fake = createFakeApps({ formToken: SIM_TOKEN, signingSecret: TEST_SIGNING })
  fake.setup()
  const bridge = http.createServer((q, a) => {
    const chunks = []
    q.on('data', (c) => chunks.push(c))
    q.on('end', () => { a.setHeader('Content-Type', 'application/json'); a.end(JSON.stringify(fake.post(Buffer.concat(chunks).toString('utf8')))) })
  })
  await new Promise((r2) => bridge.listen(0, '127.0.0.1', r2))
  const simEnv = { APPS_SCRIPT_URL: `http://127.0.0.1:${bridge.address().port}/`, FORM_TOKEN: SIM_TOKEN }
  setEnv(simEnv)

  const PROPOSAL = 20000
  const PHOTO = 3000
  const codeRe = /^[A-HJ-KM-NP-Z2-9]{4}-[A-HJ-KM-NP-Z2-9]{4}-[A-HJ-KM-NP-Z2-9]{4}$/
  const simValid = (n, over = {}) => valid({ teamName: `Sim Team ${n}`, members: [member(0, { email: `sim${n}-${stamp}@example.com`, photo: { type: 'image/jpeg', size: PHOTO } })], ...over })
  const sheetRow = (id) => { const d = fake.teamRows(); const head = d[0]; const row = d.find((x) => x[0] === id); return Object.fromEntries(head.map((k, i) => [k, row ? row[i] : undefined])) }
  // register: start, upload what is asked (options), complete
  async function register(n, over = {}, { proposal = true, photos = true, proposalSize = PROPOSAL } = {}) {
    const body = simValid(n, over)
    if (!proposal) delete body.proposal
    else body.proposal = { name: 'a.pdf', size: proposalSize }
    const st = await post('/api/pp/start', body)
    if (!st.json || !st.json.ok) return { st }
    for (const u of st.json.uploads) {
      if (u.role === 'proposal') { if (proposal) fake.upload(u.url, proposalSize) } else if (photos) fake.upload(u.url, PHOTO)
    }
    const done = await post('/api/pp/complete', { token: st.json.token })
    return { st, done }
  }

  // 1) with a PDF
  let a = await register(1)
  check('register WITH a PDF: start gives 2 upload links (photo + proposal)', a.st.json.uploads.length === 2, show(a.st))
  check('register WITH a PDF: complete returns id, proposal "submitted" and a code like XXXX-XXXX-XXXX', is(a.done, 200) && /^PP26-001$/.test(a.done.json.id) && a.done.json.proposal === 'submitted' && codeRe.test(a.done.json.code), show(a.done))
  const t1 = { id: a.done.json.id, code: a.done.json.code }
  let row = sheetRow(t1.id)
  check('Sheet: Status Complete, Proposal Status Submitted with a time, a 64-hex code hash, 0 failed attempts', row.Status === 'Complete' && row['Proposal Status'] === 'Submitted' && /^\d{4}-\d\d-\d\dT/.test(row['Proposal Submitted At']) && /^[0-9a-f]{64}$/.test(row['Code Hash']) && String(row['Failed Attempts']) === '0', JSON.stringify(row))
  check('the plain code is nowhere in the Sheet (only its hash)', !fake.allCellText().includes(t1.code.replace(/-/g, '')) && !fake.allCellText().includes(t1.code))
  check('the stored hash equals HMAC-SHA256("pp-hash|id|code") keyed with SIGNING_SECRET', row['Code Hash'] === hashCode(t1.id, t1.code.replace(/-/g, '')))
  check('the response has no other fields (only ok, id, proposal, code)', JSON.stringify(Object.keys(a.done.json).sort()) === JSON.stringify(['code', 'id', 'ok', 'proposal']))
  const again = await post('/api/pp/complete', { token: a.st.json.token })
  check('complete twice: same ID and the same code (idempotent)', is(again, 200) && again.json.id === t1.id && again.json.code === t1.code && again.json.proposal === 'submitted', show(again))
  r = await post('/api/pp/start', simValid(1))
  check('same leader email after Complete is refused (duplicate) and the ID is not revealed', is(r, 409, 'duplicate') && !JSON.stringify(r.json).includes('PP26-'), show(r))

  // 2) without a PDF
  a = await register(2, {}, { proposal: false })
  check('register WITHOUT a PDF: start gives 1 upload link (photo only)', a.st.json.uploads.length === 1 && a.st.json.uploads[0].role === 'photo1', show(a.st))
  check('register WITHOUT a PDF: registered, proposal "missing", code returned', is(a.done, 200) && a.done.json.proposal === 'missing' && codeRe.test(a.done.json.code), show(a.done))
  const t2 = { id: a.done.json.id, code: a.done.json.code }
  row = sheetRow(t2.id)
  check('Sheet: Status Complete, Proposal Status Missing, no submitted time', row.Status === 'Complete' && row['Proposal Status'] === 'Missing' && row['Proposal Submitted At'] === '' && row['Proposal File ID'] === '', JSON.stringify(row))

  // 3) PDF chosen but its upload failed
  a = await register(3, {}, { proposal: true, photos: true, proposalSize: PROPOSAL })
  // (register() uploaded it fine; now a second team where the PDF never arrives)
  const st3 = await post('/api/pp/start', simValid(4, { proposal: { name: 'a.pdf', size: PROPOSAL } }))
  st3.json.uploads.filter((u) => u.role !== 'proposal').forEach((u) => fake.upload(u.url, PHOTO))
  const done3 = await post('/api/pp/complete', { token: st3.json.token })
  check('PDF chosen but the upload failed: team is still registered, proposal "missing", code returned', is(done3, 200) && done3.json.proposal === 'missing' && codeRe.test(done3.json.code), show(done3))
  check('Sheet shows Missing for that team', sheetRow(done3.json.id)['Proposal Status'] === 'Missing')
  const t4 = { id: done3.json.id, code: done3.json.code }
  // a PDF that arrived with the wrong size does not count either
  const st5 = await post('/api/pp/start', simValid(5, { proposal: { name: 'a.pdf', size: PROPOSAL } }))
  st5.json.uploads.forEach((u) => fake.upload(u.url, u.role === 'proposal' ? PROPOSAL - 1 : PHOTO))
  const done5 = await post('/api/pp/complete', { token: st5.json.token })
  check('a PDF with the wrong size counts as Missing (team still registered)', is(done5, 200) && done5.json.proposal === 'missing', show(done5))
  // a missing PHOTO still blocks registration (photos are required)
  const st6 = await post('/api/pp/start', simValid(6, { proposal: { name: 'a.pdf', size: PROPOSAL } }))
  st6.json.uploads.filter((u) => u.role === 'proposal').forEach((u) => fake.upload(u.url, PROPOSAL))
  const done6 = await post('/api/pp/complete', { token: st6.json.token })
  check('a missing photo still says incomplete (photos are required)', is(done6, 409, 'incomplete') && done6.json.missing.join() === 'photo1', show(done6))
  check('...and the team is not Complete and has no code', sheetRow('PP26-006').Status === 'Incomplete' && sheetRow('PP26-006')['Code Hash'] === '')

  // 4) prototype "Other" and formula injection reach the Sheet safely
  a = await register(7, { teamName: '=HYPERLINK("http://x","c")', prototypeType: 'Other', prototypeOther: '+Smart garden' }, { proposal: false })
  row = sheetRow(a.done.json.id)
  check('prototype "Other" text is saved; = + - @ values are neutralised with a leading apostrophe', row['Prototype Type'] === 'Other' && row['Prototype Details'] === "'+Smart garden" && row['Team Name'].startsWith("'="), JSON.stringify([row['Prototype Type'], row['Prototype Details'], row['Team Name']]))
  a = await register(8, { prototypeType: 'Mobile app', prototypeOther: 'ignored text' }, { proposal: false })
  check('prototype text is ignored for other types', sheetRow(a.done.json.id)['Prototype Details'] === '')
  // team size 4 works end to end, 5 is refused
  const four = await post('/api/pp/start', simValid(9, { members: [0, 1, 2, 3].map((i) => member(i, { email: `sim9-${i}-${stamp}@example.com` })) }))
  check('a team of 4 gets 5 upload links (4 photos + proposal)', is(four, 200) && four.json.uploads.length === 5, show(four))
  r = await post('/api/pp/start', simValid(10, { members: [0, 1, 2, 3, 4].map((i) => member(i)) }))
  check('a team of 5 is refused', is(r, 400, 'invalid') && r.json.fields.members, show(r))

  // ---- proposal page ----
  console.log('\nProposal page: team ID + secret code')
  const sub = (id, code, size = 5000, over = {}) => post('/api/pp/proposal-start', { teamId: id, code, proposal: { name: 'p.pdf', size }, turnstileToken: 'XXXX.DUMMY.TOKEN.XXXX', website: '', ...over })
  const wrong = formatCode(deriveCode('PP26-999', 'wrong'))
  const rDenied = await sub(t1.id, wrong)
  const rUnknown = await sub('PP26-777', wrong)
  check('wrong code: refused with "denied"', is(rDenied, 403, 'denied'), show(rDenied))
  check('unknown team ID gives exactly the same answer as a wrong code (never reveals the team exists)', JSON.stringify(rUnknown) === JSON.stringify(rDenied), show(rUnknown))
  let s1 = await sub(t1.id, t1.code)
  check('correct code: gets a token and ONE upload link', is(s1, 200) && s1.json.ok && s1.json.token && s1.json.url.startsWith('https://www.googleapis.com/upload/drive/v3/files?') && !('uploads' in s1.json), show(s1))
  check('the code is accepted in lower case and without hyphens', is(await sub(t1.id, t1.code.toLowerCase().replace(/-/g, ' ')), 200))
  r = await post('/api/pp/proposal-complete', { token: s1.json.token })
  check('complete before the file arrived says incomplete', is(r, 409, 'incomplete'), show(r))
  fake.upload(s1.json.url, 5000 - 1)
  r = await post('/api/pp/proposal-complete', { token: s1.json.token })
  check('a file with the wrong size is not accepted', is(r, 409, 'incomplete'), show(r))
  s1 = await sub(t1.id, t1.code, 5000)
  const oldId = sheetRow(t1.id)['Proposal File ID']
  fake.upload(s1.json.url, 5000)
  r = await post('/api/pp/proposal-complete', { token: s1.json.token })
  check('SUBMIT with the correct code: file of the exact size is accepted', is(r, 200) && r.json.ok === true && JSON.stringify(r.json) === '{"ok":true}', show(r))
  let live = fake.filesInFolderOf(t1.id).filter((f) => !f.isTrashed() && f.getName() === `${t1.id}_proposal.pdf`)
  row = sheetRow(t1.id)
  check('REPLACE: one proposal file remains (new size), the old one is in the trash, Sheet points at the new file', live.length === 1 && live[0].getSize() === 5000 && row['Proposal File ID'] === live[0].getId() && row['Proposal File ID'] !== oldId && fake.filesInFolderOf(t1.id).some((f) => f.isTrashed() && f.getSize() === PROPOSAL), JSON.stringify(row['Proposal File ID']))
  r = await post('/api/pp/proposal-complete', { token: s1.json.token })
  check('calling complete again is safe (idempotent)', is(r, 200), show(r))
  s1 = await sub(t1.id, t1.code, 7000)
  fake.upload(s1.json.url, 7000)
  await post('/api/pp/proposal-complete', { token: s1.json.token })
  live = fake.filesInFolderOf(t1.id).filter((f) => !f.isTrashed() && /_proposal/.test(f.getName()))
  check('a second replace still leaves exactly one proposal (no pending file left over)', live.length === 1 && live[0].getName() === `${t1.id}_proposal.pdf` && live[0].getSize() === 7000, live.map((f) => f.getName() + f.getSize()).join())
  // team with Missing proposal submits for the first time
  s1 = await sub(t2.id, t2.code, 6000)
  fake.upload(s1.json.url, 6000)
  r = await post('/api/pp/proposal-complete', { token: s1.json.token })
  row = sheetRow(t2.id)
  check('a team registered WITHOUT a PDF can submit later: status becomes Submitted with a time', is(r, 200) && row['Proposal Status'] === 'Submitted' && /^\d{4}-/.test(row['Proposal Submitted At']) && row['Proposal File ID'] !== '', JSON.stringify(row['Proposal Status']))

  // lockout
  console.log('\nLockout after 5 wrong codes')
  const lockTeam = t4
  for (let i = 1; i <= 4; i++) await sub(lockTeam.id, wrong)
  check('after 4 wrong tries the team is not locked yet', is(await sub(lockTeam.id, lockTeam.code), 200))
  check('...and a correct code resets the counter to 0', String(sheetRow(lockTeam.id)['Failed Attempts']) === '0')
  for (let i = 1; i <= 5; i++) r = await sub(lockTeam.id, wrong)
  check('the 5th wrong code locks the team (Locked Until is set)', /^\d{4}-/.test(sheetRow(lockTeam.id)['Locked Until']), JSON.stringify(sheetRow(lockTeam.id)['Locked Until']))
  r = await sub(lockTeam.id, lockTeam.code)
  check('while locked even the CORRECT code is refused, with the same "denied" answer', JSON.stringify(r) === JSON.stringify(rDenied), show(r))
  fake.advance(29 * 60000)
  check('29 minutes later: still locked', is(await sub(lockTeam.id, lockTeam.code), 403, 'denied'))
  fake.advance(2 * 60000)
  check('31 minutes later: the lock has ended and the correct code works', is(await sub(lockTeam.id, lockTeam.code), 200))

  // old rows and lost codes
  console.log('\nOld rows (before codes existed) and lost codes')
  {
    const sheet = fake.sheets.get('PP_Teams')
    const head = sheet.data[0]
    const old = head.map(() => '')
    const set = (k, v) => { old[head.indexOf(k)] = v }
    set('Team ID', 'PP26-050'); set('Status', 'Complete'); set('Team Name', 'Old Test Team'); set('Member Count', '1'); set('Leader Email', 'old@example.com'); set('Folder ID', fake.folders[1]._id)
    const short = old.slice(0, head.indexOf('Prototype Type')) // an old row never had the newer columns at all
    sheet.data.push(short)
    r = await sub('PP26-050', wrong)
    check('an old row (no new columns, no code) is refused like any wrong code, and nothing breaks', is(r, 403, 'denied') && JSON.stringify(r) === JSON.stringify(rDenied), show(r))
    check('registering a new team after an old short row still works', is((await register(11, {}, { proposal: false })).done, 200))
    fake.logs.length = 0
    fake.sandbox.resetSubmissionCode('PP26-050')
    const logged = fake.logs.join('\n')
    const m = logged.match(/PP26-050: ([A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4})/)
    check('resetSubmissionCode prints a new code in the log only', !!m && codeRe.test(m[1]), logged)
    check('the new code is stored only as a hash (and the lockout is cleared)', !!m && !fake.allCellText().includes(m[1]) && /^[0-9a-f]{64}$/.test(sheetRow('PP26-050')['Code Hash']) && sheetRow('PP26-050')['Locked Until'] === '')
    check('the JavaScript side (Node) accepts the code the Apps Script side made (same HMAC)', !!m && is(await sub('PP26-050', m[1]), 200))
    // lost code for a locked team: reset clears the lock
    for (let i = 0; i < 5; i++) await sub(t1.id, wrong)
    check('team 1 is locked (5 wrong tries) before the reset', /^\d{4}-/.test(sheetRow(t1.id)['Locked Until']))
    fake.logs.length = 0
    fake.sandbox.resetSubmissionCode(t1.id)
    const m2 = fake.logs.join('\n').match(/: ([A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4})/)
    check('...the new code works right away', !!m2 && is(await sub(t1.id, m2[1]), 200))
    check('...and the old code no longer works', is(await sub(t1.id, t1.code), 403, 'denied'))
    fake.logs.length = 0
    fake.sandbox.resetSubmissionCode('PP26-424')
    check('reset for an unknown team changes nothing', !/PP26-424: /.test(fake.logs.join('')))
  }

  // tokens, origins and size limits on the new endpoints
  console.log('\nProposal endpoints: refusals')
  r = await post('/api/pp/proposal-start', {}, { method: 'GET' })
  check('proposal-start: GET is refused', is(r, 405), show(r))
  r = await sub(t1.id, t1.code, 5000, { turnstileToken: '' })
  check('proposal-start: missing Turnstile token is refused', is(r, 403, 'bot'), show(r))
  r = await sub(t1.id, t1.code, 5000, { website: 'spam' })
  check('proposal-start: honeypot gets a fake success and no token', is(r, 200) && !r.json.token, show(r))
  r = await post('/api/pp/proposal-start', { teamId: t1.id, code: t1.code, proposal: { name: 'p.pdf', size: 5000 }, turnstileToken: 'X' }, { headers: { Origin: 'https://evil.example' } })
  check('proposal-start: wrong origin is refused', is(r, 403, 'forbidden'), show(r))
  setEnv({ ...simEnv, TURNSTILE_SECRET_KEY: TS_FAIL })
  check('proposal-start: failed Turnstile is refused', is(await sub(t1.id, t1.code), 403, 'bot'))
  setEnv(simEnv)
  r = await sub(t1.id, t1.code, 20 * 1048576 + 1)
  check('proposal-start: a PDF over 20 MB is refused', is(r, 400, 'invalid') && r.json.fields.proposal, show(r))
  r = await sub('nope', 'nope')
  check('proposal-start: malformed team ID and code are refused as invalid fields', is(r, 400, 'invalid') && r.json.fields.teamId && r.json.fields.code, show(r))
  r = await post('/api/pp/proposal-start', { teamId: t1.id, code: 'x'.repeat(30000) })
  check('proposal-start: oversize body is refused', r.status === 400, show(r))
  const regTok = (await post('/api/pp/start', simValid(20))).json.token
  check('a registration token is refused by proposal-complete', is(await post('/api/pp/proposal-complete', { token: regTok }), 400, 'invalid'))
  const propTok = (await sub(t1.id, (await (async () => { fake.logs.length = 0; fake.sandbox.resetSubmissionCode(t1.id); return fake.logs.join('').match(/: ([A-Z2-9-]{14})/)[1] })()))).json.token
  check('a proposal token is refused by the registration complete', is(await post('/api/pp/complete', { token: propTok }), 400, 'invalid'))
  check('proposal-complete: garbage and tampered tokens are refused', is(await post('/api/pp/proposal-complete', { token: 'garbage' }), 400, 'invalid') && is(await post('/api/pp/proposal-complete', { token: propTok.slice(0, -2) + 'xx' }), 400, 'invalid'))
  r = await post('/api/pp/proposal-complete', { token: propTok }, { headers: { Origin: 'https://evil.example' } })
  check('proposal-complete: wrong origin is refused', is(r, 403, 'forbidden'), show(r))
  check('proposal-complete: an expired token is refused', is(await post('/api/pp/proposal-complete', { token: signToken({ v: 1, k: 'proposal', tid: t1.id, iat: Date.now() - 7200000, exp: Date.now() - 1, size: 5 }) }), 400, 'invalid'))

  // deadline
  console.log('\nProposal page and the deadline')
  const goodTok = signToken({ v: 1, k: 'proposal', tid: t1.id, iat: Date.now() - 20 * MIN, exp: Date.now() + 3600000, size: 7000 })
  setEnv({ ...simEnv, PP_DEADLINE: isoAgo(10) })
  r = await sub(t1.id, t1.code)
  check('proposal-start after the deadline: "closed" (nothing is checked or created)', is(r, 403, 'closed'), show(r))
  r = await post('/api/pp/proposal-complete', { token: goodTok })
  check('proposal-complete 10 min after the deadline, token issued before it: accepted (upload that began in time)', r.status !== 403 && r.json.code !== 'closed', show(r))
  r = await post('/api/pp/proposal-complete', { token: signToken({ v: 1, k: 'proposal', tid: t1.id, iat: Date.now() - 5 * MIN, exp: Date.now() + 3600000, size: 7000 }) })
  check('proposal-complete with a token issued AFTER the deadline is refused', is(r, 403, 'closed'), show(r))
  setEnv({ ...simEnv, PP_DEADLINE: isoAgo(31) })
  check('proposal-complete 31 min after the deadline is refused', is(await post('/api/pp/proposal-complete', { token: goodTok }), 403, 'closed'))
  setEnv({ ...simEnv, PP_DEADLINE: 'not a date' })
  check('an unreadable PP_DEADLINE closes the proposal page (fail closed)', is(await sub(t1.id, t1.code), 403, 'closed'))
  // The built-in deadline on the proposal page (no PP_DEADLINE): accepted on 10 Jan 2027, refused after it.
  setEnv(simEnv)
  delete process.env.PP_DEADLINE
  const clock = Date.now
  const at = async (iso, fn) => { Date.now = () => Date.parse(iso); try { return await fn() } finally { Date.now = clock } }
  const dayTok = () => signToken({ v: 1, k: 'proposal', tid: t1.id, iat: Date.parse('2027-01-10T23:30:00+05:30'), exp: Date.parse('2027-01-11T01:00:00+05:30'), size: 7000 })
  r = await at('2027-01-10T23:50:00+05:30', () => sub(t1.id, t1.code))
  check('proposal-start on 10 Jan 2027 is not closed', r.json.code !== 'closed', show(r))
  r = await at('2027-01-11T00:00:01+05:30', () => sub(t1.id, t1.code))
  check('proposal-start just after 10 Jan 2027 is refused', is(r, 403, 'closed'), show(r))
  r = await at('2027-01-11T00:10:00+05:30', () => post('/api/pp/proposal-complete', { token: dayTok() }))
  check('proposal-complete 10 min after 10 Jan 2027 is not closed (30-minute grace)', r.json.code !== 'closed' && r.json.code !== 'invalid', show(r))
  r = await at('2027-01-11T00:40:00+05:30', () => post('/api/pp/proposal-complete', { token: dayTok() }))
  check('proposal-complete 40 min after 10 Jan 2027 is refused', is(r, 403, 'closed'), show(r))
  setEnv({ ...simEnv, SIGNING_SECRET: 'short' })
  check('a weak SIGNING_SECRET fails closed on the proposal page', is(await sub(t1.id, t1.code), 503, 'unconfigured'))
  setEnv(simEnv)
  check('Apps Script refuses a request with the wrong FORM_TOKEN (nothing is saved)', fake.post(JSON.stringify({ action: 'proposal_start', token: 'nope', teamId: t1.id })).ok === false)
  check('...and any unknown action or non-JSON body', fake.post(JSON.stringify({ action: 'dump', token: SIM_TOKEN })).code === 'invalid' && fake.post('not json').code === 'invalid')
  check('no response from any function ever contains the code hash, Apps Script URL or FORM_TOKEN', !JSON.stringify([rDenied, s1.json, a.done.json]).match(/[0-9a-f]{64}|127\.0\.0\.1|sim-form-token/))

  bridge.close()
  setEnv()
}

// ---- live flow against the real Apps Script ----
async function put(url, bytes, type) {
  const r2 = await fetch(url, { method: 'PUT', headers: { 'Content-Type': type, Origin: BASE }, body: new Uint8Array(bytes) })
  return r2.status
}
if (LIVE) {
  console.log(`\nLive flow (REAL Apps Script and Drive; the confirmation email is OFF; leader email ${emailArg ? 'given' : 'is a throwaway @example.com address'})`)
  setEnv()
  const proposalBytes = 20000
  const photoBytes = 3000
  let s = await post('/api/pp/start', valid({ proposal: { name: 'a.pdf', size: proposalBytes }, members: [member(0, { photo: { type: 'image/jpeg', size: photoBytes } })] }))
  check('start returns a token and 2 upload links', is(s, 200) && s.json.ok && s.json.token && s.json.uploads.length === 2, show(s))
  if (s.json && s.json.token) {
    check('no personal data or team ID in the response', !JSON.stringify(s.json).includes(leaderEmail) && !/PP26-/.test(JSON.stringify(s.json.uploads)), '')
    r = await post('/api/pp/complete', { token: s.json.token })
    check('complete BEFORE uploading says incomplete (proposal + photo1 missing)', is(r, 409, 'incomplete') && r.json.missing.includes('proposal') && r.json.missing.includes('photo1'), show(r))
    const [proposalUp, photoUp] = s.json.uploads
    // Deliberately 1 byte short of the size declared at start. Google refuses it (HTTP 400 for a short final chunk,
    // or 308 "resume incomplete"); either way no file is created. 200/201 here would mean a wrong-sized PDF got in.
    const shortStatus = await put(proposalUp.url, proposalBytes - 1, 'application/pdf')
    check('a PDF 1 byte shorter than declared is NOT accepted by Drive (400/308)', [400, 308].includes(shortStatus), `(got ${shortStatus})`)
    check('photo upload accepted', [200, 201].includes(await put(photoUp.url, photoBytes, 'image/jpeg')))
    r = await post('/api/pp/complete', { token: s.json.token })
    check('complete with a PDF that is 1 byte too small says incomplete (proposal)', is(r, 409, 'incomplete') && r.json.missing.length === 1 && r.json.missing[0] === 'proposal', show(r))

    // The team is still Incomplete: starting again with the same leader email reuses it (old files are trashed).
    s = await post('/api/pp/start', valid({ proposal: { name: 'a.pdf', size: proposalBytes }, members: [member(0, { photo: { type: 'image/jpeg', size: photoBytes } })] }))
    check('start again for an Incomplete team works', is(s, 200) && s.json.ok, show(s))
    const [proposal2, photo2] = s.json.uploads
    await put(proposal2.url, proposalBytes, 'application/pdf')
    await put(photo2.url, photoBytes, 'image/jpeg')
    r = await post('/api/pp/complete', { token: s.json.token })
    check('complete after correct uploads returns the team ID', is(r, 200) && r.json.ok && /^PP26-[0-9]{3,}$/.test(r.json.id), show(r))
    const teamId = r.json && r.json.id
    if (teamId) console.log(`        team ID: ${teamId}`)
    r = await post('/api/pp/complete', { token: s.json.token })
    check('complete twice returns the same ID (no second email)', is(r, 200) && r.json.id === teamId, show(r))
    r = await post('/api/pp/start', valid({ proposal: { name: 'a.pdf', size: proposalBytes }, members: [member(0)] }))
    check('same leader email after Complete is refused (duplicate)', is(r, 409, 'duplicate') && !JSON.stringify(r.json).includes('PP26-'), show(r))
  }

  // 2-member team and a formula-looking name
  const email2 = `pp-test-${stamp}-b@example.com`
  s = await post('/api/pp/start', valid({
    teamName: '=HYPERLINK("http://x","click")',
    proposal: { name: 'a.pdf', size: 1000 },
    members: [member(0, { email: email2, name: '+Formula Name', photo: { type: 'image/png', size: 500 } }), member(1, { photo: { type: 'image/jpeg', size: 600 } })],
  }))
  check('start for a 2-member team returns 3 upload links', is(s, 200) && s.json.uploads && s.json.uploads.length === 3, show(s))
  if (s.json && s.json.uploads) {
    const u = s.json.uploads
    await put(u[0].url, 1000, 'application/pdf')
    await put(u[1].url, 500, 'image/png')
    r = await post('/api/pp/complete', { token: s.json.token })
    check('complete with member 2 photo missing says incomplete (photo2)', is(r, 409, 'incomplete') && r.json.missing.length === 1 && r.json.missing[0] === 'photo2', show(r))
    await put(u[2].url, 600, 'image/jpeg')
    r = await post('/api/pp/complete', { token: s.json.token })
    check('complete after the last photo works', is(r, 200) && r.json.ok, show(r))
  }
  console.log('\nTest rows and Drive folders were created. Delete them from the Sheet and Drive when done.')
}

server.close()
console.log(`\n${passed} passed, ${failed} failed${LIVE ? '' : '  (run with --live to test the full flow against Apps Script)'}`)
process.exit(failed ? 1 : 0)
