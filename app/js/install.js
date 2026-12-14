// Footer Install button (#installBtn). Visible until the app runs installed (CSS display-mode: standalone hides
// it). Uses the browser's native prompt when one was offered (beforeinstallprompt: Chrome, Edge, Android);
// otherwise explains how to install by hand, so a click is never a no-op: a dialog with the steps on iOS/iPadOS
// (it needs the inline share icon), an alert elsewhere (desktop Safari, Firefox, other).
(() => {
  const btn = document.getElementById('installBtn');
  if (!btn) return;
  let deferred = null;
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; });
  addEventListener('appinstalled', () => { deferred = null; (btn.closest('.install-item') || btn).hidden = true; });

  const dialog = document.getElementById('installDialog');
  document.getElementById('installClose')?.addEventListener('click', () => dialog.close());
  dialog?.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });   // backdrop

  btn.addEventListener('click', async () => {
    if (deferred) {
      const ev = deferred;
      deferred = null;   // a prompt can be shown only once
      ev.prompt();
      await ev.userChoice;
      return;
    }
    const ua = navigator.userAgent;
    const ios = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (ios && dialog) { dialog.showModal(); return; }
    alert(t(/Firefox/.test(ua) ? 'installFirefox'
      : /Safari/.test(ua) && !/Chrome|Chromium|Edg/.test(ua) ? 'installSafari'
      : 'installOther'));
  });
})();
