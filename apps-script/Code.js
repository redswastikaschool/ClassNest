/**
 * ClassNest on Google Apps Script. Paste this whole file into Code.gs (see README.md).
 * Serves the app to signed-in school Google accounts and keeps each teacher's data
 * in their own folder inside the "ClassNest data" folder of the account that deploys the script.
 * Teachers can only ever reach their own folder: the folder is chosen from the signed-in email, never from the page.
 */
const ROOT_NAME = 'ClassNest data';
const EXPORTS_NAME = 'Backups and exports';

/* Where the app comes from:
   1. If this project has an HTML file named "index", ClassNest is served from it. Updates then mean pasting
      a new index.html into that file and deploying a new version.
   2. Otherwise it's loaded from GitHub, so every push to the repository goes live by itself. That copy is
      cached for 10 minutes, and the last good copy is kept in Drive in case GitHub can't be reached.
      Open the web app address with ?refresh=1 at the end to load a new version straight away. */
const APP_URL = 'https://raw.githubusercontent.com/redswastikaschool/ClassNest/main/app.html';
const CACHE_SECONDS = 600, PART = 80000;

function doGet(e) {
  const force = !!(e && e.parameter && e.parameter.refresh);
  const out = HtmlService.createHtmlOutput(appHtml_(force))
    .setTitle('ClassNest')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, viewport-fit=cover');
  try { out.setFaviconUrl('https://raw.githubusercontent.com/redswastikaschool/ClassNest/main/icons/favicon-32.png'); } catch (err) {}
  return out;
}

function strip_(html) {
  // Apps Script can't serve the icon, thumbnail or install files by relative path
  return html.replace(/<link[^>]+href="(?:icons\/[^"]*|manifest\.webmanifest|thumb\.png)"[^>]*>\s*/g, '');
}

function appHtml_(force) {
  let own = null;
  try { own = HtmlService.createHtmlOutputFromFile('index').getContent(); } catch (err) {}
  if (own && own.indexOf('<html') >= 0) return strip_(own);
  const c = CacheService.getScriptCache();
  if (!force) {
    const n = Number(c.get('APP_N')) || 0;
    if (n) {
      const keys = []; for (let i = 0; i < n; i++) keys.push('APP_' + i);
      const got = c.getAll(keys); let html = '';
      for (let i = 0; i < n; i++) { const part = got['APP_' + i]; if (part == null) { html = null; break; } html += part; }
      if (html) return html;
    }
  }
  let html = null;
  try {
    const r = UrlFetchApp.fetch(APP_URL, { muteHttpExceptions: true, followRedirects: true });
    if (r.getResponseCode() === 200) html = r.getContentText('UTF-8');
  } catch (err) {}
  if (html && html.indexOf('<html') >= 0) {
    html = strip_(html);
    saveCopy_(html);
  } else {
    html = loadCopy_();
  }
  if (!html) return '<!DOCTYPE html><html><body style="font-family:sans-serif;padding:24px"><p>ClassNest couldn\'t load. Please reload the page in a minute.</p></body></html>';
  const parts = {}, n = Math.ceil(html.length / PART);
  for (let i = 0; i < n; i++) parts['APP_' + i] = html.slice(i * PART, (i + 1) * PART);
  parts.APP_N = String(n);
  try { c.putAll(parts, CACHE_SECONDS); } catch (err) {}
  return html;
}

function saveCopy_(html) {
  const p = PropertiesService.getScriptProperties();
  const hash = Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, html));
  if (p.getProperty('APP_HASH') === hash) return;
  let f = null; const id = p.getProperty('APP_COPY_ID');
  if (id) { try { f = DriveApp.getFileById(id); if (f.isTrashed()) f = null; } catch (err) { f = null; } }
  if (f) f.setContent(html); else { f = root_().createFile('ClassNest app (last good copy).html', html, MimeType.PLAIN_TEXT); p.setProperty('APP_COPY_ID', f.getId()); }
  p.setProperty('APP_HASH', hash);
}

