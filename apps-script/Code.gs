/**
 * Lead Spring 2.0 — registration backend (Google Apps Script, bound to the Google Sheet).
 *
 * - Only doPost is exposed. It never returns Sheet data.
 * - Called only by the Vercel function /api/register (never by the browser).
 * - Script Property FORM_TOKEN must match the "token" sent by that function.
 * - Run setup() once from the editor to create the "Registrations" sheet.
 * Validation rules mirror src/lib/validation.js — keep both in sync.
 */

var SHEET_NAME = 'Registrations';
var HEADERS = [
  'Timestamp', 'Registration ID', 'Full Name', 'Student Registration Number', 'Email', 'WhatsApp',
  'Faculty', 'University / Institute', 'University (Other)', 'Degree Programme', 'Year & Semester',
  'Leadership Skill to Improve', 'Expectations from Webinar 01', 'Undergraduate Confirmed', 'Submission ID'
];

var CAMPUSES = [
  'SLIIT', 'University of Moratuwa', 'University of Colombo', 'University of Peradeniya',
  'University of Sri Jayewardenepura', 'University of Kelaniya', 'University of Ruhuna',
  'NSBM', 'IIT', 'KDU', 'Open University', 'Other'
];
var YEARS = [
  'Year 1 Semester 1', 'Year 1 Semester 2', 'Year 2 Semester 1', 'Year 2 Semester 2',
  'Year 3 Semester 1', 'Year 3 Semester 2', 'Year 4 Semester 1', 'Year 4 Semester 2'
];

var ID_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
var MAX_BODY_CHARS = 5000;
var MAX_PER_MINUTE = 30;
var LOCK_WAIT_MS = 10000; // keep shorter than the Vercel function's 15s wait for this script

// ---------------------------------------------------------------- setup

/** Run once from the Apps Script editor. Safe to run twice. */
function setup() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);

  // Only touch the sheet if it holds no data rows (header row only, or empty).
  if (sheet.getLastRow() > 1) {
    console.log('Setup stopped: the Registrations sheet already has data rows. Nothing was changed. ' +
      'Move or delete the old data (or use a new sheet) and run setup() again.');
    return;
  }
  sheet.clear();
  var cols = sheet.getMaxColumns();
  if (cols < HEADERS.length) sheet.insertColumnsAfter(cols, HEADERS.length - cols);
  // Plain-text format on every column so nothing is turned into a formula, number or date.
  sheet.getRange(1, 1, sheet.getMaxRows(), sheet.getMaxColumns()).setNumberFormat('@');
  sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]).setFontWeight('bold');
  sheet.setFrozenRows(1);

  var props = PropertiesService.getScriptProperties();
  if (!props.getProperty('NEXT_NUMBER')) props.setProperty('NEXT_NUMBER', '1');

  if (!props.getProperty('FORM_TOKEN')) {
    console.warn('FORM_TOKEN is not set yet. Add it in Project Settings > Script properties.');
  }
  console.log('Setup complete.');
}

// ---------------------------------------------------------------- entry point

function doPost(e) {
  try {
    var raw = e && e.postData && e.postData.contents;
    if (!raw || typeof raw !== 'string' || raw.length > MAX_BODY_CHARS) return reply({ ok: false, code: 'invalid' });

    var data;
    try { data = JSON.parse(raw); } catch (parseErr) { return reply({ ok: false, code: 'invalid' }); }
    if (!data || typeof data !== 'object' || Array.isArray(data)) return reply({ ok: false, code: 'invalid' });

    var expected = PropertiesService.getScriptProperties().getProperty('FORM_TOKEN');
    if (!expected || typeof data.token !== 'string' || data.token !== expected) return reply({ ok: false, code: 'error' });

    // Honeypot: bots fill it. Pretend success, write nothing.
    if (data.website !== undefined && data.website !== null && String(data.website).trim() !== '') {
      return reply({ ok: true, id: 'LS26-' + randomDigits(4) + '-' + randomChars(4) });
    }

    var checked = validate(data);
    if (!checked.ok) return reply({ ok: false, code: 'invalid', fields: checked.fields });
    var v = checked.values;

    var lock = LockService.getScriptLock();
    try {
      lock.waitLock(LOCK_WAIT_MS);
    } catch (lockErr) {
      return reply({ ok: false, code: 'busy' });
    }
    try {
      return reply(register(v));
    } finally {
      lock.releaseLock();
    }
  } catch (err) {
    console.error('doPost failed', err && err.name); // no personal data in logs
    return reply({ ok: false, code: 'error' });
  }
}

