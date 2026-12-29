import fs from 'node:fs'; import vm from 'node:vm';
const html = fs.readFileSync(process.argv[2], 'utf8');
const core = html.match(/<script id="core">([\s\S]*?)<\/script>/)[1];
vm.runInThisContext(core + '\nglobalThis.Core = Core;');
const files = Core.sampleFiles(Date.now());
// feed in tiny chunks to stress chunk boundaries
function chunked(text, size) {
  const bytes = new TextEncoder().encode(text); let i = 0;
  return new ReadableStream({ pull(c) { if (i >= bytes.length) return c.close(); c.enqueue(bytes.slice(i, i += size)); } });
}
for (const size of [7, 64, 1 << 20]) {
  const store = Core.createStore(); const infos = [];
  for (const f of files) { const info = { name: f.name, read: 0, added: 0 }; await Core.parseStream(chunked(f.text, size), f.text.length, Core.handlerFor(store, info)); infos.push(info); }
  const m = Core.rebuild(store);
  console.log('chunk', size, infos.map(i => `${i.name}:${i.kind}:${i.read}/${i.declared}`).join(' '), 'convs', m.list.map(c => `${c.title}[${c.msgs.length}m/${c.calls.length}c]`).join(' | '), 'owner', [...m.owner]);
}
// emoji + entity check
const store = Core.createStore(); const info = { read: 0, added: 0 };
await Core.parseStream(chunked(files[0].text, 13), 0, Core.handlerFor(store, info));
const emo = store.msgs.filter(x => /\p{Extended_Pictographic}/u.test(x.body)).map(x => x.body);
console.log('emoji msgs:', emo);
const img = store.msgs.find(x => x.parts); console.log('img part', img.parts[0].ct, img.parts[0].blob.size, 'from', img.from, 'body', img.body);
console.log('failed status:', store.msgs.filter(x => x.status).map(x => x.status + ':' + x.body));
// dedupe across a second load of the same file
const before = store.msgs.length; const info2 = { read: 0, added: 0 };
await Core.parseStream(chunked(files[0].text, 4096), 0, Core.handlerFor(store, info2));
console.log('dedupe: before', before, 'after', store.msgs.length, 'added', info2.added);
// '>' inside attribute + single quotes + comment
const odd = `<?xml version='1.0'?><!-- x > y --><smses count='1'><sms address='5551234567' date='1700000000000' type='1' body='a > b &amp; c &#55357;&#56832;' contact_name='(Unknown)'/></smses>`;
const s3 = Core.createStore(); const i3 = { read: 0, added: 0 };
await Core.parseStream(chunked(odd, 5), 0, Core.handlerFor(s3, i3));
console.log('odd:', JSON.stringify(s3.msgs[0].body), i3.kind, Core.rebuild(s3).list[0].title);