function loadCopy_() {
  const id = PropertiesService.getScriptProperties().getProperty('APP_COPY_ID');
  if (!id) return null;
  try { return DriveApp.getFileById(id).getBlob().getDataAsString(); } catch (err) { return null; }
}

/* ---------- who is signed in ---------- */
function me_() {
  const email = String(Session.getActiveUser().getEmail() || '').toLowerCase();
  if (!email) throw new Error('NO_USER');
  return email;
}

/* ---------- folders ---------- */
function root_() {
  const p = PropertiesService.getScriptProperties();
  const id = p.getProperty('ROOT_ID');
  if (id) { try { const f = DriveApp.getFolderById(id); if (!f.isTrashed()) return f; } catch (e) {} }
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const again = p.getProperty('ROOT_ID');
    if (again && again !== id) return DriveApp.getFolderById(again);
    const f = DriveApp.createFolder(ROOT_NAME);
    p.setProperty('ROOT_ID', f.getId());
    return f;
  } finally { lock.releaseLock(); }
}

function userFolder_(email) {
  const p = PropertiesService.getScriptProperties(), k = 'U_' + email;
  const id = p.getProperty(k);
  if (id) { try { const f = DriveApp.getFolderById(id); if (!f.isTrashed()) return f; } catch (e) {} }
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const again = p.getProperty(k);
    if (again && again !== id) return DriveApp.getFolderById(again);
    const r = root_(), it = r.getFoldersByName(email);
    const f = it.hasNext() ? it.next() : r.createFolder(email);
    p.setProperty(k, f.getId());
    return f;
  } finally { lock.releaseLock(); }
}

function exportsFolder_(email) {
  const p = PropertiesService.getScriptProperties(), k = 'X_' + email;
  const id = p.getProperty(k);
  if (id) { try { const f = DriveApp.getFolderById(id); if (!f.isTrashed()) return f; } catch (e) {} }
  const u = userFolder_(email), it = u.getFoldersByName(EXPORTS_NAME);
  const f = it.hasNext() ? it.next() : u.createFolder(EXPORTS_NAME);
  try { f.addViewer(email); } catch (e) {}   // the teacher can open their own backups in Drive (Shared with me)
  p.setProperty(k, f.getId());
  return f;
}

/* ---------- records: one Drive file per key ---------- */
function key_(k) {
  k = String(k || '');
  if (!/^[A-Za-z0-9_.-]{1,180}$/.test(k)) throw new Error('BAD_KEY');
  return k + '.json';
}
function cacheKey_(email, name) {
  return 'F_' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, email + '/' + name));
}
function file_(email, name, create) {
  const c = CacheService.getScriptCache(), ck = cacheKey_(email, name);
  const id = c.get(ck);
  if (id) { try { const f = DriveApp.getFileById(id); if (!f.isTrashed()) return f; } catch (e) {} }
  const folder = userFolder_(email), it = folder.getFilesByName(name);
  if (it.hasNext()) { const f = it.next(); c.put(ck, f.getId(), 21600); return f; }
  if (!create) return null;
  const f = folder.createFile(name, '', MimeType.PLAIN_TEXT);
  c.put(ck, f.getId(), 21600);
  return f;
}

