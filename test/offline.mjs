// The page must work offline and as a single file, so nothing it loads may
// come from a URL, on another site or beside index.html. (Links inside
// messages are fine: they load only when tapped.)
import fs from 'node:fs'; import assert from 'node:assert/strict';

function check(html) {
  assert.doesNotMatch(html, /<link\b/i, 'no <link> elements');
  assert.doesNotMatch(html, /@import\b/i, 'no CSS @import');
  for (const [tag, name] of html.matchAll(/<([a-z][\w-]*)[^>]*>/gi)) {
    // Checked on every tag, plus the extra attributes that load something on this one.
    // Elsewhere those are harmless: <part data> is sample backup text, <a href> waits for a tap.
    const extra = { object: '|data', image: '|(?:xlink:)?href', use: '|(?:xlink:)?href', feimage: '|(?:xlink:)?href' };
    const names = 'src|srcset|poster' + (extra[name.toLowerCase()] || '');
    for (const [, attr, value] of tag.matchAll(new RegExp(`\\s(${names})\\s*=\\s*["']?([^"'\\s>]*)`, 'gi'))) {
      assert.match(value, /^(?:data:|#)/i, `<${name}> ${attr} must be data: or #id, got ${value.slice(0, 60)}`);
    }
  }
  for (const [, url] of html.matchAll(/\burl\(\s*["']?([^"')]*)/g)) {
    assert.match(url, /^(?:data:|#)/, `CSS url() must be data: or #id, got ${url.slice(0, 60)}`);
  }
}

// The check itself must catch each way a resource could sneak in.
const bad = [
  '<script src="./viewer.js"></script>',
  '<script id="x" src=viewer.js></script>',
  '<img alt="" src="//a.test/x.png">',
  '<video src="data:video/mp4;base64,AA==" poster="https://a.test/x.png"></video>',
  '<object data="x.svg"></object>',
  '<svg><image href="https://a.test/x.png"/></svg>',
  '<svg><use xlink:href="icons.svg#a"/></svg>',
  '<image src="./photo.png">', // parsed as <img>
  '<link rel="stylesheet" href="style.css">',
  '<style>@import "style.css";</style>',
  '<style>p { background: url("x.png"); }</style>',
];
for (const html of bad) assert.throws(() => check(html), assert.AssertionError, `must reject ${html}`);
check('<img alt="" src="data:image/png;base64,AA=="><svg fill="url(#s)"><use href="#a"/></svg><a href="https://a.test/">link</a>');

const html = fs.readFileSync(process.argv[2], 'utf8');
check(html);
assert.match(html, /@font-face[^}]*url\(data:font\/woff2;base64,/, 'the heading font is embedded');
// The whole policy, exactly: a loosened or missing directive could let data out.
const policy = html.slice(0, html.indexOf('<style>')).match(/http-equiv="Content-Security-Policy" content="([^"]*)"/)?.[1];
assert.equal(policy, "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; " +
  "img-src blob: data:; media-src blob:; font-src data:; base-uri 'none'; form-action 'none'");
console.log('offline: no outside resources;', bad.length, 'bad examples rejected');
