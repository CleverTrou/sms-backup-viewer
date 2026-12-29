// The same messages in several backups: one copy is kept, with the newest backup's
// contact names, whatever order the files are read in (their names can't be sorted
// by date, because the app lets people change the date format).
import fs from 'node:fs'; import vm from 'node:vm'; import assert from 'node:assert/strict';
const html = fs.readFileSync(process.argv[2], 'utf8');
vm.runInThisContext(html.match(/<script id="core">([\s\S]*?)<\/script>/)[1] + '\nglobalThis.Core = Core;');

const T = 1700000000000, attr = n => n === null ? '' : ` contact_name="${n}"`;
const sms = (made, name, ...times) => `<smses count="${times.length}"${made ? ` backup_date="${made}"` : ''}>` +
  times.map(t => `<sms address="+12025550147" date="${t}" type="1" body="hi ${t}"${attr(name)} />`).join('') + '</smses>';
const mms = (made, name) => `<smses count="1" backup_date="${made}"><mms date="${T}" msg_box="1" m_type="132" address="2025550147"${attr(name)}>` +
  '<parts><part ct="text/plain" text="hi" /></parts><addrs><addr address="+12025550147" type="137" /></addrs></mms></smses>';
const calls = (made, name) => `<calls count="1" backup_date="${made}"><call number="2025550147" date="${T}" type="1" duration="5"${attr(name)} /></calls>`;

async function read(...files) {
  const store = Core.createStore();
  for (const x of files) await Core.parseStream(new Blob([x]).stream(), 0, Core.handlerFor(store, { read: 0, added: 0 }));
  const model = Core.rebuild(store);
  return { name: model.names.get('2025550147'), msgs: store.msgs.length, calls: store.calls.length };
}
async function bothOrders(a, b, want) {
  assert.deepEqual(await read(a, b), want); assert.deepEqual(await read(b, a), want);
}
const oldB = T + 1e6, newB = T + 2e6;
await bothOrders(sms(oldB, 'Old Name', T), sms(newB, 'New Name', T), { name: 'New Name', msgs: 1, calls: 0 });
await bothOrders(mms(oldB, 'Old Name'), mms(newB, 'New Name'), { name: 'New Name', msgs: 1, calls: 0 });
await bothOrders(calls(oldB, 'Old Name'), calls(newB, 'New Name'), { name: 'New Name', msgs: 0, calls: 1 });
// A later message that was since deleted from the phone doesn't bring its old name back.
await bothOrders(sms(oldB, 'Old Name', T, T + 5), sms(newB, 'New Name', T), { name: 'New Name', msgs: 2, calls: 0 });
// "Add contact names" turned off, or a deleted contact, doesn't erase a known name.
for (const none of [null, '(Unknown)', '', 'null']) {
  await bothOrders(sms(oldB, 'Old Name', T), sms(newB, none, T), { name: 'Old Name', msgs: 1, calls: 0 });
}
// Group chats: each member's name is chosen on its own, and matched to that backup's
// own order of members, which can differ between backups.
const group = (made, names, ...nums) => `<smses count="1" backup_date="${made}"><mms date="${T}" msg_box="1" m_type="132" address="chat1@rcs.google.com" contact_name="${names}">` +
  `<parts><part ct="text/plain" text="hi" /></parts><addrs>${nums.map(n => `<addr address="${n}" type="151" />`).join('')}</addrs></mms></smses>`;
const [A, B] = ['2025550147', '3015550123'];
for (const newer of [group(newB, '(Unknown), Bob New', A, B), group(newB, 'Bob New, (Unknown)', B, A)]) {
  const older = group(oldB, 'Alice, Bob', A, B);
  for (const files of [[older, newer], [newer, older]]) {
    const store = Core.createStore();
    for (const x of files) await Core.parseStream(new Blob([x]).stream(), 0, Core.handlerFor(store, { read: 0, added: 0 }));
    const { names } = Core.rebuild(store);
    assert.deepEqual([store.msgs.length, names.get(A), names.get(B)], [1, 'Alice', 'Bob New']);
  }
}
// No backup date at all still gives a name.
assert.deepEqual(await read(sms(0, 'Only Name', T)), { name: 'Only Name', msgs: 1, calls: 0 });
console.log('merge: ok');
