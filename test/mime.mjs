// Content types from a backup are untrusted: a part's Blob type must be one
// well-formed MIME essence, never a list the browser could reinterpret.
import fs from 'node:fs'; import vm from 'node:vm'; import assert from 'node:assert/strict';
const html = fs.readFileSync(process.argv[2], 'utf8');
vm.runInThisContext(html.match(/<script id="core">([\s\S]*?)<\/script>/)[1] + '\nglobalThis.Core = Core;');

const cases = {
  'image/jpeg': 'image/jpeg',
  'IMAGE/PNG; name=a.png': 'image/png',
  ' video/mp4 ': 'video/mp4',
  'image/svg+xml': 'image/svg+xml',
  'image/png, text/html': '',      // Fetch's parser would keep text/html
  'image/png,text/html': '',
  'image/png\ttext/html': '',
  'text/html': 'text/html',        // valid, and never given a blob URL
  'image/': '',
  '': '',
  null: '',
};
for (const [raw, want] of Object.entries(cases)) {
  assert.equal(Core.mimeEssence(raw === 'null' ? null : raw), want, JSON.stringify(raw));
}

// End to end: a hostile part type is reduced to '' and its Blob is inert.
const x = `<smses count="1"><mms date="1700000000000" msg_box="1" m_type="132" address="2025550147"><parts>` +
  `<part ct="image/png, text/html" cl="x.png" data="PHNjcmlwdD4="/></parts>` +
  `<addrs><addr address="+12025550147" type="137"/></addrs></mms></smses>`;
const s = Core.createStore();
await Core.parseStream(new Blob([x]).stream(), 0, Core.handlerFor(s, { read: 0, added: 0 }));
const part = s.msgs[0].parts[0];
assert.equal(part.ct, '');
assert.equal(part.blob.type, 'application/octet-stream');

// Entity names must never reach object built-ins such as `constructor`.
const t = Core.createStore();
await Core.parseStream(new Blob(['<smses><sms address="1" date="1" type="1" body="&lt;b&gt; &constructor; &toString;"/></smses>']).stream(), 0, Core.handlerFor(t, { read: 0, added: 0 }));
assert.equal(t.msgs[0].body, '<b> &constructor; &toString;');
console.log('mime: all', Object.keys(cases).length + 2, 'checks passed');
