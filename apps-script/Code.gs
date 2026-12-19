/**
 * Backend: Google Sheet database + JSON API + Drive image storage for notes.
 * Setup: Extensions > Apps Script in a Sheet, paste this file.
 * Project Settings > Script Properties: add API_KEY (spam guard, public in the web app)
 * and ADMIN_KEY (a DIFFERENT secret, never put it in the web app; use it only in Colab to read private notes).
 * Deploy > New deployment > Web app > Execute as: Me, Access: Anyone.
 * After changing code: Deploy > Manage deployments > Edit > New version. Approve the Drive permission once.
 */
const SHEET = 'records';
const COLS = ['timestamp','type','name','level','evidence_url','role','organization','years','impact',
  'title','date','students_reached','proof_url','from_name','quote','rating',
  'note_id','kind','body','tags','link','image_url'];
const TYPES = ['skill','experience','achievement','testimonial','note'];

function getSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(SHEET);
  if (!sh) { sh = ss.insertSheet(SHEET); sh.appendRow(COLS); sh.setFrozenRows(1); return sh; }
  const head = sh.getRange(1, 1, 1, Math.max(1, sh.getLastColumn())).getValues()[0];
  const miss = COLS.filter(c => head.indexOf(c) < 0);
  if (miss.length) sh.getRange(1, head.length + 1, 1, miss.length).setValues([miss]);
  return sh;
}

function imageToDrive_(dataUrl, name) {
  const m = /^data:(image\/\w+);base64,(.+)$/.exec(dataUrl || '');
  if (!m) return '';
  const blob = Utilities.newBlob(Utilities.base64Decode(m[2]), m[1], name + '.jpg');
  const it = DriveApp.getFoldersByName('FounderOS_Notes');
  const folder = it.hasNext() ? it.next() : DriveApp.createFolder('FounderOS_Notes');
  return folder.createFile(blob).getUrl();   // stays private to you
}

function doPost(e) {
  try {
    const b = JSON.parse(e.postData.contents);
    const key = PropertiesService.getScriptProperties().getProperty('API_KEY');
    if (!key || b.key !== key) return json_({ ok: false, error: 'unauthorized' });
    if (TYPES.indexOf(b.type) < 0) return json_({ ok: false, error: 'bad type' });
    const sh = getSheet_();
    const head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
    let imageUrl = b.image_url || '';
    if (b.type === 'note' && b.image_base64) imageUrl = imageToDrive_(b.image_base64, b.note_id || 'note');
    const data = Object.assign({}, b, { timestamp: new Date().toISOString(), image_url: imageUrl });
    const row = head.map(c => String(data[c] === undefined ? '' : data[c]).slice(0, 40000));
    let target = 0;
    if (b.type === 'note' && b.note_id) {   // update an existing note instead of duplicating it
      const col = head.indexOf('note_id') + 1;
      const hit = sh.getRange(1, col, sh.getLastRow(), 1).createTextFinder(String(b.note_id)).matchEntireCell(true).findNext();
      if (hit) target = hit.getRow();
    }
    if (target) sh.getRange(target, 1, 1, row.length).setValues([row]); else sh.appendRow(row);
    return json_({ ok: true, image_url: imageUrl });
  } catch (err) { return json_({ ok: false, error: String(err) }); }
}

function doGet(e) {
  // Public read: portfolio data only. Private notes are returned only with the secret ADMIN_KEY.
  const admin = PropertiesService.getScriptProperties().getProperty('ADMIN_KEY');
  const isAdmin = !!admin && e && e.parameter && e.parameter.key === admin;
  const v = getSheet_().getDataRange().getValues();
  const head = v.shift(), ti = head.indexOf('type');
  const rows = v.filter(r => isAdmin || r[ti] !== 'note');
  return json_({ ok: true, data: rows.map(r => Object.fromEntries(head.map((h, i) => [h, r[i]]))) });
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
