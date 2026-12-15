// The files that make up the app, relative to the app root. One list, two uses:
//   - sw.js stores them all for offline use (loaded there with importScripts);
//   - js/sw-register.js hashes the text ones into the version id: a change to any of them is a new version.
// Every file added to app/ goes here. tests/service-worker/files.test.mjs fails until it does, and also when a
// listed file is missing (that would make the service worker's install fail).
// sw.js itself is not listed: the browser checks it for updates on its own.
self.APP_FILES = [
  './',
  'index.html',
  'manifest.webmanifest',
  'strings.js',
  'install.strings.js',
  'share.strings.js',
  'share-qr.svg',
  'credits.strings.js',
  'CREDITS.md',
  'css/base.css',
  'css/footer.css',
  'css/learn2learn.css',
  'css/app.css',
  'css/install.css',
  'css/share.css',
  'css/credits.css',
  'js/files.js',
  'js/i18n.js',
  'js/storage.js',
  'js/footer.js',
  'js/merge.js',
  'js/learn2learn.js',
  'js/link.js',
  'js/transfer.js',
  'js/persist.js',
  'js/install.js',
  'js/share.js',
  'js/credits.js',
  'js/sw-register.js',
  'js/main.js',
  'icons/icon.svg',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
  'icons/apple-touch-icon.png',
];
