const KEY = 'غيّر-كلمة-السر';
function sheet_() { const s = SpreadsheetApp.getActive(); return s.getSheetByName('المرور') || s.insertSheet('المرور'); }
function doPost(e) {
  const b = JSON.parse(e.postData.contents);
  if (b.key !== KEY) return out_({error: 'كلمة السر غلط'});
  if (b.master) {
    const book = SpreadsheetApp.getActive(), tz = book.getSpreadsheetTimeZone();
    return out_({sheets: book.getSheets().filter(s => s.getName() !== 'المرور').map(s => ({
      name: s.getName(),
      rows: s.getDataRange().getValues().map(r => r.map(v => v instanceof Date ? Utilities.formatDate(v, tz, 'yyyy-MM-dd') : v))
    }))});
  }
  const lock = LockService.getScriptLock(); lock.waitLock(30000);
  try {
    const sh = sheet_(), data = sh.getDataRange().getValues();
    if (b.pull) {
      const h = data[0];
      return out_({rows: data.slice(1).map(r => Object.fromEntries(h.map((k, i) => [k, r[i]])))});
    }
    let url = '';
    if (b.photo) {
      const it = DriveApp.getFoldersByName('صور المرور');
      const dir = it.hasNext() ? it.next() : DriveApp.createFolder('صور المرور');
      url = dir.createFile(Utilities.newBlob(Utilities.base64Decode(b.photo.split(',')[1]), 'image/jpeg', b.rows[0]['رقم العداد المسجل'] + '_' + Date.now() + '.jpg')).getUrl();
      b.rows[0]['رابط الصورة'] = url;
    }
    const H = data[0][0] ? data[0].slice() : [];
    Object.keys(b.rows[0]).concat('t').forEach(k => { if (H.indexOf(k) < 0) H.push(k); });
    sh.getRange(1, 1, 1, H.length).setValues([H]); sh.setRightToLeft(true); sh.setFrozenRows(1);
    const ids = data.map(r => r[0]);
    b.rows.forEach((row, n) => {
      row.t = b.times[n];
      let i = ids.indexOf(row['المعرف']);
      if (i < 0) { i = ids.length; ids.push(row['المعرف']); }
      const old = data[i] || [];
      sh.getRange(i + 1, 1, 1, H.length).setValues([H.map((k, c) => !(k in row) ? (old[c] ?? '') : /^[=+\-@]/.test(String(row[k])) && typeof row[k] === 'string' ? "'" + row[k] : row[k])]);
    });
    return out_({url: url});
  } finally { lock.releaseLock(); }
}
// أي تعديل يدوي في الشيت ياخد توقيت جديد عشان ينزل للتطبيق
function onEdit(e) {
  const sh = e.range.getSheet();
  if (sh.getName() !== 'المرور' || e.range.getRow() < 2) return;
  const col = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].indexOf('t') + 1;
  sh.getRange(e.range.getRow(), col, e.range.getNumRows(), 1).setValue(Date.now());
}
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