/** Runs inside the script lock: submissionId check -> rate limit -> duplicate check -> ID -> append. */
function register(v) {
  // Fail closed: any error returns "error" and nothing more is written.
  try {
    return registerUnsafe(v);
  } catch (err) {
    console.error('register failed', err && err.name); // no personal data in logs
    return { ok: false, code: 'error' };
  }
}

function registerUnsafe(v) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
  if (!sheet) { console.error('Sheet missing: run setup()'); return { ok: false, code: 'error' }; }

  // Columns are found by header name, not position.
  var head = sheet.getRange(1, 1, 1, Math.max(sheet.getLastColumn(), 1)).getValues()[0].map(String);
  var col = {};
  for (var h = 0; h < HEADERS.length; h++) {
    col[HEADERS[h]] = head.indexOf(HEADERS[h]);
    if (col[HEADERS[h]] === -1) { console.error('Header missing: run setup()'); return { ok: false, code: 'error' }; }
  }

  var lastRow = sheet.getLastRow();
  var rows = lastRow > 1 ? sheet.getRange(2, 1, lastRow - 1, head.length).getValues() : [];

  // 1. Safe retry: same submissionId returns the same ID.
  for (var i = 0; i < rows.length; i++) {
    if (String(rows[i][col['Submission ID']]) === v.submissionId) return { ok: true, id: String(rows[i][col['Registration ID']]) };
  }

  // 2. Global limit (cache-based, simple).
  if (!underRateLimit()) return { ok: false, code: 'busy' };

  // 3. Duplicate: same email OR same university + registration number (case-insensitive).
  var email = norm(v.email);
  var campusKey = norm(v.campus === 'Other' ? v.campusOther : v.campus);
  var student = norm(v.studentId);
  for (var j = 0; j < rows.length; j++) {
    var r = rows[j];
    var uni = r[col['University / Institute']];
    var rowCampus = norm(uni === 'Other' ? r[col['University (Other)']] : uni);
    if (norm(r[col['Email']]) === email || (rowCampus === campusKey && norm(r[col['Student Registration Number']]) === student)) {
      return { ok: false, code: 'duplicate' }; // never reveals the existing ID
    }
  }

  // 4. New ID. The counter is bumped before writing, so a number is never reused.
  var props = PropertiesService.getScriptProperties();
  var n = parseInt(props.getProperty('NEXT_NUMBER'), 10);
  if (!(n >= 1)) n = 1;
  props.setProperty('NEXT_NUMBER', String(n + 1));
  var id = 'LS26-' + pad(n, 4) + '-' + randomChars(4);

  var out = [];
  for (var c = 0; c < head.length; c++) out.push('');
  out[col['Timestamp']] = Utilities.formatDate(new Date(), 'Asia/Colombo', "yyyy-MM-dd'T'HH:mm:ss");
  out[col['Registration ID']] = id;
  out[col['Full Name']] = safeText(v.fullName);
  out[col['Student Registration Number']] = safeText(v.studentId);
  out[col['Email']] = safeText(v.email);
  out[col['WhatsApp']] = v.whatsapp; // normalised 07XXXXXXXX; plain-text column
  out[col['Faculty']] = safeText(v.faculty);
  out[col['University / Institute']] = v.campus;
  out[col['University (Other)']] = safeText(v.campusOther);
  out[col['Degree Programme']] = safeText(v.degree);
  out[col['Year & Semester']] = v.year;
  out[col['Leadership Skill to Improve']] = safeText(v.leadershipSkill);
  out[col['Expectations from Webinar 01']] = safeText(v.expectations);
  out[col['Undergraduate Confirmed']] = 'Yes';
  out[col['Submission ID']] = v.submissionId;
  sheet.appendRow(out);
  return { ok: true, id: id };
}

// ---------------------------------------------------------------- validation

