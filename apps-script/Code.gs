/**
 * Lead Spring 2.0 — Pitch Perfect backend (Google Apps Script, bound to the Google Sheet).
 *
 * - Only doPost is exposed. It never returns Sheet or Drive data, and never the access token.
 * - Called only by the Vercel functions api/pp/start.js and api/pp/complete.js (never by the browser).
 * - Script Property FORM_TOKEN must match the "token" those functions send.
 * - Run setup() once from the editor (it creates the Drive folder and the PP_Teams / PP_Members tabs).
 * - "start":    validates, reuses or creates the team (ID PP26-001...), makes the Drive folder and one
 *               resumable upload link per file, and returns the links.
 * - "complete": checks every PHOTO exists in the team folder with the exact size and marks the team Complete.
 *               The proposal PDF is optional: it is recorded as Submitted when it arrived in full, else Missing.
 *               The team's secret-code HASH (made by the Vercel function) is stored here. The code itself never is.
 *               The confirmation email is OFF (see SEND_CONFIRMATION_EMAIL below).
 * - "proposal_start" / "proposal_complete": the proposal page. proposal_start checks team ID + code hash in constant time
 *               (5 wrong tries lock the team for 30 minutes) and makes an upload link; proposal_complete verifies the exact
 *               size, trashes the old proposal and sets Proposal Status = Submitted.
 * - resetSubmissionCode("PP26-001"): run from the editor for a team that lost its code (see below).
 *
 * SCRIPT PROPERTIES: FORM_TOKEN (required), SIGNING_SECRET (only for resetSubmissionCode: the SAME value as the
 * SIGNING_SECRET env var on Vercel; it is never used to answer web requests).
 * Validation mirrors src/lib/validation.js. Keep both in sync.
 *
 * appsscript.json (Project Settings > "Show appsscript.json manifest file"). The email scope is NOT included
 * while the confirmation email is off:
 * {
 *   "timeZone": "Asia/Colombo",
 *   "exceptionLogging": "STACKDRIVER",
 *   "runtimeVersion": "V8",
 *   "oauthScopes": [
 *     "https://www.googleapis.com/auth/spreadsheets",
 *     "https://www.googleapis.com/auth/drive",
 *     "https://www.googleapis.com/auth/script.external_request"
 *   ],
 *   "webapp": { "executeAs": "USER_DEPLOYING", "access": "ANYONE_ANONYMOUS" }
 * }
 *
 * TO TURN THE CONFIRMATION EMAIL BACK ON:
 *   1. Set SEND_CONFIRMATION_EMAIL = true (just below).
 *   2. Add "https://www.googleapis.com/auth/script.send_mail" to oauthScopes in appsscript.json.
 *   3. Run setup() once and approve the email permission.
 *   4. Deploy > Manage deployments > pencil > Version: New version > Deploy (the URL stays the same).
 */

/** Master switch. false = no confirmation email is sent and no email permission is needed. */
var SEND_CONFIRMATION_EMAIL = false;

var ROOT_NAME = 'LeadSpring 2.0 - Pitch Perfect';
var TEAMS_TAB = 'PP_Teams';
var MEMBERS_TAB = 'PP_Members';
var TEAM_HEADERS = [
  'Team ID', 'Created', 'Updated', 'Status', 'Team Name', 'Project Title', 'Member Count', 'Leader Email',
  'Folder Link', 'Folder ID', 'Proposal File ID', 'Confirmation Email',
  'Prototype Type', 'Prototype Details', // added last so the older columns never shift; old rows stay blank here
  'Proposal Status', 'Proposal Submitted At', 'Code Hash', 'Failed Attempts', 'Locked Until' // proposal page + secret code
];
// Headers added after launch. If an existing sheet lacks them, they are appended at the END (cols_ / setup).
var ADDED_LATER = {
  'Prototype Type': true, 'Prototype Details': true,
  'Proposal Status': true, 'Proposal Submitted At': true, 'Code Hash': true, 'Failed Attempts': true, 'Locked Until': true
};
var MAX_WRONG_CODES = 5;
var LOCK_MINUTES = 30;
var CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // 31 characters: no 0, O, 1, I or L (same as the website)
var CODE_LENGTH = 12;
var PENDING_SUFFIX = '_proposal_pending.pdf';
var MAX_MEMBERS = 4;
var PROTOTYPE_NONE = 'No prototype yet (business proposal only)';
var PROTOTYPE_TYPES = [
  PROTOTYPE_NONE,
  'Website / Web app', 'Mobile app', 'Software system / platform', 'Hardware / IoT device',
  'AI / ML model', 'Robotics / Embedded', 'Game', 'Other'
]; // same list as src/lib/validation.js (a prototype is OPTIONAL)
var MEMBER_HEADERS = ['Team ID', 'Member No', 'Name', 'University', 'WhatsApp', 'Email', 'Photo File ID'];

