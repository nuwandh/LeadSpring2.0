/**
 * Lead Spring 2.0 — Pitch Perfect upload TEST (Phase 3). TEMPORARY.
 * Paste into a NEW, separate Apps Script project (not the webinar registration script).
 *
 * Proves that a ZIP can go straight from the browser to Drive:
 *   Vercel function -> this script ("start") -> Drive resumable session URL -> browser uploads to it.
 *   Vercel function -> this script ("check") -> file name + size in the test folder.
 *
 * Rules: doPost only. The access token and Drive data are never returned. Fail closed.
 * Script Properties: FORM_TOKEN (you set it), FOLDER_ID (setup() sets it).
 *
 * appsscript.json (Project Settings > "Show appsscript.json manifest file"):
 * {
 *   "timeZone": "Asia/Colombo",
 *   "exceptionLogging": "STACKDRIVER",
 *   "runtimeVersion": "V8",
 *   "oauthScopes": [
 *     "https://www.googleapis.com/auth/drive",
 *     "https://www.googleapis.com/auth/script.external_request"
 *   ],
 *   "webapp": { "executeAs": "USER_DEPLOYING", "access": "ANYONE_ANONYMOUS" }
 * }
 */

var FOLDER_NAME = 'LeadSpring 2.0 - Upload Test';
var MAX_BYTES = 104857600; // 100 MB
var NAME_RE = /^[A-Za-z0-9._-]{1,80}\.zip$/;
var ORIGIN_RE = /^https?:\/\/[A-Za-z0-9.-]{1,200}(:[0-9]{1,5})?$/;
var TYPES = ['application/zip', 'application/x-zip-compressed'];
var SESSION_ENDPOINT = 'https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id,name,size';
var SESSION_PREFIX = 'https://www.googleapis.com/upload/drive/v3/files?';

// ---------------------------------------------------------------- setup

/** Run once from the editor. Safe to run twice. Approve the Drive permission when asked. */
function setup() {
  var it = DriveApp.getFoldersByName(FOLDER_NAME);
  var folder = it.hasNext() ? it.next() : DriveApp.createFolder(FOLDER_NAME);
  var props = PropertiesService.getScriptProperties();
  props.setProperty('FOLDER_ID', folder.getId());
  console.log('Folder "' + FOLDER_NAME + '" is ready and its ID is stored in Script Properties.');
  if (!props.getProperty('FORM_TOKEN')) {
    console.warn('FORM_TOKEN is not set yet. Add it in Project Settings > Script properties.');
  }
}

/**
 * Optional check from the editor: does Google accept a session request that carries an Origin header?
 * Logs only a status number. Creates no file (a session without an upload leaves nothing behind).
 */
function selfTest() {
  var r = createSession_('selftest.zip', 1000, 'application/zip', 'http://localhost:3000');
  console.log(r.ok ? 'OK: Google accepted the Origin header and returned a session URL.' : 'FAILED: ' + JSON.stringify(r));
}

// ---------------------------------------------------------------- web app

function doPost(e) {
  try {
    var body = JSON.parse(e.postData.contents);
    var expected = PropertiesService.getScriptProperties().getProperty('FORM_TOKEN');
    if (!expected || !safeEqual_(String(body.token || ''), expected)) return reply_({ ok: false, code: 'forbidden' });
    if (body.action === 'start') return reply_(start_(body));
    if (body.action === 'check') return reply_(check_(body));
    return reply_({ ok: false, code: 'invalid' });
  } catch (err) {
    return reply_({ ok: false, code: 'error' }); // fail closed, no details
  }
}

function start_(b) {
  var name = String(b.name || '');
  var size = Number(b.size);
  var origin = String(b.origin || '');
  var type = String(b.contentType || '');
  if (!NAME_RE.test(name) || !ORIGIN_RE.test(origin) || TYPES.indexOf(type) < 0) return { ok: false, code: 'invalid' };
  if (!isFinite(size) || Math.floor(size) !== size || size < 1 || size > MAX_BYTES) return { ok: false, code: 'invalid' };
  return createSession_(name, size, type, origin);
}

/** Creates the resumable session and returns { ok, url } only. The access token stays in here. */
function createSession_(name, size, type, origin) {
  var folderId = PropertiesService.getScriptProperties().getProperty('FOLDER_ID');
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
  if (status !== 200) return { ok: false, code: 'drive_error', status: status }; // number only, never Google's text
  var headers = res.getAllHeaders();
  var url = '';
  for (var k in headers) {
    if (String(k).toLowerCase() === 'location') url = String([].concat(headers[k])[0]);
  }
  if (url.indexOf(SESSION_PREFIX) !== 0) return { ok: false, code: 'error' };
  return { ok: true, url: url };
}

function check_(b) {
  var name = String(b.name || '');
  if (!NAME_RE.test(name)) return { ok: false, code: 'invalid' };
  var folderId = PropertiesService.getScriptProperties().getProperty('FOLDER_ID');
  if (!folderId) return { ok: false, code: 'error' };
  var files = DriveApp.getFolderById(folderId).getFilesByName(name);
  if (!files.hasNext()) return { ok: true, found: false };
  var f = files.next();
  return { ok: true, found: true, name: f.getName(), size: f.getSize() };
}

// ---------------------------------------------------------------- helpers

function reply_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function safeEqual_(a, b) {
  if (a.length !== b.length) return false;
  var diff = 0;
  for (var i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
