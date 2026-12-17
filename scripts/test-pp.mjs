// Local test for the Pitch Perfect backend (api/pp/start.js and api/pp/complete.js).
//
//   node scripts/test-pp.mjs                         refusal tests only (nothing reaches Apps Script)
//   node scripts/test-pp.mjs --live                  also runs the full flow against YOUR Apps Script
//   node scripts/test-pp.mjs --live --email me@x.com  use this leader email (the confirmation email is OFF, so it is not mailed)
//
// It mounts the two handlers on a temporary local server, so `vercel dev` is not needed.
// Turnstile: uses Cloudflare's official TEST keys (always pass / always fail). Needs internet.
// Live mode reads APPS_SCRIPT_URL and FORM_TOKEN from .env.local. It creates REAL test rows and
// Drive files (delete them afterwards). Secrets are never printed.
import http from 'node:http'
import { existsSync } from 'node:fs'
import { signToken } from '../api/_lib/pp.js'
import { validateStart, LIMITS, PROTOTYPE_TYPES, PROTOTYPE_NONE } from '../src/lib/validation.js'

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
check('.zip, .docx, .mp4, no extension, .pdf.exe, no file are refused', ['p.zip', 'p.docx', 'p.mp4', 'p', 'p.pdf.exe'].every((n) => !!vp({ name: n, size: 1000 }).errors.proposal) && !!vp(undefined).errors.proposal && !!vp(null).errors.proposal)
check('a request that still sends the old "zip" field is refused', !!validateStart({ teamName: 'Team', projectTitle: 'Project', consent: true, prototypeType: 'Mobile app', zip: { name: 'a.zip', size: 10 }, members: [] }).errors.proposal)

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
check('missing proposal is refused', is(r, 400, 'invalid') && r.json.fields.proposal, show(r))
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
  signToken({ v: 1, tid: 'PP26-9999', iat: iatMs, exp: expMs, files: [{ r: 'proposal', n: 'PP26-9999_proposal.pdf', s: 1 }, { r: 'photo1', n: 'PP26-9999_M1_photo.jpg', s: 1 }], ...extra })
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