var TZ = 'Asia/Colombo';
var PROPOSAL_MAX = 20971520;   // 20 MB, one PDF
var OLD_PROPOSAL_HEADER = 'ZIP File ID'; // header used before the proposal-only change; setup() renames it
var PHOTO_MAX = 5242880;   // 5 MB
var PHOTO_TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png' };
var MAX_BODY_CHARS = 8000;
var MAX_PER_MINUTE = 30;
var LOCK_WAIT_MS = 10000;
var ORIGIN_RE = /^https?:\/\/[A-Za-z0-9.-]{1,200}(:[0-9]{1,5})?$/;
var SESSION_ENDPOINT = 'https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id,name,size';
var SESSION_PREFIX = 'https://www.googleapis.com/upload/drive/v3/files?';
var CONTACT_LINES = 'Risadi Weerasinghe: +94 72 725 0101\nSiluni Geevindi: +94 77 393 5677';

// ---------------------------------------------------------------- setup

/**
 * Run once from the Apps Script editor. Safe to run twice. Approve the permissions when asked.
 * Creates or reuses the Drive folder and the two tabs. Never touches other tabs or their data.
 * Asks for the email permission only when SEND_CONFIRMATION_EMAIL is true.
 */
function setup() {
  var props = PropertiesService.getScriptProperties();

  var it = DriveApp.getFoldersByName(ROOT_NAME);
  var root = it.hasNext() ? it.next() : DriveApp.createFolder(ROOT_NAME);
  props.setProperty('PP_ROOT_FOLDER_ID', root.getId());

  var ss = SpreadsheetApp.getActiveSpreadsheet();
  ensureTab_(ss, TEAMS_TAB, TEAM_HEADERS);
  ensureTab_(ss, MEMBERS_TAB, MEMBER_HEADERS);

  if (!props.getProperty('PP_NEXT_NUMBER')) props.setProperty('PP_NEXT_NUMBER', '1');

  if (SEND_CONFIRMATION_EMAIL) {
    // Asks for the email permission now (sends nothing).
    console.log('Email permission OK. Daily email quota left: ' + MailApp.getRemainingDailyQuota());
  } else {
    console.log('Confirmation email is OFF (SEND_CONFIRMATION_EMAIL = false). No email permission needed.');
  }
  if (!props.getProperty('FORM_TOKEN')) {
    console.warn('FORM_TOKEN is not set yet. Add it in Project Settings > Script properties.');
  }
  console.log('Setup complete. Drive folder "' + ROOT_NAME + '" and tabs ' + TEAMS_TAB + ' / ' + MEMBERS_TAB + ' are ready.');
}

function ensureTab_(ss, name, headers) {
  var sheet = ss.getSheetByName(name) || ss.insertSheet(name);
  if (sheet.getLastRow() > 0) {
    // Already has content: leave the data alone. Only the one old header "ZIP File ID" is renamed.
    if (name === TEAMS_TAB) {
      var head = sheet.getRange(1, 1, 1, Math.max(sheet.getLastColumn(), 1)).getValues()[0].map(String);
      var at = head.indexOf(OLD_PROPOSAL_HEADER);
      if (at >= 0 && head.indexOf('Proposal File ID') === -1) sheet.getRange(1, at + 1).setValue('Proposal File ID');
      cols_(sheet, headers); // appends "Prototype Type" and "Prototype Details" at the end if they are missing
    }
    return;
  }
  if (sheet.getMaxColumns() < headers.length) sheet.insertColumnsAfter(sheet.getMaxColumns(), headers.length - sheet.getMaxColumns());
  // Plain-text format so nothing is turned into a formula, number or date.
  sheet.getRange(1, 1, sheet.getMaxRows(), sheet.getMaxColumns()).setNumberFormat('@');
  sheet.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold');
  sheet.setFrozenRows(1);
}

/**
 * Optional check from the editor: does Google accept a session request that carries an Origin header?
 * Logs only a status. Creates no file.
 */
function selfTest() {
  var folderId = PropertiesService.getScriptProperties().getProperty('PP_ROOT_FOLDER_ID');
  var r = createSession_(folderId, 'selftest.pdf', 1000, 'application/pdf', 'http://localhost:3000');
  console.log(r.ok ? 'OK: Google accepted the Origin header and returned a session URL.' : 'FAILED: ' + JSON.stringify(r));
}

// ---------------------------------------------------------------- entry point

function doPost(e) {
  try {
    var raw = e && e.postData && e.postData.contents;
    if (!raw || typeof raw !== 'string' || raw.length > MAX_BODY_CHARS) return reply_({ ok: false, code: 'invalid' });
    var data;
    try { data = JSON.parse(raw); } catch (parseErr) { return reply_({ ok: false, code: 'invalid' }); }
    if (!data || typeof data !== 'object' || Array.isArray(data)) return reply_({ ok: false, code: 'invalid' });

    var expected = PropertiesService.getScriptProperties().getProperty('FORM_TOKEN');
    if (!expected || typeof data.token !== 'string' || !safeEqual_(data.token, expected)) return reply_({ ok: false, code: 'error' });

    if (data.action === 'start') return reply_(start_(data));
    if (data.action === 'complete') return reply_(complete_(data));
    if (data.action === 'proposal_start') return reply_(proposalStart_(data));
    if (data.action === 'proposal_complete') return reply_(proposalComplete_(data));
    return reply_({ ok: false, code: 'invalid' });
  } catch (err) {
    console.error('doPost failed', err && err.name); // no personal data in logs
    return reply_({ ok: false, code: 'error' });      // fail closed
  }
}

