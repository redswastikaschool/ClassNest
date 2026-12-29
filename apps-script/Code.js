/**
 * ClassNest on Google Apps Script. Paste this whole file into Code.gs (see README.md).
 * Serves the app to signed-in school Google accounts and keeps each teacher's data
 * in their own folder inside the "ClassNest data" folder of the account that deploys the script.
 * Teachers can only ever reach their own folder: the folder is chosen from the signed-in email, never from the page.
 */
const ROOT_NAME = 'ClassNest data';
const EXPORTS_NAME = 'Backups and exports';

/* ClassNest itself is loaded from GitHub, so every push to the repository goes live by itself.
   It's cached for 10 minutes, and the last good copy is kept in Drive in case GitHub can't be reached.
   Open the web app address with ?refresh=1 at the end to load a new version straight away. */
const APP_URL = 'https://raw.githubusercontent.com/redswastikaschool/ClassNest/main/index.html';
const CACHE_SECONDS = 600, PART = 80000;

function doGet(e) {
  const force = !!(e && e.parameter && e.parameter.refresh);
  const out = HtmlService.createHtmlOutput(appHtml_(force))
    .setTitle('ClassNest')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, viewport-fit=cover');
  try { out.setFaviconUrl('https://raw.githubusercontent.com/redswastikaschool/ClassNest/main/icons/favicon-32.png'); } catch (err) {}
  return out;
}

function appHtml_(force) {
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
    // Apps Script can't serve the icon, thumbnail or install files by relative path
    html = html.replace(/<link[^>]+href="(?:icons\/[^"]*|manifest\.webmanifest|thumb\.png)"[^>]*>\s*/g, '');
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
  return { email: email, name: email.split('@')[0] };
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
