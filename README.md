# SMS Backup Viewer

Read the XML files that [SMS Backup & Restore](https://www.synctech.com.au/sms-backup-restore/)
(SyncTech) writes on Android, in any modern browser, including Safari on iPhone.
It is one self-contained HTML file with no build step and no server. Opening it
and your files makes no outside requests, so it also works offline.

![Desktop view](docs/screenshots/desktop-light.png)

## Use it

Open `index.html` in a browser, tap **Open backup files**, and pick the newest
`sms-….xml` and `calls-….xml`. Each backup is a full copy unless the app is set to
include only some messages or recent days, so the newest pair is usually enough.
Add older files to recover messages deleted from the phone since; duplicates are
merged. Any **File name date format** chosen in the app works.

The app can save backups on the phone, to Google Drive, Dropbox or OneDrive, or to a
WebDAV server; its backup settings show which.

On iPhone, the file picker's **Browse → Google Drive** reaches a shared Drive
folder only after it has been added with **Add shortcut to Drive** in the
Google Drive app.

Files you open are read in the browser and never uploaded or stored. The page opens with
generated sample data (fictional people, 555 numbers) until real files load.

To share it, send someone `index.html` or put it on any static web host; that file
is the whole app. A hosted link works better on iPhone, which may open an HTML
attachment as a preview instead of a working page.

When the page runs as a claude.ai artifact with the Google Drive connector, it
also shows **Load newest from Google Drive**. That button searches your Drive for
`sms-….xml` and `calls-….xml` files, in any folder, and fetches the newest of each
through the connector. If more than one folder holds backups, it asks which to load,
and it always shows who owns the files, because anyone can share a file with a
backup's name. It stays hidden everywhere else.

## How it works

- **Streaming parser.** Files are read with `file.stream()` in chunks, so a
  backup full of photos does not exhaust a phone's memory. The parser is a
  small hand-written scanner rather than `DOMParser`, because the app writes
  each emoji as two separate surrogate-pair entities (`&#55357;&#56832;`),
  which strict XML parsers reject.
- **Conversations** are keyed by their participants' normalized numbers,
  minus the phone owner's, which is detected from sent MMS.
- **Format quirks handled:** delivery and read receipts (`m_type` 134/136)
  are dropped, RCS group chats (`…@rcs.google.com` addresses) take their
  members from `<addrs>`, and media left out of a backup shows a placeholder.
- **Enforced privacy.** A Content-Security-Policy in the page makes the browser
  refuse background connections, uploads and remote images, so the page can't
  upload your files in the background. (claude.ai applies its own policy instead
  when it hosts the page.)
- **Not supported:** compressed `.xml.zip` backups.

All parsing lives in `<script id="core">`, which touches no DOM so Node can
run it.

## Tests

```sh
node test/parser.mjs index.html   # sample data fed in 7-byte to 1 MB chunks
node test/rcs.mjs index.html      # RCS group chat, receipts, missing media
node test/mime.mjs index.html     # hostile attachment types and text (asserts; exits non-zero on failure)
node test/merge.mjs index.html    # the same messages in two backups, read in either order (asserts)
node test/drive.mjs index.html    # how the claude.ai button sorts Google Drive files (asserts)
node test/offline.mjs index.html  # nothing loads from outside the file, and connections are blocked (asserts)
```

`parser.mjs` and `rcs.mjs` print what they parsed; compare the output with the
sample data in `Core.sampleFiles()`.

## Font

Headings use [Bricolage Grotesque](https://github.com/ateliertriay/bricolage),
embedded in `index.html` under the SIL Open Font License 1.1
([fonts/OFL.txt](fonts/OFL.txt)). The comment above its `@font-face` rule says how
it was trimmed.

## License

[MIT](LICENSE) © 2026 Trevor Nelson. You're free to use, modify and redistribute
it, as long as the copyright notice and license stay with every copy. The embedded
font has its own license, described above.

SMS Backup & Restore is made by SyncTech. This project is independent, and not
affiliated with or endorsed by them.