// ---------------------------------------------------------------- start

function start_(d) {
  var checked = validateStart_(d);
  if (!checked.ok) return { ok: false, code: 'invalid' };
  var v = checked.values;

  var lock = LockService.getScriptLock();
  try { lock.waitLock(LOCK_WAIT_MS); } catch (lockErr) { return { ok: false, code: 'busy' }; }
  var team;
  try {
    team = prepareTeam_(v);
  } catch (err) {
    console.error('prepareTeam failed', err && err.name);
    team = { ok: false, code: 'error' };
  } finally {
    lock.releaseLock();
  }
  if (!team.ok) return team;

  // Upload links are made outside the lock (they only call Drive).
  var files = [];
  if (v.proposalSize > 0) files.push({ role: 'proposal', name: team.id + '_proposal.pdf', size: v.proposalSize, type: 'application/pdf' });
  for (var i = 0; i < v.members.length; i++) {
    var m = v.members[i];
    files.push({ role: 'photo' + (i + 1), name: team.id + '_M' + (i + 1) + '_photo.' + PHOTO_TYPES[m.photoType], size: m.photoSize, type: m.photoType });
  }
  var uploads = [];
  for (var f = 0; f < files.length; f++) {
    var s = createSession_(team.folderId, files[f].name, files[f].size, files[f].type, v.origin);
    if (!s.ok) return { ok: false, code: 'error' }; // the team stays Incomplete; a retry reuses it
    uploads.push({ role: files[f].role, name: files[f].name, size: files[f].size, url: s.url });
  }
  return { ok: true, teamId: team.id, uploads: uploads };
}

/** Runs inside the script lock. Reuses an Incomplete team of the same leader email, or creates a new one. */
function prepareTeam_(v) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var teams = ss.getSheetByName(TEAMS_TAB);
  var members = ss.getSheetByName(MEMBERS_TAB);
  if (!teams || !members) { console.error('Tabs missing: run setup()'); return { ok: false, code: 'error' }; }
  var tc = cols_(teams, TEAM_HEADERS);
  var mc = cols_(members, MEMBER_HEADERS);
  if (!tc || !mc) { console.error('Headers missing: run setup()'); return { ok: false, code: 'error' }; }
  if (!underRateLimit_()) return { ok: false, code: 'busy' };

  var leader = norm_(v.members[0].email);
  var width = Math.max(teams.getLastColumn(), TEAM_HEADERS.length);
  var lastRow = teams.getLastRow();
  var rows = lastRow > 1 ? teams.getRange(2, 1, lastRow - 1, width).getValues() : [];
  var found = -1;
  for (var i = 0; i < rows.length; i++) {
    if (norm_(rows[i][tc['Leader Email']]) === leader) { found = i; break; }
  }
  var now = Utilities.formatDate(new Date(), TZ, "yyyy-MM-dd'T'HH:mm:ss");
  var id, folder, rowNumber, row;

  if (found >= 0) {
    row = rows[found];
    if (String(row[tc['Status']]) === 'Complete') return { ok: false, code: 'duplicate' }; // never reveals the ID
    id = String(row[tc['Team ID']]);
    rowNumber = found + 2;
    folder = null;
    try { folder = DriveApp.getFolderById(String(row[tc['Folder ID']])); if (folder.isTrashed()) folder = null; } catch (e1) { folder = null; }
    if (folder) {
      var old = folder.getFiles();
      while (old.hasNext()) old.next().setTrashed(true); // old files from the earlier attempt
      folder.setName(folderName_(id, v.projectTitle));
    }
  } else {
    var props = PropertiesService.getScriptProperties();
    var n = parseInt(props.getProperty('PP_NEXT_NUMBER'), 10);
    if (!(n >= 1)) n = 1;
    props.setProperty('PP_NEXT_NUMBER', String(n + 1)); // bumped before writing: a number is never reused
    id = 'PP26-' + pad_(n, 3);
    row = [];
    for (var c = 0; c < width; c++) row.push('');
    row[tc['Team ID']] = id;
    row[tc['Created']] = now;
    rowNumber = 0;
    folder = null;
  }
  if (!folder) {
    var rootId = PropertiesService.getScriptProperties().getProperty('PP_ROOT_FOLDER_ID');
    if (!rootId) return { ok: false, code: 'error' };
    folder = DriveApp.getFolderById(rootId).createFolder(folderName_(id, v.projectTitle));
  }

  row[tc['Updated']] = now;
  row[tc['Status']] = 'Incomplete';
  row[tc['Team Name']] = safeText_(v.teamName);
  row[tc['Project Title']] = safeText_(v.projectTitle);
  row[tc['Member Count']] = String(v.members.length);
  row[tc['Leader Email']] = safeText_(v.members[0].email);
  row[tc['Folder Link']] = folder.getUrl();
  row[tc['Folder ID']] = folder.getId();
  row[tc['Proposal File ID']] = '';
  row[tc['Confirmation Email']] = '';
  row[tc['Proposal Status']] = '';       // set when the team completes
  row[tc['Proposal Submitted At']] = '';
  row[tc['Code Hash']] = '';             // the secret code is made when the team completes
  row[tc['Failed Attempts']] = '';
  row[tc['Locked Until']] = '';
  row[tc['Prototype Type']] = safeText_(v.prototypeType);
  row[tc['Prototype Details']] = safeText_(v.prototypeOther); // text typed by the team: formula-safe
  if (rowNumber) teams.getRange(rowNumber, 1, 1, width).setValues([row]);
  else teams.appendRow(row);

  // Replace this team's member rows.
  var mLast = members.getLastRow();
  if (mLast > 1) {
    var ids = members.getRange(2, mc['Team ID'] + 1, mLast - 1, 1).getValues();
    for (var r = ids.length - 1; r >= 0; r--) {
      if (String(ids[r][0]) === id) members.deleteRow(r + 2);
    }
  }
  var mWidth = Math.max(members.getLastColumn(), MEMBER_HEADERS.length);
  for (var k = 0; k < v.members.length; k++) {
    var out = [];
    for (var z = 0; z < mWidth; z++) out.push('');
    out[mc['Team ID']] = id;
    out[mc['Member No']] = String(k + 1);
    out[mc['Name']] = safeText_(v.members[k].name);
    out[mc['University']] = safeText_(v.members[k].university);
    out[mc['WhatsApp']] = v.members[k].whatsapp; // normalised 07XXXXXXXX, plain-text column
    out[mc['Email']] = safeText_(v.members[k].email);
    members.appendRow(out);
  }
  return { ok: true, id: id, folderId: folder.getId() };
}

