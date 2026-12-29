import fs from 'node:fs'; import vm from 'node:vm';
const html = fs.readFileSync(process.argv[2], 'utf8');
vm.runInThisContext(html.match(/<script id="core">([\s\S]*?)<\/script>/)[1] + '\nglobalThis.Core = Core;');
const x = `<smses count="3"><mms date="1700000000000" msg_box="1" m_type="132" address="abc123@rcs.google.com" contact_name="(Unknown)"><parts><part ct="image/jpeg" cl="a.jpg" text="null"/><part ct="text/plain" text="hi all"/></parts><addrs><addr address="+12025550147" type="137"/><addr address="+12025550163" type="151"/><addr address="+12025550100" type="151"/></addrs></mms>
<mms date="1700000001000" msg_box="2" m_type="128" address="abc123@rcs.google.com"><parts><part ct="text/plain" text="hello"/></parts><addrs><addr address="+12025550100" type="137"/><addr address="+12025550147" type="151"/><addr address="+12025550163" type="151"/></addrs></mms>
<mms date="1700000002000" msg_box="2" m_type="134" address="2025550147"><parts/><addrs/></mms></smses>`;
const s = Core.createStore(); const info = { read: 0, added: 0 };
await Core.parseStream(new Blob([x]).stream(), 0, Core.handlerFor(s, info));
const m = Core.rebuild(s);
console.log('read', info.read, 'kept', s.msgs.length, m.list.map(c => c.key + ' -> ' + c.msgs.length), 'missing part:', s.msgs[0].parts);
