# Architecture

A practice tracker, installable PWA, without build step or dependencies. The tracker was copied from One Practice Room (`app/learn2learn/`), where it was first developed.

## Run
`node dev/dev.mjs` from the repo root, then http://localhost:8000/. It disables the service worker: check offline use and updates with a plain static server on `app/`. Alt/Option+click copies an element's locator. `dev/` is git-ignored.

## Structure (`app/`)
- `js/learn2learn.js`: the history (`create({ now, storage })`, usable from node) and the cards (`mount`). Its API is described at the top of the file.
- `css/learn2learn.css`: the cards. A host page can set `--text`, `--muted`, `--line`, `--tab-active`, and `--l2l-color` / `--l2l-bg` per card.
- `index.html`, `js/main.js`, `css/app.css`: the page (buttons, scrolling cards, overview, footer). From 700 × 500 px the cards are in up to four columns; phones keep one.
- `css/base.css` (colour tokens), `css/footer.css`, `js/footer.js`: the footer bar (language, Install).
- `js/i18n.js` (`I18N`, `t`), `strings.js`, `install.strings.js`: en it fr es de pt (Brazilian). The cards' texts are the `l2l.*` keys, passed to `mount` as `text`.
- `js/storage.js` (`STORE`): how the page was left (`view`, `onView` of `mount`); the tracker has its own storage.
- `js/share.js`, `css/share.css`, `share-qr.svg`: the footer's Share dialog. The public URL (`https://mpascucci.github.io/learn2learn/`) is in `share.js` and in the QR code: regenerate the SVG with `segno` if it changes.
- `js/credits.js`, `css/credits.css`, `CREDITS.md`: the footer's Credits dialog; third-party assets are listed in `CREDITS.md`.
- `js/install.js`, `css/install.css`: the Install button. `manifest.webmanifest`, `icons/`.
- `sw.js`, `js/files.js`, `js/sw-register.js`: offline use and updates.

Script order (all `defer`): i18n, the strings files, storage, footer, learn2learn, install, files, sw-register, main.

## Versions and offline
No version number: the version is a hash of the app's text files (`APP_VERSION()`). Installed apps check when they come back on screen and every 30 min, and reload unless `appIsBusy()` (a timer running or a dialog open).
- **Every file added to, renamed in or removed from `app/` goes into `APP_FILES` in `js/files.js`** (`sw.js` excepted).
- Images are not hashed: rename a changed one.
- Change the cache name in `sw.js` only after renaming or deleting files.

## Storage keys
`learn2learn:items`, `learn2learn:settings`, `learn2learn:areas` (tracker), `learn2learn:view:v1` (area shown, drawer, unfolded cards, scroll), `learn2learn:lang`.

## Notes

- **Calendar colours**: in the overview of all areas, each day takes the deep shade (`--l2l-d*`) of the area practised longest (`history()`'s `color`); white or none: blue.
- **Area links** (`js/link.js`): `#area=Music&color=teal&type=timed&activity=Piano&fill=20&activity=Scales` (`fill`: minutes that fill the bar of the activity before it, timed areas only) makes that area with its activities (`initArea`) and shows it; an existing area of the same type gets the activities it misses (by title); if the type differs, the area used is `Name (Type)`, the type in the user's language. `color`: red, orange, yellow, green, teal, blue, violet, pink, white, grey. At most 200 activities, names cut at 80 characters. The areas dialog (`manageAreas`) copies an area's link (`describeArea`, `areaLink`, mount's `share` option).
- **Area types**: timed (default) or `tasks` (`area.type`); an activity follows its area. A task has only a tick (`tick`): a full bar and a day done, no time. For a task area `history()` gives `share` (tasks ticked that day / tasks existing then, `item.made`); in the overview of all, a day with ticks but no time uses the share too.
- **Card colours**: an area's, chosen when it is made (`area.color` 1 to 10); without one, white. the shades `--l2l-c1…10` in `css/learn2learn.css`.
- **Overview drawer**: `mount`'s `drawer` option (set by the page) makes the overview slide up over the cards, open by default; its box must be positioned with hidden overflow. Without it (a host page), the overview stays fixed under the cards.
- **Areas**: made by the user (`addArea`, `renameArea`, `setAreaColor`, `removeArea`, `setArea`); an item has at most one (`item.area`). Deleting an area deletes its activities. An activity without an area can move to a timed one from its card (`setArea`). `list`, `total` and `history` take an optional area. `main.js` owns the selector, `mount` the area shown (`onAreas`, `showArea`).
- A host tells what is being practised with `Learn2learn.setActive(ids)`, about once a second.
- **Time at once**: each card has its whole time, the overview (calendar and total) counts simultaneous practice once: `item.spans` (practice day -> [from, to]) and `overlap()`, subtracted from the sum (`history()` without an id, `total()`). Times entered by hand, and those saved before the spans, count in full.
- **Own activities** (added by hand): start/stop button and "+" (add a time by hand) on the card; in the unfolded card the trash, a rename pencil and an hourglass (own minutes that fill the bar, `item.fill`; saving the general value drops it). A running timer is kept in memory only (`toggle`, merged into every `setActive`), shows its time live on the card (`elapsed`), counts from one minute and survives gaps up to 1 h (screen off; `MAX_TIMED_GAP`, the host's limit is `MAX_GAP`). A host that reloads itself should not while `Learn2learn.timing()`.

## Tests
`node --test "tests/**/*.test.mjs"` (Node built-ins only). One area at a time: `tracker` (the calculations), `i18n` (translations), `service-worker` (the file list), `link` (area links): `node --test "tests/<area>/**/*.test.mjs"`. The GUI is checked by hand.