// ---------------------------------------------------------------- complete

function complete_(d) {
  var teamId = str_(d.teamId);
  var codeHash = str_(d.codeHash);
  if (!/^PP26-[0-9]{3,}$/.test(teamId) || !/^[0-9a-f]{64}$/.test(codeHash) || !Array.isArray(d.files) || d.files.length < 1 || d.files.length > MAX_MEMBERS + 1) return { ok: false, code: 'invalid' };
  var want = [];
  for (var i = 0; i < d.files.length; i++) {
    var f = d.files[i];
    if (!f || typeof f !== 'object' || typeof f.role !== 'string' || typeof f.name !== 'string' || !isFinite(f.size) || Math.floor(f.size) !== f.size || f.size < 1) return { ok: false, code: 'invalid' };
    var okName = f.role === 'proposal'
      ? f.name === teamId + '_proposal.pdf'
      : /^photo[1-4]$/.test(f.role) && new RegExp('^' + teamId + '_M' + f.role.charAt(5) + '_photo\\.(jpg|png)$').test(f.name);
    if (!okName) return { ok: false, code: 'invalid' };
    want.push({ role: f.role, name: f.name, size: f.size });
  }

  var lock = LockService.getScriptLock();
  try { lock.waitLock(LOCK_WAIT_MS); } catch (lockErr) { return { ok: false, code: 'busy' }; }
  try {
    return completeLocked_(teamId, want, codeHash);
  } catch (err) {
    console.error('complete failed', err && err.name);
    return { ok: false, code: 'error' };
  } finally {
    lock.releaseLock();
  }
}

