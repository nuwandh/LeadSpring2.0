// Pitch Perfect validation. Used by the server (api/pp/start.js) and by the form (Phase 5).
// Keep in sync with apps-script/Code.gs, which re-checks everything.
export const LIMITS = {
  proposalBytes: 20 * 1024 * 1024, // 20 MB, one PDF
  photoBytes: 5 * 1024 * 1024, // 5 MB
  minMembers: 1,
  maxMembers: 4,
}
export const PHOTO_TYPES = ['image/jpeg', 'image/png']
// Prototype type choices (OPTIONAL: a business proposal alone is enough). Keep the same list in apps-script/Code.gs.
export const PROTOTYPE_NONE = 'No prototype yet (business proposal only)'
export const PROTOTYPE_TYPES = [
  PROTOTYPE_NONE,
  'Website / Web app',
  'Mobile app',
  'Software system / platform',
  'Hardware / IoT device',
  'AI / ML model',
  'Robotics / Embedded',
  'Game',
  'Other',
]
export const PROTOTYPE_OTHER = 'Other'

// Secret submission code: 12 characters from an alphabet with no 0, O, 1, I or L, shown as XXXX-XXXX-XXXX.
export const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789' // 31 characters
export const CODE_LENGTH = 12
export const TEAM_ID_RE = /^PP26-[0-9]{3,}$/
// 'abcd efgh-jkmn' -> 'ABCDEFGHJKMN', or null when it is not a valid code.
export function normaliseCode(raw) {
  const s = String(raw || '').toUpperCase().replace(/[\s-]/g, '')
  return s.length === CODE_LENGTH && [...s].every((ch) => CODE_ALPHABET.includes(ch)) ? s : null
}
export const formatCode = (s) => String(s).match(/.{1,4}/g).join('-')

const EMAIL_MSG = 'Enter a valid email, e.g. name@example.com.'
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/
const hasControl = (v) => [...String(v)].some((ch) => ch.charCodeAt(0) < 32 || ch.charCodeAt(0) === 127)

// Returns a 10-digit mobile number 07XXXXXXXX, or null.
export function normalisePhone(raw) {
  let s = String(raw || '').replace(/[\s-]/g, '')
  if (/^\+947\d{8}$/.test(s)) s = '0' + s.slice(3)
  else if (/^947\d{8}$/.test(s)) s = '0' + s.slice(2)
  return /^07\d{8}$/.test(s) ? s : null
}

function lenCheck(v, min, max, label) {
  if (!v) return `Please enter ${label}.`
  if (hasControl(v)) return 'Please remove invalid characters.'
  if (v.length < min) return `${label[0].toUpperCase() + label.slice(1)} must be at least ${min} characters.`
  if (v.length > max) return `${label[0].toUpperCase() + label.slice(1)} must be at most ${max} characters.`
  return ''
}

export function checkEmail(v) {
  if (!v) return 'Please enter an email address.'
  if (v.length > 254) return 'Email must be at most 254 characters.'
  if (hasControl(v) || (v.match(/@/g) || []).length !== 1) return EMAIL_MSG
  return EMAIL_RE.test(v) ? '' : EMAIL_MSG
}

export function checkPhone(v) {
  if (!v) return 'Please enter a WhatsApp number.'
  return normalisePhone(v) ? '' : 'Enter a 10-digit mobile number, e.g. 0712345678.'
}

export function checkSize(size, max, label) {
  if (!Number.isInteger(size) || size < 1) return `Please choose ${label}.`
  if (size > max) return `${label[0].toUpperCase() + label.slice(1)} is too large (maximum ${Math.round(max / 1048576)} MB).`
  return ''
}

export function checkProposal(proposal) {
  if (!proposal || typeof proposal !== 'object') return 'Please choose your proposal (a PDF file).'
  if (typeof proposal.name !== 'string' || !/\.pdf$/i.test(proposal.name.trim())) return 'The proposal must be a PDF file.'
  return checkSize(proposal.size, LIMITS.proposalBytes, 'your proposal')
}

export function checkPhoto(photo) {
  if (!photo || typeof photo !== 'object') return 'Please choose a photo.'
  if (!PHOTO_TYPES.includes(photo.type)) return 'The photo must be a JPG or PNG.'
  return checkSize(photo.size, LIMITS.photoBytes, 'the photo')
}

const str = (x) => (typeof x === 'string' ? x.trim() : '')

