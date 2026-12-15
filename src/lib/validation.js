// Pitch Perfect validation. Used by the server (api/pp/start.js) and by the form (Phase 5).
// Keep in sync with apps-script/Code.gs, which re-checks everything.
export const LIMITS = {
  proposalBytes: 20 * 1024 * 1024, // 20 MB, one PDF
  photoBytes: 5 * 1024 * 1024, // 5 MB
  minMembers: 1,
  maxMembers: 4,
}
export const PHOTO_TYPES = ['image/jpeg', 'image/png']
// Prototype type choices. Keep the same list in apps-script/Code.gs.
export const PROTOTYPE_TYPES = [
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
 * Input:  { teamName, projectTitle, consent, prototype:true, prototypeType, prototypeOther, proposal:{name,size}, members:[{name,university,whatsapp,email,photo:{type,size}}] }
 * Output: { errors, clean }. errors is { fieldKey: message } (keys like "members.0.email"); clean is only used when errors is empty.
 * clean:  { teamName, projectTitle, proposalSize, prototypeType, prototypeOther, members:[{name,university,whatsapp,email,photoType,photoSize}] }
 */
export function validateStart(p) {
  const errors = {}
  const src = p && typeof p === 'object' ? p : {}
  const clean = { teamName: str(src.teamName), projectTitle: str(src.projectTitle), proposalSize: 0, prototypeType: '', prototypeOther: '', members: [] }

  const t = lenCheck(clean.teamName, 2, 100, 'your team name')
  if (t) errors.teamName = t
  const pt = lenCheck(clean.projectTitle, 2, 100, 'your project title')
  if (pt) errors.projectTitle = pt
  if (src.consent !== true) errors.consent = 'Please agree to continue.'

  // Prototype: mandatory. One checkbox, one type, and a description only when the type is "Other".
  if (src.prototype !== true) errors.prototype = 'Please confirm that your team has a working prototype or MVP.'
  const ptype = typeof src.prototypeType === 'string' ? src.prototypeType : ''
  if (!PROTOTYPE_TYPES.includes(ptype)) errors.prototypeType = 'Please choose the prototype type.'
  else {
    clean.prototypeType = ptype
    if (ptype === PROTOTYPE_OTHER) {
      clean.prototypeOther = str(src.prototypeOther)
      const po = lenCheck(clean.prototypeOther, 2, 100, 'a description of your prototype type')
      if (po) errors.prototypeOther = po
    } // for any other type the text is ignored
  }

  const proposalErr = checkProposal(src.proposal)
  if (proposalErr) errors.proposal = proposalErr
  else clean.proposalSize = src.proposal.size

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