function completeLocked_(teamId, want, codeHash) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var teams = ss.getSheetByName(TEAMS_TAB);
  var members = ss.getSheetByName(MEMBERS_TAB);
  if (!teams || !members) return { ok: false, code: 'error' };
  var tc = cols_(teams, TEAM_HEADERS);
  var mc = cols_(members, MEMBER_HEADERS);
  if (!tc || !mc) return { ok: false, code: 'error' };

  var width = Math.max(teams.getLastColumn(), TEAM_HEADERS.length);
  var lastRow = teams.getLastRow();
  var rows = lastRow > 1 ? teams.getRange(2, 1, lastRow - 1, width).getValues() : [];
  var at = -1;
  for (var i = 0; i < rows.length; i++) { if (String(rows[i][tc['Team ID']]) === teamId) { at = i; break; } }
  if (at < 0) return { ok: false, code: 'error' };
  var row = rows[at];
  if (String(row[tc['Status']]) === 'Complete') {
    // Safe retry (no second email). codeSet tells the caller whether the code it holds is the one stored.
    var storedHash = String(row[tc['Code Hash']] || '');
    var same = storedHash !== '' && safeEqual_(storedHash, codeHash);
    if (storedHash === '') { // an older Complete team that never had a code: store this one (the token proves a fresh registration)
      teams.getRange(at + 2, tc['Code Hash'] + 1).setValue(codeHash);
      same = true;
    }
    return { ok: true, id: teamId, proposal: proposalStatus_(row, tc), codeSet: same };
  }

  // The files asked for: one photo per member (required) + the proposal PDF (optional).
  var count = parseInt(row[tc['Member Count']], 10);
  var roles = {};
  for (var w = 0; w < want.length; w++) roles[want[w].role] = true;
  var hasProposal = roles.proposal === true;
  if (want.length !== count + (hasProposal ? 1 : 0)) return { ok: false, code: 'invalid' };
  for (var p = 1; p <= count; p++) { if (!roles['photo' + p]) return { ok: false, code: 'invalid' }; }

  var folder;
  try { folder = DriveApp.getFolderById(String(row[tc['Folder ID']])); } catch (e1) { return { ok: false, code: 'error' }; }
  var ids = {};
  var missing = [];
  var proposalMissing = false;
  for (var j = 0; j < want.length; j++) {
    var it = folder.getFilesByName(want[j].name);
    var hit = '';
    while (it.hasNext()) {
      var file = it.next();
      if (file.getSize() === want[j].size) { hit = file.getId(); break; }
    }
    if (hit) ids[want[j].role] = hit;
    else if (want[j].role === 'proposal') proposalMissing = true; // the team is still registered, status Missing
    else missing.push(want[j].role);
  }
  if (missing.length) return { ok: false, code: 'incomplete', missing: missing };

  var now = Utilities.formatDate(new Date(), TZ, "yyyy-MM-dd'T'HH:mm:ss");
  row[tc['Status']] = 'Complete';
  row[tc['Updated']] = now;
  row[tc['Proposal File ID']] = ids.proposal || '';
  row[tc['Proposal Status']] = ids.proposal ? 'Submitted' : 'Missing';
  row[tc['Proposal Submitted At']] = ids.proposal ? now : '';
  row[tc['Code Hash']] = codeHash;
  row[tc['Failed Attempts']] = '0';
  row[tc['Locked Until']] = '';
  teams.getRange(at + 2, 1, 1, width).setValues([row]);

  var mLast = members.getLastRow();
  var mWidth = Math.max(members.getLastColumn(), MEMBER_HEADERS.length);
  var mrows = mLast > 1 ? members.getRange(2, 1, mLast - 1, mWidth).getValues() : [];
  var leaderName = '';
  for (var m = 0; m < mrows.length; m++) {
    if (String(mrows[m][mc['Team ID']]) !== teamId) continue;
    var no = String(mrows[m][mc['Member No']]);
    members.getRange(m + 2, mc['Photo File ID'] + 1).setValue(ids['photo' + no] || '');
    if (no === '1') leaderName = unquote_(mrows[m][mc['Name']]);
  }

  // Confirmation email: OFF unless SEND_CONFIRMATION_EMAIL is true. Only runs when a team becomes Complete
  // (a second complete for a Complete team returns above, so nothing is sent twice).
  // A failure here must not fail the registration. The Sheet records Off, Sent or Failed.
  var mailStatus = 'Off';
  if (SEND_CONFIRMATION_EMAIL) {
    mailStatus = 'Sent';
    try {
      MailApp.sendEmail({
        to: unquote_(row[tc['Leader Email']]),
        subject: 'Pitch Perfect registration confirmed: ' + teamId,
        body: [
          'Hello ' + leaderName + ',',
          '',
          'Your team "' + unquote_(row[tc['Team Name']]) + '" is registered for Pitch Perfect.',
          '',
          'Team ID: ' + teamId,
          '',
          'Please keep this ID. Team members and team details are locked after registering. To submit or replace your proposal before the deadline, use the proposal page with your team ID and secret code (lost your code? contact the Program Co-Leads). For emergencies, such as illness or a member being unable to take part, send a written request with supporting proof to the Program Co-Leads by 25 December 2026:',
          CONTACT_LINES,
          '',
          'LeadSpring 2.0'
        ].join('\n'),
        name: 'LeadSpring 2.0'
      });
    } catch (mailErr) {
      mailStatus = 'Failed';
      console.error('Confirmation email failed', mailErr && mailErr.name);
    }
  }
  teams.getRange(at + 2, tc['Confirmation Email'] + 1).setValue(mailStatus);
  return { ok: true, id: teamId, proposal: ids.proposal ? 'Submitted' : 'Missing', codeSet: true };
}

/** 'Submitted' or 'Missing'. Old rows with a blank status count as Missing. */
function proposalStatus_(row, tc) {
  return String(row[tc['Proposal Status']] || '') === 'Submitted' ? 'Submitted' : 'Missing';
}

// ---------------------------------------------------------------- proposal page (secret code)

/** Row positions + data for one team, or null. Call inside the lock. */
function findTeam_(teamId) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var teams = ss.getSheetByName(TEAMS_TAB);
  if (!teams) return null;
  var tc = cols_(teams, TEAM_HEADERS);
  if (!tc) return null;
  var width = Math.max(teams.getLastColumn(), TEAM_HEADERS.length);
  var lastRow = teams.getLastRow();
  var rows = lastRow > 1 ? teams.getRange(2, 1, lastRow - 1, width).getValues() : [];
  for (var i = 0; i < rows.length; i++) {
    if (String(rows[i][tc['Team ID']]) === teamId) return { sheet: teams, tc: tc, row: rows[i], rowNumber: i + 2 };
  }
  return null;
}

function nowIso_(offsetMinutes) {
  return Utilities.formatDate(new Date(Date.now() + (offsetMinutes || 0) * 60000), TZ, "yyyy-MM-dd'T'HH:mm:ssXXX");
}

/** Milliseconds from a Locked Until cell (text, or a Date if Sheets converted it). 0 = not locked. */
function lockedUntilMs_(cell) {
  if (cell instanceof Date) return cell.getTime();
  var t = Date.parse(String(cell || ''));
  return isNaN(t) ? 0 : t;
}