/* ---------- functions the page calls (google.script.run) ---------- */
function apiWho() {
  const email = me_();
  userFolder_(email);
  var url = '';
  try { url = ScriptApp.getService().getUrl() || ''; } catch (e) {}
  var name = email.split('@')[0].split(/[_.]/).filter(String).map(function (w) { return w.charAt(0).toUpperCase() + w.slice(1); }).join(' ');
  return { email: email, name: name, url: url };
}
function apiGet(k) {
  const email = me_(), f = file_(email, key_(k), false);
  if (!f) return null;
  const t = f.getBlob().getDataAsString();
  return t ? t : null;
}
function apiGetMany(keys) {
  return (keys || []).slice(0, 50).map(function (k) { try { return apiGet(k); } catch (e) { return null; } });
}
function apiSet(k, text) {
  const email = me_(), name = key_(k);
  if (typeof text !== 'string') throw new Error('BAD_VALUE');
  if (text.length > 8 * 1024 * 1024) throw new Error('TOO_BIG');
  file_(email, name, true).setContent(text);
  return true;
}
function apiDel(k) {
  const email = me_(), f = file_(email, key_(k), false);
  if (f) f.setTrashed(true);
  CacheService.getScriptCache().remove(cacheKey_(email, key_(k)));
  return true;
}
function apiSaveFile(name, b64, mime) {
  const email = me_();
  name = String(name || 'ClassNest file').replace(/[\\/:*?"<>|]+/g, '_').slice(0, 120);
  const blob = Utilities.newBlob(Utilities.base64Decode(String(b64 || '')), String(mime || 'application/octet-stream'), name);
  const folder = exportsFolder_(email), old = folder.getFilesByName(name);
  while (old.hasNext()) old.next().setTrashed(true);
  const f = folder.createFile(blob);
  return { url: f.getUrl(), folderUrl: folder.getUrl(), name: name };
}
/* ---------- shared-class merge rules (identical in Code.js and the app) ---------- */
var SH_SKIP = { id: 1, shared: 1, log: 1, clog: 1, att: 1, ckSel: 1, classView: 1, panel: 1, draw: 1, wPicked: 1, sample: 1 };
var SH_LOGMAX = 50000;
function shKey(e) { return [e.t, e.sid || '', e.cid || '', e.pts, e.memo || ''].join('|'); }
function shSame(a, b) { return JSON.stringify(a === undefined ? null : a) === JSON.stringify(b === undefined ? null : b); }
/* what changed in `cur` since `base` */
function shOps(cur, base) {
  var ops = { fields: {}, att: {} }, n = 0;
  ['log', 'clog'].forEach(function (f) {
    var A = {}, B = {}; (cur[f] || []).forEach(function (e) { A[shKey(e)] = e; }); (base[f] || []).forEach(function (e) { B[shKey(e)] = e; });
    ops[f + 'Add'] = Object.keys(A).filter(function (k) { return !B[k]; }).map(function (k) { return A[k]; });
    ops[f + 'Del'] = Object.keys(B).filter(function (k) { return !A[k]; });
    n += ops[f + 'Add'].length + ops[f + 'Del'].length;
  });
  var ca = cur.att || {}, ba = base.att || {}, days = {};
  Object.keys(ca).concat(Object.keys(ba)).forEach(function (d) { days[d] = 1; });
  Object.keys(days).forEach(function (d) { if (!shSame(ca[d], ba[d])) { ops.att[d] = ca[d] === undefined ? null : ca[d]; n++; } });
  /* students merge one by one, so two teachers editing different students both keep their changes */
  var cm = {}, bm = {}; (cur.students || []).forEach(function (s) { cm[s.id] = s; }); (base.students || []).forEach(function (s) { bm[s.id] = s; });
  ops.stuUp = (cur.students || []).filter(function (s) { return !shSame(s, bm[s.id]); });
  ops.stuDel = (base.students || []).filter(function (s) { return !cm[s.id]; }).map(function (s) { return s.id; });
  ops.stuOrder = (cur.students || []).map(function (s) { return s.id; });
  n += ops.stuUp.length + ops.stuDel.length;
  var keys = {}; Object.keys(cur).concat(Object.keys(base)).forEach(function (k) { if (!SH_SKIP[k] && k != 'students') keys[k] = 1; });
  Object.keys(keys).forEach(function (k) { if (!shSame(cur[k], base[k])) { ops.fields[k] = cur[k] === undefined ? null : cur[k]; n++; } });
  return n ? ops : null;
}
/* apply changes to `data`; `by` stamps who added each new award */
function shApply(data, ops, by) {
  if (!ops) return data;
  ['log', 'clog'].forEach(function (f) {
    var del = {}; (ops[f + 'Del'] || []).forEach(function (k) { del[k] = 1; });
    var list = (data[f] || []).filter(function (e) { return !del[shKey(e)]; }), have = {};
    list.forEach(function (e) { have[shKey(e)] = 1; });
    (ops[f + 'Add'] || []).forEach(function (e) { var k = shKey(e); if (!have[k]) { if (by && !e.by) e.by = by; list.push(e); have[k] = 1; } });
    list.sort(function (a, b) { return a.t - b.t; });
    if (list.length > SH_LOGMAX) list = list.slice(-SH_LOGMAX);
    data[f] = list;
  });
  if ((ops.stuUp && ops.stuUp.length) || (ops.stuDel && ops.stuDel.length)) {
    var sdel = {}; (ops.stuDel || []).forEach(function (id) { sdel[id] = 1; });
    var sl = (data.students || []).filter(function (s) { return !sdel[s.id]; }), at = {};
    sl.forEach(function (s, i) { at[s.id] = i; });
    (ops.stuUp || []).forEach(function (s) { if (at[s.id] !== undefined) sl[at[s.id]] = s; else { at[s.id] = sl.length; sl.push(s); } });
    var pos = {}; (ops.stuOrder || []).forEach(function (id, i) { pos[id] = i; });
    if (ops.stuOrder) sl.sort(function (a, b) { var x = pos[a.id], y = pos[b.id]; return (x === undefined ? 1e9 : x) - (y === undefined ? 1e9 : y); });
    data.students = sl;
  }
  data.att = data.att || {};
  Object.keys(ops.att || {}).forEach(function (d) { if (ops.att[d] === null) delete data.att[d]; else data.att[d] = ops.att[d]; });
  Object.keys(ops.fields || {}).forEach(function (k) { if (SH_SKIP[k]) return; if (ops.fields[k] === null) delete data[k]; else data[k] = ops.fields[k]; });
  return data;
}

/* ---------- shared classes ----------
   A shared class is one record in "ClassNest data/Shared classes". Every member reads and writes it;
   awards from different teachers are merged entry by entry, so points always add up. */
const SHARED_NAME = 'Shared classes';
function sharedFolder_() {
  const p = PropertiesService.getScriptProperties(), id = p.getProperty('SHARED_ID');
  if (id) { try { const f = DriveApp.getFolderById(id); if (!f.isTrashed()) return f; } catch (e) {} }
  const r = root_(), it = r.getFoldersByName(SHARED_NAME), f = it.hasNext() ? it.next() : r.createFolder(SHARED_NAME);
  p.setProperty('SHARED_ID', f.getId());
  return f;
}
function sid_(id) { id = String(id || ''); if (!/^S[a-f0-9]{32}$/.test(id)) throw new Error('BAD_ID'); return id; }
function sfile_(id, create) {
  const c = CacheService.getScriptCache(), ck = 'SF_' + id, cached = c.get(ck);
  if (cached) { try { const f = DriveApp.getFileById(cached); if (!f.isTrashed()) return f; } catch (e) {} }
  const folder = sharedFolder_(), it = folder.getFilesByName(id + '.json');
  if (it.hasNext()) { const f = it.next(); c.put(ck, f.getId(), 21600); return f; }
  if (!create) return null;
  const f = folder.createFile(id + '.json', '', MimeType.PLAIN_TEXT); c.put(ck, f.getId(), 21600); return f;
}
function sread_(id) { const f = sfile_(id, false); if (!f) return null; const t = f.getBlob().getDataAsString(); return t ? JSON.parse(t) : null; }
function swrite_(rec) { sfile_(rec.id, true).setContent(JSON.stringify(rec)); }
function idx_(email) { try { return JSON.parse(PropertiesService.getScriptProperties().getProperty('M_' + email) || '[]'); } catch (e) { return []; } }
function idxPut_(email, id, on) {
  const ids = idx_(email).filter(function (x) { return x !== id; }); if (on) ids.push(id);
  PropertiesService.getScriptProperties().setProperty('M_' + email, JSON.stringify(ids));
}
function email_(e) { e = String(e || '').trim().toLowerCase(); if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)) throw new Error('BAD_EMAIL'); return e; }
function sameDomain_(a, b) { return a.split('@')[1] === b.split('@')[1]; }
function withLock_(fn) { const l = LockService.getScriptLock(); l.waitLock(30000); try { return fn(); } finally { l.releaseLock(); } }
function member_(rec, me) { return !!rec && rec.members.indexOf(me) >= 0; }
function out_(rec, withData) { const o = { id: rec.id, owner: rec.owner, members: rec.members, rev: rec.rev }; if (withData) o.data = rec.data; return o; }

