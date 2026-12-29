<!-- markdownlint-configure-file { "MD024": { "siblings_only": true } } -->

# Changelog

All notable changes to SMS Backup Viewer are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- A single-page viewer for SMS Backup & Restore XML backups that works in
  Safari on iPhone and Mac: conversations, group chats, photos and other
  attachments, a call log with filters, search, and jump to date.
- Open several backups at once to recover messages later deleted from the
  phone; duplicates are merged.
- A "Load newest from Google Drive" button when the page runs as a claude.ai
  artifact with the Google Drive connector.

### Changed

- The instructions now suit anyone with SMS Backup & Restore files, on any
  phone or computer, instead of assuming a shared Google Drive folder. They
  name every place the app can save backups: the phone, Google Drive, Dropbox,
  OneDrive or a WebDAV server.
- Opening the page and your files no longer contacts any other site: the
  heading font, which came from Google Fonts, is now part of the file. It looks
  the same offline. Only the claude.ai Google Drive button uses the network.
- The privacy notes now say that files *you open* are never uploaded, because
  the claude.ai-only Google Drive button fetches backups through a connector.
- "Load newest from Google Drive" finds your backups in any folder, instead of
  only in one with a particular name. It shows who owns them, and asks which to
  load if it finds more than one set.

### Fixed

- Screen readers now hear who wrote each message, a photo's name on its
  thumbnail and when enlarged, how many results a search found, and how far a
  file has loaded. Days are headings, so you can jump between them, and on a
  phone the list and the open conversation each have a main region and a title.
- Keyboard focus no longer jumps to the top of the page when you open or close
  a conversation, or change a filter. The arrow keys switch between Messages
  and Calls.
- The open conversation and the chosen call filter are now highlighted.
- When a message is in several backups, its contact name now comes from the
  newest one. It used to come from whichever file was read first, usually the
  oldest.
- Search highlights, message times and the green buttons have enough contrast,
  most noticeably in dark mode.
- The conversation list no longer disappears at high zoom or in a very short
  window.
- Text containing codes such as `&constructor;` shows as written instead of as
  a scrap of program code.
- Opening `index.html` straight from disk no longer garbles dashes, quotes,
  arrows and other special characters (for example `â€"` for `–`) in
  Safari. The page now declares UTF-8, and also a viewport for phones and a
  doctype, which claude.ai had been adding when it published the page. On
  iPhone, content stays clear of the notch, the status bar and the Home
  indicator.

### Security

- The browser now blocks the page from connecting to other sites in the
  background, so a bug couldn't quietly upload the files you open.
- Attachments of types that can carry scripts (SVG, HTML, XML) can no longer
  run code with the viewer's permissions if opened in a new tab: only photo,
  video and audio types get blob links, and SVG images load from a `data:`
  URL that has no access to the page. Attachment types are reduced to a
  single well-formed type first, so a crafted type such as
  `image/png, text/html` is treated as an unknown attachment.

[Unreleased]: https://github.com/CleverTrou/sms-backup-viewer/commits/HEAD
