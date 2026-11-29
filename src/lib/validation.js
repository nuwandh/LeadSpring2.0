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
export const YEARS = [
  'Year 1 Semester 1',
  'Year 1 Semester 2',
  'Year 2 Semester 1',
  'Year 2 Semester 2',
  'Year 3 Semester 1',
  'Year 3 Semester 2',
  'Year 4 Semester 1',
  'Year 4 Semester 2',
]

export const FIELD_ORDER = ['fullName', 'studentId', 'email', 'whatsapp', 'faculty', 'campus', 'campusOther', 'degree', 'year', 'leadershipSkill', 'expectations', 'undergrad']

export const emptyValues = {
  fullName: '',
  studentId: '',
  email: '',
  whatsapp: '',
  faculty: '',
  campus: '',
  campusOther: '',
  degree: '',
  year: '',
  leadershipSkill: '',
  expectations: '',
  undergrad: false,
}

const EMAIL_MSG = 'Enter a valid email, e.g. name@example.com.'
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/
const CONTROL_RE = { test: (v) => [...String(v)].some((ch) => ch.charCodeAt(0) < 32 || ch.charCodeAt(0) === 127) }
const STUDENT_ID_RE = /^[A-Za-z0-9\-/]+$/

// Returns a 10-digit mobile number 07XXXXXXXX, or null.
export function normalisePhone(raw) {
  let s = String(raw || '').replace(/[\s-]/g, '')
  if (/^\+947\d{8}$/.test(s)) s = '0' + s.slice(3)
  else if (/^947\d{8}$/.test(s)) s = '0' + s.slice(2)
  return /^07\d{8}$/.test(s) ? s : null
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
      const e = lenCheck(v, 3, 30, 'your student registration number')
      if (e) return e
      return STUDENT_ID_RE.test(v) ? '' : 'Registration number can only use letters, numbers, hyphens (-) and slashes (/).'
    }
    case 'faculty':
      return lenCheck(v, 2, 100, 'your faculty')
    case 'leadershipSkill':
    case 'expectations':
      if (!v) return ''
      if (CONTROL_RE.test(v.split('\n').join('').split('\r').join('').split('\t').join(''))) return 'Please remove invalid characters.'
      return v.length > 500 ? 'Please keep this to 500 characters or fewer.' : ''
    case 'degree':
      return lenCheck(v, 2, 100, 'your degree programme')
    case 'year':
      return YEARS.includes(v) ? '' : 'Please choose your year and semester.'
    case 'email':
      if (!v) return 'Please enter your email address.'
      if (v.length > 254) return 'Email must be at most 254 characters.'
      if (CONTROL_RE.test(v) || (v.match(/@/g) || []).length !== 1) return EMAIL_MSG
      return EMAIL_RE.test(v) && v.split('@')[1].includes('.') ? '' : EMAIL_MSG
    case 'whatsapp':
      if (!v) return 'Please enter your WhatsApp number.'
      return normalisePhone(v) ? '' : 'Enter a 10-digit mobile number, e.g. 0712345678.'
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
    faculty: values.faculty.trim(),
    leadershipSkill: values.leadershipSkill.trim(),
    expectations: values.expectations.trim(),
    degree: values.degree.trim(),
    year: values.year,
    email: values.email.trim().toLowerCase(),
    whatsapp: normalisePhone(values.whatsapp),
    undergrad: values.undergrad === true,
  }
}
