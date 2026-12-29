/**
 * ClassNest on Google Apps Script.
 * Serves the app to signed-in school Google accounts and keeps each teacher's data
 * in their own folder inside the "ClassNest data" folder of the account that deploys the script.
 * Teachers can only ever reach their own folder: the folder is chosen from the signed-in email, never from the page.
 */
const ROOT_NAME = 'ClassNest data';
const EXPORTS_NAME = 'Backups and exports';

function doGet() {
  const out = HtmlService.createHtmlOutputFromFile('index')
    .setTitle('ClassNest')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, viewport-fit=cover');
  try { out.setFaviconUrl('https://raw.githubusercontent.com/redswastikaschool/ClassNest/main/icons/favicon-32.png'); } catch (e) {}
  return out;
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
