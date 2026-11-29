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
  'Timestamp', 'Registration ID', 'Full Name', 'Campus', 'Campus (Other)', 'Student ID',
  'Degree Programme', 'Year', 'Email', 'WhatsApp', 'Undergraduate Confirmed', 'Submission ID'
];
var COL = { TIME: 0, ID: 1, NAME: 2, CAMPUS: 3, CAMPUS_OTHER: 4, STUDENT: 5, DEGREE: 6, YEAR: 7, EMAIL: 8, PHONE: 9, UG: 10, SUB: 11 };

var CAMPUSES = [
  'SLIIT', 'University of Moratuwa', 'University of Colombo', 'University of Peradeniya',
  'University of Sri Jayewardenepura', 'University of Kelaniya', 'University of Ruhuna',
  'NSBM', 'IIT', 'KDU', 'Open University', 'Other'
];
var YEARS = ['Year 1', 'Year 2', 'Year 3', 'Year 4', 'Year 5+'];

var ID_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
var MAX_BODY_CHARS = 5000;
var MAX_PER_MINUTE = 30;
var LOCK_WAIT_MS = 10000; // keep shorter than the Vercel function's 15s wait for this script

// ---------------------------------------------------------------- setup

/** Run once from the Apps Script editor. Safe to run twice. */
function setup() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);

  // Plain-text format on every column so nothing is turned into a formula, number or date.
  sheet.getRange(1, 1, sheet.getMaxRows(), HEADERS.length).setNumberFormat('@');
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

  var lastRow = sheet.getLastRow();
  var rows = lastRow > 1 ? sheet.getRange(2, 1, lastRow - 1, HEADERS.length).getValues() : [];

  // 1. Safe retry: same submissionId returns the same ID.
  for (var i = 0; i < rows.length; i++) {
    if (String(rows[i][COL.SUB]) === v.submissionId) return { ok: true, id: String(rows[i][COL.ID]) };
  }

  // 2. Global limit (cache-based, simple).
  if (!underRateLimit()) return { ok: false, code: 'busy' };

  // 3. Duplicate: same email OR same campus + student ID (case-insensitive).
  var email = norm(v.email);
  var campusKey = norm(v.campus === 'Other' ? v.campusOther : v.campus);
  var student = norm(v.studentId);
  for (var j = 0; j < rows.length; j++) {
    var r = rows[j];
    var rowCampus = norm(r[COL.CAMPUS] === 'Other' ? r[COL.CAMPUS_OTHER] : r[COL.CAMPUS]);
    if (norm(r[COL.EMAIL]) === email || (rowCampus === campusKey && norm(r[COL.STUDENT]) === student)) {
      return { ok: false, code: 'duplicate' }; // never reveals the existing ID
    }
  }

  // 4. New ID. The counter is bumped before writing, so a number is never reused.
  var props = PropertiesService.getScriptProperties();
  var n = parseInt(props.getProperty('NEXT_NUMBER'), 10);
  if (!(n >= 1)) n = 1;
  props.setProperty('NEXT_NUMBER', String(n + 1));
  var id = 'LS26-' + pad(n, 4) + '-' + randomChars(4);

  sheet.appendRow([
    Utilities.formatDate(new Date(), 'Asia/Colombo', "yyyy-MM-dd'T'HH:mm:ss"),
    id,
    safeText(v.fullName),
    v.campus,
    safeText(v.campusOther),
    safeText(v.studentId),
    safeText(v.degree),
    v.year,
    safeText(v.email),
    v.whatsapp, // normalised phone; plain-text column, stored as-is
    'Yes',
    v.submissionId
  ]);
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
  if (v.degree.length < 2 || v.degree.length > 100) f.degree = 'Invalid degree programme.';
  if (YEARS.indexOf(v.year) === -1) f.year = 'Invalid year.';
  if (v.email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.email)) f.email = 'Invalid email.';
  v.whatsapp = normalisePhone(d.whatsapp);
  if (!v.whatsapp) f.whatsapp = 'Invalid WhatsApp number.';
  if (d.undergrad !== true) f.undergrad = 'Undergraduate confirmation required.';
  if (!/^[A-Za-z0-9\-]{8,64}$/.test(v.submissionId)) f.submissionId = 'Invalid submission.';

  // No control characters in free-text fields.
  var texts = ['fullName', 'campusOther', 'studentId', 'degree', 'email'];
  for (var i = 0; i < texts.length; i++) {
    if (/[\u0000-\u001F\u007F]/.test(v[texts[i]])) f[texts[i]] = 'Invalid characters.';
  }

  for (var k in f) { if (f.hasOwnProperty(k)) return { ok: false, fields: f }; }
  return { ok: true, values: v };
}

function normalisePhone(raw) {
  var s = str(raw).replace(/[\s\-().]/g, '');
  if (/^07\d{8}$/.test(s)) return '+94' + s.slice(1);
  if (/^7\d{8}$/.test(s)) return '+94' + s;
  if (/^\+947\d{8}$/.test(s)) return s;
  if (/^\+\d{8,15}$/.test(s)) return s;
  return '';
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
