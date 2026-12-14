// Footer: the language picker (always present). The theme, share, credits and install modules wire their own
// footer buttons in their own files; this file only knows the picker.
(() => {
  const sel = document.getElementById('langSel');
  if (!sel) return;
  for (const l of I18N.LANGS) sel.append(new Option(I18N.NAMES[l] || l, l));   // names in their own language

  function render() {
    sel.value = I18N.lang;
    document.getElementById('langCode').textContent = I18N.lang.toUpperCase();
  }
  // An explicit choice is saved; until then the browser language is used.
  sel.addEventListener('change', () => I18N.set(sel.value, true));
  I18N.onChange(render);
  render();
})();
