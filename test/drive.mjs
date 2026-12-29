// The claude.ai-only Drive button searches by name, and Drive's search is loose,
// so the page decides which results are really backups and which belong together.
import fs from 'node:fs'; import vm from 'node:vm'; import assert from 'node:assert/strict';
const html = fs.readFileSync(process.argv[2], 'utf8');
vm.runInThisContext(html.match(/<script id="core">([\s\S]*?)<\/script>/)[1] + '\nglobalThis.Core = Core;');

let n = 0;
const file = (title, parentId = 'folderA', owner = 'a@example.com') => ({
  id: `id${++n}`, title, parentId, owner,
  modifiedTime: title.replace(/^\D*(\d{4})(\d\d)(\d\d)(\d\d).*$/, '$1-$2-$3T$4:00:00.000Z'),
});
const sort = files => Core.backupSources(files).map(s => [s.key, s.calls && s.calls.title, s.sms && s.sms.title, s.owners.join()]);

assert.deepEqual(sort([]), []);
// The newest of each kind, whatever order Drive returns,
// even when the two weren't made in the same run.
assert.deepEqual(sort([
  file('sms-20260101090000.xml'), file('calls-20260102090000.xml'),
  file('sms-20260103090000.xml'), file('calls-20260101090000.xml'),
]), [['folder:folderA', 'calls-20260102090000.xml', 'sms-20260103090000.xml', 'a@example.com']]);
// Another folder is another source, newest first; its files are never mixed in.
assert.deepEqual(sort([
  file('calls-20260104090000.xml'), file('sms-20260104090000.xml'), file('sms-20260105090000.xml', 'folderB', 'b@example.com'),
]), [
  ['folder:folderB', null, 'sms-20260105090000.xml', 'b@example.com'],
  ['folder:folderA', 'calls-20260104090000.xml', 'sms-20260104090000.xml', 'a@example.com'],
]);
// Two accounts can upload to one folder: still one source, naming both.
assert.deepEqual(sort([file('sms-20260105090000.xml'), file('calls-20260104090000.xml', 'folderA', 'b@example.com')]),
  [['folder:folderA', 'calls-20260104090000.xml', 'sms-20260105090000.xml', 'a@example.com,b@example.com']]);
// Shared files can arrive without a folder; the owner keeps them apart.
assert.deepEqual(sort([
  file('sms-20260105090000.xml', '', 'b@example.com'), file('calls-20260105080000.xml', '', 'a@example.com'),
]).map(s => s[0]), ['owner:b@example.com', 'owner:a@example.com']);
// The app can write file names in other date formats, which don't sort by date.
const tag = ms => [{ name: 'SMBR_BACKUP_TYPE', value: 'sms' }, { name: 'SMBR_BACKUP_DATE', value: String(ms) }];
const named = (title, modifiedTime, appProperties) => ({ id: `id${++n}`, title, parentId: 'folderA', owner: 'a@example.com', modifiedTime, appProperties });
assert.equal(sort([
  named('sms-31-01-2026 09.00.00.xml', '2026-01-31T09:00:00Z'), named('sms-01-02-2026 09.00.00.xml', '2026-02-01T09:00:00Z'),
])[0][2], 'sms-01-02-2026 09.00.00.xml');
// The app's own backup date beats Drive's modified time, which a copy or re-upload changes.
assert.equal(sort([
  named('sms-Feb 1, 2026.xml', '2026-02-01T09:00:00Z', tag(Date.UTC(2026, 1, 1))), named('sms-Jan 1, 2026.xml', '2026-03-01T09:00:00Z', tag(Date.UTC(2026, 0, 1))),
])[0][2], 'sms-Feb 1, 2026.xml');
assert.equal(Core.backupSources([named('sms-2026-01-01.xml', undefined, 'junk')])[0].date, 0);
// With neither, nothing says they belong together.
assert.equal(sort([file('sms-20260105090000.xml', '', ''), file('calls-20260105090000.xml', '', '')]).length, 2);
// A folder id that could break out of a query is not used as one.
assert.equal(Core.backupSources([file('sms-20260105090000.xml', "x' or '1")])[0].folder, '');
// Loose matches, compressed backups and odd ids are ignored.
assert.deepEqual(sort([
  file('wasm-tail-calls.js'), file('sms-backup-viewer'), file('sms-20260101090000.xml.zip'),
  file('my sms-20260101090000.xml'), file('sms-.xml'), file('sms-notes.xml'), { title: 'sms-20260101090000.xml', id: "x' or '1" },
  { title: 'sms-20260101090000.xml' }, {}, null,
]), []);
console.log('drive: ok');
