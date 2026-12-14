// Footer Share button (#shareBtn) and its dialog: a QR code of the public URL (static SVG, generated once),
// a Copy link button (clipboard, with a prompt() fallback) and the system share sheet when available.
(() => {
  const SHARE_URL = 'https://mpascucci.github.io/learn2learn/app/';
  const dialog = document.getElementById('shareDialog');
  const btn = document.getElementById('shareBtn');
  if (!dialog || !btn) return;
  btn.addEventListener('click', () => dialog.showModal());
  document.getElementById('shareClose').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });   // backdrop

  const qr = document.getElementById('shareQr');
  const renderQr = () => { qr.alt = t('qrAlt', { url: SHARE_URL }); };
  I18N.onChange(renderQr);
  renderQr();

  const copy = document.getElementById('shareCopy');
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(SHARE_URL);
      const label = copy.firstElementChild;
      label.textContent = t('copied');
      copy.classList.add('done');
      setTimeout(() => { label.textContent = t('copyLink'); copy.classList.remove('done'); }, 1500);
    } catch {
      prompt(t('copyPrompt'), SHARE_URL);
    }
  });

  // System share sheet (phones, some desktop browsers); the button stays hidden without the API.
  const native = document.getElementById('shareNative');
  if (navigator.share) {
    native.hidden = false;
    native.addEventListener('click', async () => {
      try { await navigator.share({ title: 'learn2learn', text: t('shareText'), url: SHARE_URL }); } catch { /* cancelled */ }
    });
  }
})();