/**
 * Checks the team ID + code hash. Returns true only for a Complete team with a stored hash that is not locked and
 * matches. Every other case returns false and the caller gives the SAME answer ("denied"), so nothing reveals whether
 * a team ID exists. A wrong code counts toward the lock: 5 wrong tries lock the team for 30 minutes.
 * Runs inside the script lock.
 */
function checkCode_(teamId, codeHash) {
  var t = findTeam_(teamId);
  if (!t) return { ok: false };
  var tc = t.tc;
  var stored = String(t.row[tc['Code Hash']] || '');
  if (String(t.row[tc['Status']]) !== 'Complete' || stored === '') return { ok: false }; // old rows have no code until reset
  var cell = function (name) { return t.sheet.getRange(t.rowNumber, tc[name] + 1); };
  if (lockedUntilMs_(t.row[tc['Locked Until']]) > Date.now()) return { ok: false };
  if (safeEqual_(stored, codeHash)) {
    var failedNow = parseInt(t.row[tc['Failed Attempts']], 10) || 0;
    if (failedNow !== 0 || t.row[tc['Locked Until']] !== '') {
      cell('Failed Attempts').setValue('0');
      cell('Locked Until').setValue('');
    }
    return { ok: true, t: t };
  }
  var failed = (parseInt(t.row[tc['Failed Attempts']], 10) || 0) + 1;
  if (failed >= MAX_WRONG_CODES) {
    cell('Failed Attempts').setValue('0');
    cell('Locked Until').setValue(nowIso_(LOCK_MINUTES));
  } else {
    cell('Failed Attempts').setValue(String(failed));
  }
  return { ok: false };
}

function proposalStart_(d) {
  var teamId = str_(d.teamId);
  var codeHash = str_(d.codeHash);
  var origin = str_(d.origin);
  var size = Number(d.proposalSize);
  if (!/^PP26-[0-9]{3,}$/.test(teamId) || !/^[0-9a-f]{64}$/.test(codeHash) || !ORIGIN_RE.test(origin)) return { ok: false, code: 'invalid' };
  if (!isFinite(size) || Math.floor(size) !== size || size < 1 || size > PROPOSAL_MAX) return { ok: false, code: 'invalid' };

  var lock = LockService.getScriptLock();
  try { lock.waitLock(LOCK_WAIT_MS); } catch (lockErr) { return { ok: false, code: 'busy' }; }
  var folderId = '';
  try {
    if (!underRateLimit_('rlp_')) return { ok: false, code: 'busy' };
    var res = checkCode_(teamId, codeHash);
    if (!res.ok) return { ok: false, code: 'denied' };
    folderId = String(res.t.row[res.t.tc['Folder ID']]);
    // Old half-finished uploads of this page (never the real proposal) go to the trash.
    try {
      var folder = DriveApp.getFolderById(folderId);
      var pend = folder.getFilesByName(teamId + PENDING_SUFFIX);
      while (pend.hasNext()) pend.next().setTrashed(true);
    } catch (driveErr) { return { ok: false, code: 'error' }; }
  } catch (err) {
    console.error('proposalStart failed', err && err.name);
    return { ok: false, code: 'error' };
  } finally {
    lock.releaseLock();
  }
  var s = createSession_(folderId, teamId + PENDING_SUFFIX, size, 'application/pdf', origin);
  if (!s.ok) return { ok: false, code: 'error' };
  return { ok: true, teamId: teamId, url: s.url };
}

function proposalComplete_(d) {
  var teamId = str_(d.teamId);
  var size = Number(d.proposalSize);
  if (!/^PP26-[0-9]{3,}$/.test(teamId) || !isFinite(size) || Math.floor(size) !== size || size < 1 || size > PROPOSAL_MAX) return { ok: false, code: 'invalid' };
  var lock = LockService.getScriptLock();
  try { lock.waitLock(LOCK_WAIT_MS); } catch (lockErr) { return { ok: false, code: 'busy' }; }
  try {
    var t = findTeam_(teamId);
    if (!t || String(t.row[t.tc['Status']]) !== 'Complete') return { ok: false, code: 'error' };
    var folder = DriveApp.getFolderById(String(t.row[t.tc['Folder ID']]));
    var finalName = teamId + '_proposal.pdf';
    var pending = null;
    var it = folder.getFilesByName(teamId + PENDING_SUFFIX);
    while (it.hasNext()) {
      var f = it.next();
      if (f.getSize() === size) { pending = f; break; }
    }
    var cell = function (name) { return t.sheet.getRange(t.rowNumber, t.tc[name] + 1); };
    if (!pending) {
      // A repeated call after the swap already happened is fine: the final file is there with this size.
      var done = folder.getFilesByName(finalName);
      while (done.hasNext()) { if (done.next().getSize() === size && proposalStatus_(t.row, t.tc) === 'Submitted') return { ok: true }; }
      return { ok: false, code: 'incomplete' };
    }
    // Replace: the old proposal (and any older copies) go to the Drive trash; the new file takes the proper name.
    var old = folder.getFilesByName(finalName);
    while (old.hasNext()) old.next().setTrashed(true);
    pending.setName(finalName);
    var now = nowIso_(0);
    cell('Proposal File ID').setValue(pending.getId());
    cell('Proposal Status').setValue('Submitted');
    cell('Proposal Submitted At').setValue(now);
    cell('Updated').setValue(Utilities.formatDate(new Date(), TZ, "yyyy-MM-dd'T'HH:mm:ss"));
    return { ok: true };
  } catch (err) {
    console.error('proposalComplete failed', err && err.name);
    return { ok: false, code: 'error' };
  } finally {
    lock.releaseLock();
  }
}