/**
 * Validates a registration start request.
 * Input:  { teamName, projectTitle, consent, prototypeType (optional), prototypeOther (only for "Other"), proposal:{name,size} (optional), members:[{name,university,whatsapp,email,photo:{type,size}}] }
 * Output: { errors, clean }. errors is { fieldKey: message } (keys like "members.0.email"); clean is only used when errors is empty.
 * clean:  { teamName, projectTitle, proposalSize, prototypeType, prototypeOther, members:[{name,university,whatsapp,email,photoType,photoSize}] }
 */
export function validateStart(p) {
  const errors = {}
  const src = p && typeof p === 'object' ? p : {}
  const clean = { teamName: str(src.teamName), projectTitle: str(src.projectTitle), proposalSize: 0, prototypeType: PROTOTYPE_NONE, prototypeOther: '', members: [] }

  const t = lenCheck(clean.teamName, 2, 100, 'your team name')
  if (t) errors.teamName = t
  const pt = lenCheck(clean.projectTitle, 2, 100, 'your project title')
  if (pt) errors.projectTitle = pt
  if (src.consent !== true) errors.consent = 'Please agree to continue.'

  // Prototype: OPTIONAL. Missing or empty = "No prototype yet". "Other" needs a 2-100 character description;
  // for every other choice the description is ignored. An unknown choice is refused.
  const missing = src.prototypeType === undefined || src.prototypeType === null || src.prototypeType === ''
  const ptype = missing ? PROTOTYPE_NONE : src.prototypeType // a non-text value is not in the list, so it is refused below
  if (!PROTOTYPE_TYPES.includes(ptype)) errors.prototypeType = 'Please choose one of the listed prototype types.'
  else {
    clean.prototypeType = ptype
    if (ptype === PROTOTYPE_OTHER) {
      clean.prototypeOther = str(src.prototypeOther)
      const po = lenCheck(clean.prototypeOther, 2, 100, 'a description of your prototype type')
      if (po) errors.prototypeOther = po
    } // for any other type the text is ignored
  }

  // The proposal PDF is OPTIONAL at registration (it can be submitted later on the proposal page).
  if (src.proposal !== undefined && src.proposal !== null) {
    const proposalErr = checkProposal(src.proposal)
    if (proposalErr) errors.proposal = proposalErr
    else clean.proposalSize = src.proposal.size
  }
  const list = Array.isArray(src.members) ? src.members : null
  if (!list || list.length < LIMITS.minMembers || list.length > LIMITS.maxMembers) {
    errors.members = `A team needs ${LIMITS.minMembers} to ${LIMITS.maxMembers} members.`
    return { errors, clean }
  }
  list.forEach((m, i) => {
    const mm = m && typeof m === 'object' ? m : {}
    const out = {
      name: str(mm.name),
      university: str(mm.university),
      whatsapp: '',
      email: str(mm.email).toLowerCase(),
      photoType: '',
      photoSize: 0,
    }
    const e1 = lenCheck(out.name, 2, 100, 'the full name')
    if (e1) errors[`members.${i}.name`] = e1
    const e2 = lenCheck(out.university, 2, 100, 'the university or institution')
    if (e2) errors[`members.${i}.university`] = e2
    const e3 = checkPhone(str(mm.whatsapp))
    if (e3) errors[`members.${i}.whatsapp`] = e3
    else out.whatsapp = normalisePhone(mm.whatsapp)
    const e4 = checkEmail(out.email)
    if (e4) errors[`members.${i}.email`] = e4
    const e5 = checkPhoto(mm.photo)
    if (e5) errors[`members.${i}.photo`] = e5
    else {
      out.photoType = mm.photo.type
      out.photoSize = mm.photo.size
    }
    clean.members.push(out)
  })
  return { errors, clean }
}

/**
 * Validates a proposal submission (the secret-code page).
 * Input:  { teamId, code, proposal:{name,size} }
 * Output: { errors, clean:{ teamId, code (12 characters, no hyphens), proposalSize } }
 */
export function validateProposalSubmit(p) {
  const src = p && typeof p === 'object' ? p : {}
  const errors = {}
  const clean = { teamId: str(src.teamId).toUpperCase(), code: '', proposalSize: 0 }
  if (!TEAM_ID_RE.test(clean.teamId)) errors.teamId = 'Enter your team ID, for example PP26-001.'
  const code = normaliseCode(src.code)
  if (!code) errors.code = 'Enter your 12-character secret code, for example ABCD-EFGH-JKMN.'
  else clean.code = code
  const pe = checkProposal(src.proposal)
  if (pe) errors.proposal = pe
  else clean.proposalSize = src.proposal.size
  return { errors, clean }
}
