// Persistent storage: without it the browser may delete this site's data (localStorage included) when the device runs
// low on space. Asked once, after the first use of the cards: our own text first (the browser's prompt, if any, cannot be
// worded), then navigator.storage.persist(). Either answer is final: it is not asked again.
(() => {
  const ASKED = 'persist-asked:v1';
  let busy = false, timer = 0;
  const el = (tag, cls, text = '') => Object.assign(document.createElement(tag), { className: cls, textContent: text });
  const button = (text, cls = '') => Object.assign(el('button', `l2l-btn ${cls}`, text), { type: 'button' });

  async function ask() {
    if (busy || !navigator.storage?.persist || document.querySelector('dialog[open]')) { timer = 0; return; }
    try { if (STORE.get(ASKED, false) || await navigator.storage.persisted()) return; } catch { return; }
    busy = true;
    const box = el('dialog', 'l2l-dialog'), foot = el('div', 'l2l-foot'), later = button(t('persistLater')), allow = button(t('persistAllow'), 'l2l-primary');
    foot.append(later, allow);
    box.append(el('span', 'l2l-title', t('persistTitle')), el('p', '', t('persistText')), foot);
    later.addEventListener('click', () => box.close());
    allow.addEventListener('click', async () => { box.close(); try { await navigator.storage.persist(); } catch {} });
    box.addEventListener('close', () => { STORE.set(ASKED, true); box.remove(); busy = false; });
    document.body.append(box);
    box.showModal();
    allow.focus();
  }
  // The user has used the cards (a click on them, on New activity…): ask a moment later, not in the middle of the action.
  const used = () => { if (!timer) timer = setTimeout(ask, 1500); };

  window.Persist = { used };
})();