/**
 * LOST CODE: run this from the Apps Script editor (Run > resetSubmissionCode after editing the line below, or call
 * resetSubmissionCodeFor() with the team ID typed into it). It makes a NEW code, stores only its hash, clears any
 * lockout, and prints the code in the Execution log ONLY. Give it to the verified team leader, never in a public place.
 * Needs the Script Property SIGNING_SECRET (same value as on Vercel).
 */
function resetSubmissionCodeFor() {
  resetSubmissionCode('PP26-001'); // <- type the team ID here, then Run
}

function resetSubmissionCode(teamId) {
  teamId = str_(teamId).toUpperCase();
  if (!/^PP26-[0-9]{3,}$/.test(teamId)) { console.error('Give a team ID like PP26-001.'); return; }
  var secret = PropertiesService.getScriptProperties().getProperty('SIGNING_SECRET');
  if (!secret || secret.length < 32) { console.error('Script property SIGNING_SECRET is missing or too short (use the same value as on Vercel).'); return; }
  var lock = LockService.getScriptLock();
  lock.waitLock(LOCK_WAIT_MS);
  try {
    var t = findTeam_(teamId);
    if (!t) { console.error('No team with that ID.'); return; }
    if (String(t.row[t.tc['Status']]) !== 'Complete') { console.error('That team has not finished registering (Status is not Complete).'); return; }
    var code = newCode_();
    var cell = function (name) { return t.sheet.getRange(t.rowNumber, t.tc[name] + 1); };
    cell('Code Hash').setValue(hashCode_(teamId, code, secret));
    cell('Failed Attempts').setValue('0');
    cell('Locked Until').setValue('');
    console.log('New secret code for ' + teamId + ': ' + code.match(/.{4}/g).join('-') + '   (shown only here; not stored)');
  } finally {
    lock.releaseLock();
  }
}

/** 12 characters from CODE_ALPHABET using Google's random UUIDs (rejection sampling, no bias). */
function newCode_() {
  var out = '';
  while (out.length < CODE_LENGTH) {
    var hex = Utilities.getUuid().replace(/-/g, '');
    for (var i = 0; i < hex.length && out.length < CODE_LENGTH; i += 2) {
      if (i === 12 || i === 16) continue; // the fixed version and variant bytes of a UUID are not random
      var b = parseInt(hex.substr(i, 2), 16);
      if (b < 248) out += CODE_ALPHABET.charAt(b % CODE_ALPHABET.length);
    }
  }
  return out;
}

/** HMAC-SHA256 (hex) of "pp-hash|TEAMID|CODE" keyed with SIGNING_SECRET. Must match hashCode() in api/_lib/pp.js. */
function hashCode_(teamId, code, secret) {
  var bytes = Utilities.computeHmacSha256Signature('pp-hash|' + teamId + '|' + code, secret);
  var hex = '';
  for (var i = 0; i < bytes.length; i++) hex += ('0' + (bytes[i] & 0xff).toString(16)).slice(-2);
  return hex;
}

// ---------------------------------------------------------------- Drive upload sessions

/** Creates a resumable session and returns { ok, url } only. The access token stays in here. */
function createSession_(folderId, name, size, type, origin) {
  if (!folderId) return { ok: false, code: 'error' };
  var res = UrlFetchApp.fetch(SESSION_ENDPOINT, {
    method: 'post',
    contentType: 'application/json; charset=UTF-8',
    payload: JSON.stringify({ name: name, parents: [folderId] }),
    headers: {
      Authorization: 'Bearer ' + ScriptApp.getOAuthToken(),
      'X-Upload-Content-Type': type,
      'X-Upload-Content-Length': String(size),
      Origin: origin
    },
    followRedirects: false,
    muteHttpExceptions: true
  });
  var status = res.getResponseCode();
  if (status !== 200) return { ok: false, code: 'drive_error', status: status }; // a number only, never Google's text
  var headers = res.getAllHeaders();
  var url = '';
  for (var k in headers) {
    if (String(k).toLowerCase() === 'location') url = String([].concat(headers[k])[0]);
  }
  if (url.indexOf(SESSION_PREFIX) !== 0) return { ok: false, code: 'error' };
  return { ok: true, url: url };
}

// ---------------------------------------------------------------- validation

