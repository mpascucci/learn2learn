// Export and import of everything (two buttons in Settings), and the summary shown before something from outside
// changes what is here: an imported file, or an area link. How they are combined: merge.js.
(() => {
  const MAX_FILE = 5e7;   // bytes
  const el = (tag, cls, text = '') => Object.assign(document.createElement(tag), { className: cls, textContent: text });
  const button = (text, cls = '') => Object.assign(el('button', `l2l-btn ${cls}`, text), { type: 'button' });
  const when = (ms) => new Intl.DateTimeFormat(I18N.lang, { dateStyle: 'medium', timeStyle: 'short' }).format(ms);
  const changes = ({ activities, areas }) => [activities, areas].some((c) => c.added || c.updated || c.deleted);

  function dialog(title, ...content) {
    const box = el('dialog', 'l2l-dialog');
    box.append(el('span', 'l2l-title', title), ...content);
    box.addEventListener('close', () => box.remove());
    document.body.append(box);
    box.showModal();
    return box;
  }
  function summaryLines(summary) {
    if (!changes(summary)) return [el('p', 'transfer-line', t('noChanges'))];
    return ['activities', 'areas'].map((kind) => el('p', 'transfer-line', t(`${kind}Line`, summary[kind])));
  }

  function download() {
    const data = Learn2learn.exportData(), d = new Date(data.exported), two = (n) => String(n).padStart(2, '0');
    const name = `learn2learn-${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}-${two(d.getHours())}${two(d.getMinutes())}.json`;
    const url = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/json' }));
    Object.assign(document.createElement('a'), { href: url, download: name }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  // What an export file would change, merged or in place of what is here; nothing happens until confirmed.
  function preview(data) {
    const found = Learn2learn.importData(data, 'merge', true);
    if (!found) return alert(t('badFile'));
    const lines = el('div', ''), modes = el('div', 'transfer-modes'), foot = el('div', 'l2l-foot');
    let mode = 'merge';
    const show = () => lines.replaceChildren(...summaryLines(Learn2learn.importData(data, mode, true).summary));
    for (const value of ['merge', 'replace']) {
      const label = el('label', ''), radio = Object.assign(el('input', ''), { type: 'radio', name: 'mode', value, checked: value === mode });
      radio.addEventListener('change', () => { mode = value; show(); });
      label.append(radio, t(value));
      modes.append(label);
    }
    show();
    const cancel = button(t('cancel')), ok = button(t('importData'), 'l2l-primary');
    foot.append(cancel, ok);
    const date = Number.isFinite(found.exported) ? [el('p', 'transfer-line', t('exportedOn', { t: when(found.exported) }))] : [];
    const box = dialog(t('importData'), ...date, modes, lines, foot);
    cancel.addEventListener('click', () => box.close());
    ok.addEventListener('click', () => { Learn2learn.importData(data, mode); box.close(); });
  }

  function choose() {
    const input = Object.assign(document.createElement('input'), { type: 'file', accept: '.json,application/json' });
    input.addEventListener('change', async () => {
      const file = input.files[0];
      if (!file) return;
      let data = null;
      try { if (file.size <= MAX_FILE) data = JSON.parse(await file.text()); } catch {}
      preview(data);
    });
    input.click();
  }

  // The buttons in Settings; importing closes it, so that the result is seen.
  function buttons() {
    const box = el('div', 'transfer'), out = button(t('exportData')), into = button(t('importData'));
    out.addEventListener('click', download);
    into.addEventListener('click', () => { box.closest('dialog').close(); choose(); });
    box.append(out, into);
    return box;
  }

  // A link that would change an area already here: what, and yes or no.
  function confirmLink(plan, apply) {
    const foot = el('div', 'l2l-foot'), cancel = button(t('cancel')), ok = button(t('update'), 'l2l-primary');
    foot.append(cancel, ok);
    const date = plan.date ? [el('p', 'transfer-line', t('createdOn', { t: when(plan.date) }))] : [];
    const box = dialog(t('linkTitle'), ...date, ...summaryLines(plan.summary), foot);
    cancel.addEventListener('click', () => box.close());
    ok.addEventListener('click', () => { apply(); box.close(); });
  }

  window.Transfer = { buttons, confirmLink, changes };
})();