function apiShareCreate(data, emails) {
  const me = me_();
  if (!data || typeof data !== 'object') throw new Error('BAD_VALUE');
  const add = (emails || []).map(email_).filter(function (e, i, a) { return e !== me && a.indexOf(e) === i; });
  if (!add.length) throw new Error('BAD_EMAIL');
  add.forEach(function (e) { if (!sameDomain_(e, me)) throw new Error('OTHER_DOMAIN'); });
  const d = JSON.parse(JSON.stringify(data)); delete d.id; delete d.shared;
  ['log', 'clog'].forEach(function (f) { (d[f] || []).forEach(function (e) { if (!e.by) e.by = me; }); });
  const rec = { id: 'S' + Utilities.getUuid().replace(/-/g, ''), owner: me, members: [me].concat(add), rev: 1, at: Date.now(), data: d };
  return withLock_(function () { swrite_(rec); rec.members.forEach(function (e) { idxPut_(e, rec.id, true); }); return out_(rec, true); });
}
function apiShareAdd(id, email) {
  const me = me_(); id = sid_(id); email = email_(email);
  if (!sameDomain_(email, me)) throw new Error('OTHER_DOMAIN');
  return withLock_(function () {
    const rec = sread_(id); if (!member_(rec, me)) throw new Error('NOT_MEMBER');
    if (rec.members.indexOf(email) < 0) { rec.members.push(email); rec.rev++; swrite_(rec); idxPut_(email, id, true); }
    return out_(rec, false);
  });
}
function apiShareRemove(id, email) {
  const me = me_(); id = sid_(id); email = email_(email);
  return withLock_(function () {
    const rec = sread_(id); if (!member_(rec, me)) throw new Error('NOT_MEMBER');
    if (email === rec.owner) throw new Error('OWNER');
    if (email !== me && me !== rec.owner) throw new Error('NOT_OWNER');
    rec.members = rec.members.filter(function (e) { return e !== email; }); rec.rev++; swrite_(rec); idxPut_(email, id, false);
    return out_(rec, false);
  });
}
function apiShareStop(id) {
  const me = me_(); id = sid_(id);
  return withLock_(function () {
    const rec = sread_(id); if (!rec) return true; if (rec.owner !== me) throw new Error('NOT_OWNER');
    rec.members.forEach(function (e) { idxPut_(e, id, false); });
    const f = sfile_(id, false); if (f) f.setTrashed(true);
    CacheService.getScriptCache().remove('SF_' + id);
    return true;
  });
}
function apiShareList() {
  const me = me_(), out = [];
  idx_(me).forEach(function (id) { try { const rec = sread_(id); if (member_(rec, me)) out.push({ id: rec.id, owner: rec.owner, members: rec.members, rev: rec.rev, name: (rec.data || {}).name || 'Class' }); } catch (e) {} });
  return out;
}
function apiShareSync(id, baseRev, ops) {
  const me = me_(); id = sid_(id);
  if (!ops) {
    const rec = sread_(id); if (!member_(rec, me)) return { gone: true };
    return rec.rev === baseRev ? out_(rec, false) : out_(rec, true);
  }
  return withLock_(function () {
    const rec = sread_(id); if (!member_(rec, me)) return { gone: true };
    shApply(rec.data, ops, me); rec.rev++; rec.at = Date.now(); swrite_(rec);
    return out_(rec, true);
  });
}
