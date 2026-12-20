// An in-memory stand-in for Google Sheets, Drive and the other Apps Script services, so the REAL apps-script/Code.gs
// can be run and tested without touching Google. Used by scripts/test-pp.mjs. Test code only.
import vm from 'node:vm'
import crypto from 'node:crypto'
import { readFileSync } from 'node:fs'

export function createFakeApps({ formToken, signingSecret }) {
  const RealDate = Date
  let offsetMs = 0
  class FakeDate extends RealDate {
    constructor(...a) { if (a.length) super(...a); else super(RealDate.now() + offsetMs) }
    static now() { return RealDate.now() + offsetMs }
  }

  // ---- Sheets
  const makeSheet = (name) => {
    const data = []
    const sheet = {
      name, data,
      getLastRow: () => data.length,
      getLastColumn: () => data.reduce((m, r) => Math.max(m, r.length), 0),
      getMaxColumns: () => Math.max(sheet.getLastColumn(), 40),
      getMaxRows: () => 1000,
      insertColumnsAfter: () => {},
      setFrozenRows: () => {},
      appendRow: (row) => { data.push([...row]) },
      deleteRow: (n) => { data.splice(n - 1, 1) },
      getRange(r, c, nr = 1, nc = 1) {
        const range = {
          getValues: () => Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => { const v = (data[r - 1 + i] || [])[c - 1 + j]; return v === undefined ? '' : v })),
          setValues: (vals) => { vals.forEach((row, i) => row.forEach((v, j) => { while (data.length < r + i) data.push([]); data[r - 1 + i][c - 1 + j] = v })); return range },
          setValue: (v) => { while (data.length < r) data.push([]); data[r - 1][c - 1] = v; return range },
          setNumberFormat: () => range, setFontWeight: () => range,
        }
        return range
      },
    }
    return sheet
  }
  const sheets = new Map()
  const spreadsheet = { getSheetByName: (n) => sheets.get(n) || null, insertSheet: (n) => { const s = makeSheet(n); sheets.set(n, s); return s } }

  // ---- Drive
  let idSeq = 0
  const folders = []
  const files = []
  const iter = (arr) => { let i = 0; return { hasNext: () => i < arr.length, next: () => arr[i++] } }
  const makeFolder = (name) => {
    const f = { _id: 'F' + ++idSeq, _name: name, _trashed: false,
      getId: () => f._id, getUrl: () => 'https://drive.example/' + f._id, getName: () => f._name, setName: (n) => { f._name = n }, isTrashed: () => f._trashed,
      createFolder: (n) => makeFolder(n),
      getFiles: () => iter(files.filter((x) => x._folder === f._id && !x._trashed)),
      getFilesByName: (n) => iter(files.filter((x) => x._folder === f._id && !x._trashed && x._name === n)) }
    folders.push(f)
    return f
  }
  const addFile = (folderId, name, size) => {
    const f = { _id: 'D' + ++idSeq, _folder: folderId, _name: name, _size: size, _trashed: false,
      getId: () => f._id, getName: () => f._name, setName: (n) => { f._name = n }, getSize: () => f._size, setTrashed: (v) => { f._trashed = v }, isTrashed: () => f._trashed }
    files.push(f)
    return f
  }
  const sessions = new Map()
  let rootFolder = null

  const props = { FORM_TOKEN: formToken, SIGNING_SECRET: signingSecret }
  const cache = new Map()
  const logs = []
  const sandbox = {
    Date: FakeDate, JSON, Math, Number, String, parseInt, isFinite, isNaN, RegExp, Array, Object, Error,
    console: { log: (...a) => logs.push(a.join(' ')), warn: () => {}, error: () => {} },
    SpreadsheetApp: { getActiveSpreadsheet: () => spreadsheet },
    DriveApp: {
      getFoldersByName: (n) => iter(folders.filter((f) => f._name === n && !f._trashed)),
      createFolder: (n) => makeFolder(n),
      getFolderById: (id) => { const f = folders.find((x) => x._id === id); if (!f) throw new Error('not found'); return f },
    },
    PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v) } }) },
    LockService: { getScriptLock: () => ({ waitLock: () => {}, releaseLock: () => {} }) },
    CacheService: { getScriptCache: () => ({ get: (k) => (cache.has(k) ? cache.get(k) : null), put: (k, v) => { cache.set(k, v) } }) },
    ScriptApp: { getOAuthToken: () => 'fake-token' },
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: (s) => ({ content: s, setMimeType() { return this } }) },
    UrlFetchApp: {
      fetch: (url, opts) => {
        const body = JSON.parse(opts.payload)
        const id = 'S' + ++idSeq
        sessions.set(id, { folder: body.parents[0], name: body.name, size: Number(opts.headers['X-Upload-Content-Length']) })
        return { getResponseCode: () => 200, getAllHeaders: () => ({ Location: 'https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&upload_id=' + id }) }
      },
    },
    Utilities: {
      getUuid: () => crypto.randomUUID(),
      formatDate: (d, tz, fmt) => {
        const local = new RealDate(d.getTime() + 5.5 * 3600000).toISOString() // Asia/Colombo is UTC+05:30
        const base = local.slice(0, 19)
        return fmt.includes('XXX') ? base + '+05:30' : base
      },
      computeHmacSha256Signature: (msg, key) => [...crypto.createHmac('sha256', key).update(msg).digest()].map((b) => (b > 127 ? b - 256 : b)),
    },
  }
  vm.createContext(sandbox)
  vm.runInContext(readFileSync(new URL('../../apps-script/Code.gs', import.meta.url), 'utf8'), sandbox)

  return {
    sandbox, logs, sheets, files, folders,
    setup: () => sandbox.setup(),
    // What the Vercel functions call (a JSON POST); returns the parsed JSON reply.
    post: (text) => JSON.parse(sandbox.doPost({ postData: { contents: text } }).content),
    // The browser's PUT to a Drive session link: creates the file with `size` bytes (a short upload creates nothing).
    upload: (url, size, { complete = true } = {}) => {
      const s = sessions.get(new URL(url).searchParams.get('upload_id'))
      if (!s || !complete) return 400
      addFile(s.folder, s.name, size)
      return 200
    },
    advance: (ms) => { offsetMs += ms },
    teamRows: () => { const s = sheets.get('PP_Teams'); return s ? s.data : [] },
    filesInFolderOf: (teamId) => {
      const row = sheets.get('PP_Teams').data.find((r) => r[0] === teamId)
      const folderId = row[sheets.get('PP_Teams').data[0].indexOf('Folder ID')]
      return files.filter((f) => f._folder === folderId)
    },
    allCellText: () => JSON.stringify([...sheets.values()].map((s) => s.data)),
  }
}
