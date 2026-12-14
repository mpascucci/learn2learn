// Footer Credits button (#creditsBtn) and its dialog, showing CREDITS.md: the app's "about" text (copyright and
// licence line, motivation, thanks, how to contribute) and the third-party assets with their licences.
// The file is fetched once (the service worker caches it, so it works offline) and rendered by a tiny Markdown
// subset renderer that builds DOM nodes, never innerHTML: #/##/### headings, paragraphs, "- " lists, **bold**,
// `code` and [links](https://...). Keep CREDITS.md within that subset. CREDITS.md stays in English.
(() => {
  const dialog = document.getElementById('creditsDialog');
  const body = document.getElementById('creditsBody');
  const btn = document.getElementById('creditsBtn');
  if (!dialog || !body || !btn) return;
  const SOURCE_URL = 'https://github.com/mpascucci/learn2learn/blob/main/app/CREDITS.md';   // where to read CREDITS.md if it can't be loaded (e.g. on GitHub)
  let loaded = false;

  function mdInline(text, parent) {
    for (const part of text.split(/(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/)) {
      let m;
      if (!part) continue;
      if ((m = part.match(/^\*\*([^*]+)\*\*$/))) parent.append(Object.assign(document.createElement('strong'), { textContent: m[1] }));
      else if ((m = part.match(/^`([^`]+)`$/))) parent.append(Object.assign(document.createElement('code'), { textContent: m[1] }));
      else if ((m = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/)) && /^https?:\/\//.test(m[2])) {
        const a = Object.assign(document.createElement('a'), { textContent: m[1], href: m[2], target: '_blank', rel: 'noopener' });
        parent.append(a);
      } else parent.append(part);
    }
  }

  function renderMarkdown(md, root) {
    root.replaceChildren();
    let list = null, para = null;
    const flush = () => { list = para = null; };
    for (const raw of md.split('\n')) {
      const line = raw.trimEnd();
      let m;
      if (!line.trim()) { flush(); continue; }
      if ((m = line.match(/^(#{1,3})\s+(.*)$/))) {
        flush();
        const h = document.createElement(m[1].length === 1 ? 'h2' : 'h3');
        mdInline(m[2], h);
        if (!root.querySelector('[id="creditsTitle"]')) h.id = 'creditsTitle';   // first heading labels the dialog
        root.append(h);
      } else if ((m = line.match(/^[-*]\s+(.*)$/))) {
        para = null;
        if (!list) root.append((list = document.createElement('ul')));
        const li = document.createElement('li');
        mdInline(m[1], li);
        list.append(li);
      } else {
        list = null;
        if (!para) root.append((para = document.createElement('p')));
        else para.append(' ');
        mdInline(line.trim(), para);
      }
    }
  }

  async function open() {
    dialog.showModal();
    if (loaded) return;
    try {
      const res = await fetch('CREDITS.md');
      if (!res.ok) throw new Error(res.status);
      renderMarkdown(await res.text(), body);
      loaded = true;
    } catch {
      body.replaceChildren();
      const p = document.createElement('p');
      p.append('Could not load the credits. See ');
      mdInline(`[CREDITS.md](${SOURCE_URL})`, p);
      p.append('.');
      body.append(p);
    }
  }
  btn.addEventListener('click', open);
  document.getElementById('creditsClose').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });   // backdrop
})();