function validateStart_(d) {
  var v = { members: [] };
  v.origin = str_(d.origin);
  v.teamName = str_(d.teamName);
  v.projectTitle = str_(d.projectTitle);
  v.proposalSize = (d.proposalSize === undefined || d.proposalSize === null) ? 0 : Number(d.proposalSize); // 0 = no proposal yet
  if (!ORIGIN_RE.test(v.origin)) return { ok: false };
  // Prototype is OPTIONAL. Missing or empty = "No prototype yet". "Other" needs a 2-100 character description;
  // for every other choice the description is ignored.
  if (d.prototypeType !== undefined && d.prototypeType !== null && typeof d.prototypeType !== 'string') return { ok: false };
  v.prototypeType = str_(d.prototypeType) || PROTOTYPE_NONE;
  if (PROTOTYPE_TYPES.indexOf(v.prototypeType) === -1) return { ok: false };
  v.prototypeOther = '';
  if (v.prototypeType === 'Other') {
    v.prototypeOther = str_(d.prototypeOther);
    if (!okText_(v.prototypeOther, 2, 100)) return { ok: false };
  }
  if (!okText_(v.teamName, 2, 100) || !okText_(v.projectTitle, 2, 100)) return { ok: false };
  if (!isFinite(v.proposalSize) || Math.floor(v.proposalSize) !== v.proposalSize || v.proposalSize < 0 || v.proposalSize > PROPOSAL_MAX) return { ok: false };
  if (!Array.isArray(d.members) || d.members.length < 1 || d.members.length > MAX_MEMBERS) return { ok: false };
  for (var i = 0; i < d.members.length; i++) {
    var m = d.members[i];
    if (!m || typeof m !== 'object') return { ok: false };
    var out = {
      name: str_(m.name),
      university: str_(m.university),
      email: str_(m.email).toLowerCase(),
      whatsapp: normalisePhone_(m.whatsapp),
      photoType: str_(m.photoType),
      photoSize: Number(m.photoSize)
    };
    if (!okText_(out.name, 2, 100) || !okText_(out.university, 2, 100)) return { ok: false };
    if (out.email.length > 254 || /[\u0000-\u001F\u007F]/.test(out.email) || !/^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/.test(out.email) || out.email.split('@').length !== 2) return { ok: false };
    if (!out.whatsapp) return { ok: false };
    if (!PHOTO_TYPES.hasOwnProperty(out.photoType)) return { ok: false };
    if (!isFinite(out.photoSize) || Math.floor(out.photoSize) !== out.photoSize || out.photoSize < 1 || out.photoSize > PHOTO_MAX) return { ok: false };
    v.members.push(out);
  }
  return { ok: true, values: v };
}

function okText_(s, min, max) {
  return s.length >= min && s.length <= max && !/[\u0000-\u001F\u007F]/.test(s);
}

function normalisePhone_(raw) {
  var s = (typeof raw === 'string' ? raw : '').replace(/[\s\-]/g, '');
  if (/^\+947\d{8}$/.test(s)) s = '0' + s.slice(3);
  else if (/^947\d{8}$/.test(s)) s = '0' + s.slice(2);
  return /^07\d{8}$/.test(s) ? s : '';
}

// ---------------------------------------------------------------- helpers

/** Formula-injection guard: a leading = + - @ tab or CR gets an apostrophe in front. */
function safeText_(s) {
  s = String(s);
  return /^[=+\-@\t\r]/.test(s) ? "'" + s : s;
}

/** Undo safeText_ (for the email and for comparisons). */
function unquote_(s) {
  return String(s === null || s === undefined ? '' : s).replace(/^'/, '');
}

function norm_(s) {
  return unquote_(s).trim().toLowerCase();
}

function str_(x) {
  return (typeof x === 'string' ? x : '').trim();
}

function pad_(n, width) {
  var s = String(n);
  while (s.length < width) s = '0' + s;
  return s;
}

/** Column positions by header name, or null if a header is missing. */
function cols_(sheet, headers) {
  var head = sheet.getRange(1, 1, 1, Math.max(sheet.getLastColumn(), 1)).getValues()[0].map(String);
  var out = {};
  for (var i = 0; i < headers.length; i++) {
    out[headers[i]] = head.indexOf(headers[i]);
    // Safety net: until setup() has renamed the old header, "ZIP File ID" counts as "Proposal File ID".
    if (out[headers[i]] === -1 && headers[i] === 'Proposal File ID') out[headers[i]] = head.indexOf(OLD_PROPOSAL_HEADER);
    // Columns added after launch: add the header at the END of row 1 (nothing shifts) and use that column.
    if (out[headers[i]] === -1 && ADDED_LATER[headers[i]]) {
      head.push(headers[i]);
      sheet.getRange(1, head.length).setValue(headers[i]);
      if (sheet.getMaxColumns() >= head.length) sheet.getRange(1, head.length, sheet.getMaxRows(), 1).setNumberFormat('@'); // plain text: no number or date conversion
      out[headers[i]] = head.length - 1;
    }
    if (out[headers[i]] === -1) return null;
  }
  return out;
}

function folderName_(id, title) {
  var clean = String(title).replace(/[^A-Za-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 40).trim();
  return clean ? id + ' - ' + clean : id;
}

/** More than MAX_PER_MINUTE new "start" requests in one minute => busy (own counter per page). Called inside the lock. */
function underRateLimit_(prefix) {
  var cache = CacheService.getScriptCache();
  var key = (prefix || 'rl_') + Math.floor(Date.now() / 60000);
  var count = parseInt(cache.get(key) || '0', 10);
  if (count >= MAX_PER_MINUTE) return false;
  cache.put(key, String(count + 1), 120);
  return true;
}

function reply_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function safeEqual_(a, b) {
  if (a.length !== b.length) return false;
  var diff = 0;
  for (var i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
