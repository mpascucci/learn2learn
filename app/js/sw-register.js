// Registers sw.js and applies updates safely. No version number: the version is a hash of the app's own files.
// At launch the page hashes the text files in APP_FILES (js/files.js) into a short id (APP_VERSION()). It checks
// again when the app comes back to the screen and every 30 minutes: a different hash means new files were
// published. It then reloads, but only while the page is not busy (window.appIsBusy(), e.g. playing or recording),
// so a reload never cuts off the user; a version found while busy waits for the next check or return to the screen.
// The checks fetch with `no-cache`, through the network-first sw.js, which also refreshes its cached copies.
// In an iframe shell, only the shell (top page) loads this file. buildId is pure: tests/service-worker tests it.
(() => {
  const CHECK_EVERY = 30 * 60 * 1000;   // ms
  const TEXT = /\.(html|css|js|mjs|json|md|txt|svg|webmanifest)$/;   // binary files (images, sounds) are not hashed

  // FNV-1a 32-bit hash of the text, first 7 hex digits: a short id that changes with any change to the text.
  function buildId(text) {
    let h = 0x811c9dc5;
    for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
    return (h >>> 0).toString(16).padStart(8, '0').slice(0, 7);
  }
  window.buildId = buildId;

  // The current content of the app's text files, fetched fresh.
  async function fingerprint() {
    const files = (window.APP_FILES || []).filter((f) => TEXT.test(f));   // './' is index.html again: skipped
    const texts = await Promise.all(files.map(async (f) => {
      const r = await fetch(f, { cache: 'no-cache' });
      if (!r.ok) throw new Error(f);
      return r.text();
    }));
    return buildId(texts.join('\u0000'));
  }

  let running = null;   // the id of the files this page started with (null: not known yet, e.g. offline)
  let waiting = false;  // a new version arrived while the page was busy
  const busy = () => { try { return !!window.appIsBusy?.(); } catch { return false; } };
  const apply = () => { if (busy()) waiting = true; else location.reload(); };

  // Running version, e.g. for an "about" line: APP_VERSION() -> '3fa9c01' (null until known).
  window.APP_VERSION = () => running;
  fingerprint().then((id) => { running = id; }).catch(() => {});

  if (!('serviceWorker' in navigator) || location.protocol === 'file:') return;   // needs http(s) or localhost
  navigator.serviceWorker.register('sw.js').then((reg) => {
    const check = async () => {
      if (waiting) return apply();
      try {
        await reg.update();   // picks up a changed sw.js
        const now = await fingerprint();
        if (running === null) running = now;   // the first check online sets the baseline
        else if (now !== running) apply();
      } catch { /* offline: try again later */ }
    };
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') check(); });
    setInterval(() => { if (document.visibilityState === 'visible') check(); }, CHECK_EVERY);
  }).catch((err) => console.warn('Service worker registration failed:', err));   // also in dev (404 on purpose)
})();
