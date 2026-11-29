// Validation rules. Keep in sync with apps-script/Code.gs (server re-checks everything).
export const CAMPUSES = [
  'SLIIT',
  'University of Moratuwa',
  'University of Colombo',
  'University of Peradeniya',
  'University of Sri Jayewardenepura',
  'University of Kelaniya',
  'University of Ruhuna',
  'NSBM',
  'IIT',
  'KDU',
  'Open University',
  'Other',
]
export const YEARS = ['Year 1', 'Year 2', 'Year 3', 'Year 4', 'Year 5+']

export const FIELD_ORDER = ['fullName', 'campus', 'campusOther', 'studentId', 'degree', 'year', 'email', 'whatsapp', 'undergrad']

export const emptyValues = {
  fullName: '',
  campus: '',
  campusOther: '',
  studentId: '',
  degree: '',
  year: '',
  email: '',
  whatsapp: '',
  undergrad: false,
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const CONTROL_RE = { test: (v) => [...String(v)].some((ch) => ch.charCodeAt(0) < 32 || ch.charCodeAt(0) === 127) }
const STUDENT_ID_RE = /^[A-Za-z0-9\-/]+$/

// Returns a normalised phone string (+947XXXXXXXX or +<intl digits>) or null.
export function normalisePhone(raw) {
  const s = String(raw || '').trim().replace(/[\s\-().]/g, '')
  if (!s) return null
  if (/^07\d{8}$/.test(s)) return '+94' + s.slice(1)
  if (/^7\d{8}$/.test(s)) return '+94' + s
  if (/^\+947\d{8}$/.test(s)) return s
  if (/^\+\d{8,15}$/.test(s)) return s
  return null
}

function lenCheck(v, min, max, label) {
  if (!v) return `Please enter ${label}.`
  if (CONTROL_RE.test(v)) return 'Please remove invalid characters.'
  if (v.length < min) return `${label[0].toUpperCase() + label.slice(1)} must be at least ${min} characters.`
  if (v.length > max) return `${label[0].toUpperCase() + label.slice(1)} must be at most ${max} characters.`
  return ''
}

export function validateField(name, rawValue, values = {}) {
  const v = typeof rawValue === 'string' ? rawValue.trim() : rawValue
  switch (name) {
    case 'fullName':
      return lenCheck(v, 2, 100, 'your full name')
    case 'campus':
      return CAMPUSES.includes(v) ? '' : 'Please choose your university or campus.'
    case 'campusOther':
      if (values.campus !== 'Other') return ''
      return lenCheck(v, 2, 100, 'your university or campus name')
    case 'studentId': {
      const e = lenCheck(v, 3, 30, 'your student ID')
      if (e) return e
      return STUDENT_ID_RE.test(v) ? '' : 'Student ID can only use letters, numbers, hyphens (-) and slashes (/).'
    }
    case 'degree':
      return lenCheck(v, 2, 100, 'your degree programme')
    case 'year':
      return YEARS.includes(v) ? '' : 'Please choose your year of study.'
    case 'email':
      if (!v) return 'Please enter your email address.'
      if (v.length > 254) return 'Email must be at most 254 characters.'
      if (CONTROL_RE.test(v)) return 'Please enter a valid email address.'
      return EMAIL_RE.test(v) ? '' : 'Please enter a valid email address.'
    case 'whatsapp':
      if (!v) return 'Please enter your WhatsApp number.'
      return normalisePhone(v) ? '' : 'Enter a number like 07XXXXXXXX, +947XXXXXXXX, or an international number starting with +.'
    case 'undergrad':
      return v === true ? '' : 'Please confirm that you are currently an undergraduate.'
    default:
      return ''
  }
}

export function validateAll(values) {
  const errors = {}
  for (const name of FIELD_ORDER) {
    const e = validateField(name, values[name], values)
    if (e) errors[name] = e
  }
  return errors
}

// Trimmed, normalised payload fields (without token / submissionId).
export function cleanValues(values) {
  return {
    fullName: values.fullName.trim(),
    campus: values.campus,
    campusOther: values.campus === 'Other' ? values.campusOther.trim() : '',
    studentId: values.studentId.trim(),
    degree: values.degree.trim(),
    year: values.year,
    email: values.email.trim().toLowerCase(),
    whatsapp: normalisePhone(values.whatsapp),
    undergrad: values.undergrad === true,
  }
}