function validate(d) {
  var f = {};
  var v = {};
  v.fullName = str(d.fullName);
  v.campus = str(d.campus);
  v.campusOther = str(d.campusOther);
  v.studentId = str(d.studentId);
  v.faculty = str(d.faculty);
  v.leadershipSkill = str(d.leadershipSkill);
  v.expectations = str(d.expectations);
  v.degree = str(d.degree);
  v.year = str(d.year);
  v.email = str(d.email).toLowerCase();
  v.submissionId = str(d.submissionId);

  if (v.fullName.length < 2 || v.fullName.length > 100) f.fullName = 'Invalid name.';
  if (CAMPUSES.indexOf(v.campus) === -1) f.campus = 'Invalid campus.';
  if (v.campus === 'Other') {
    if (v.campusOther.length < 2 || v.campusOther.length > 100) f.campusOther = 'Invalid campus name.';
  } else {
    v.campusOther = '';
  }
  if (v.studentId.length < 3 || v.studentId.length > 30 || !/^[A-Za-z0-9\-\/]+$/.test(v.studentId)) f.studentId = 'Invalid student ID.';
  if (v.faculty.length < 2 || v.faculty.length > 100) f.faculty = 'Invalid faculty.';
  if (v.leadershipSkill.length > 500) f.leadershipSkill = 'Too long.';
  if (v.expectations.length > 500) f.expectations = 'Too long.';
  if (v.degree.length < 2 || v.degree.length > 100) f.degree = 'Invalid degree programme.';
  if (YEARS.indexOf(v.year) === -1) f.year = 'Invalid year.';
  if (v.email.length > 254 || !/^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/.test(v.email) || v.email.split('@').length !== 2) f.email = 'Invalid email.';
  v.whatsapp = normalisePhone(d.whatsapp);
  if (!v.whatsapp) f.whatsapp = 'Invalid WhatsApp number.';
  if (d.undergrad !== true) f.undergrad = 'Undergraduate confirmation required.';
  if (!/^[A-Za-z0-9\-]{8,64}$/.test(v.submissionId)) f.submissionId = 'Invalid submission.';

  // No control characters in free-text fields.
  var texts = ['fullName', 'campusOther', 'studentId', 'faculty', 'degree', 'email'];
  for (var i = 0; i < texts.length; i++) {
    if (/[\u0000-\u001F\u007F]/.test(v[texts[i]])) f[texts[i]] = 'Invalid characters.';
  }
  // Optional answers may contain line breaks and tabs, but no other control characters.
  var longs = ['leadershipSkill', 'expectations'];
  for (var q = 0; q < longs.length; q++) {
    if (/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/.test(v[longs[q]])) f[longs[q]] = 'Invalid characters.';
  }

  for (var k in f) { if (f.hasOwnProperty(k)) return { ok: false, fields: f }; }
  return { ok: true, values: v };
}

function normalisePhone(raw) {
  var s = (typeof raw === 'string' ? raw : '').replace(/[\s\-]/g, '');
  if (/^\+947\d{8}$/.test(s)) s = '0' + s.slice(3);
  else if (/^947\d{8}$/.test(s)) s = '0' + s.slice(2);
  return /^07\d{8}$/.test(s) ? s : '';
}

// ---------------------------------------------------------------- helpers

/** Formula-injection guard: a leading = + - @ tab or CR gets an apostrophe in front. */
function safeText(s) {
  s = String(s);
  return /^[=+\-@\t\r]/.test(s) ? "'" + s : s;
}

/** Comparison key: trimmed, lower case, without the apostrophe added by safeText. */
function norm(s) {
  return String(s === null || s === undefined ? '' : s).replace(/^'/, '').trim().toLowerCase();
}

function str(x) {
  return (typeof x === 'string' ? x : '').trim();
}

function pad(n, width) {
  var s = String(n);
  while (s.length < width) s = '0' + s;
  return s;
}

function randomChars(n) {
  var out = '';
  for (var i = 0; i < n; i++) out += ID_CHARS.charAt(Math.floor(Math.random() * ID_CHARS.length));
  return out;
}

function randomDigits(n) {
  var out = '';
  for (var i = 0; i < n; i++) out += String(Math.floor(Math.random() * 10));
  return out;
}

/** More than MAX_PER_MINUTE new registrations in one minute => "busy". Called inside the lock. */
function underRateLimit() {
  var cache = CacheService.getScriptCache();
  var key = 'rl_' + Math.floor(Date.now() / 60000);
  var count = parseInt(cache.get(key) || '0', 10);
  if (count >= MAX_PER_MINUTE) return false;
  cache.put(key, String(count + 1), 120);
  return true;
}

function reply(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
