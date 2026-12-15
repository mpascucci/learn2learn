// The page: draws the cards (js/learn2learn.js) in the current language and wires the buttons above them.

// The service worker reloads the page to apply an update only while this returns false: a running timer is kept
// in memory only, and an open dialog holds what is being typed.
window.appIsBusy = () => Learn2learn.timing() || !!document.querySelector('dialog[open]');

// How the page was left: the area shown, the drawer, the unfolded cards, the scrolling. Restored at the next open.
const VIEW_KEY = 'view:v1';
const view = STORE.get(VIEW_KEY, {}, (v) => ({
  area: typeof v?.area === 'string' ? v.area : '',
  drawer: typeof v?.drawer === 'boolean' ? v.drawer : true,
  grouped: v?.grouped === true,
  groups: Array.isArray(v?.groups) ? v.groups.filter((id) => typeof id === 'string') : [],
  open: Array.isArray(v?.open) ? v.open.filter((id) => typeof id === 'string') : [],
  scroll: STORE.clamp(v?.scroll, 0, 1e6, 0),
}));

// The area selector: all, the user's areas, and a way to make one.
const areaSelect = document.getElementById('area');
const NEW_AREA = 'new';
let areas = [], shownArea = view.area ?? '';
function fillAreas() {
  areaSelect.replaceChildren(new Option(t('l2l.allAreas'), ''), ...areas.map((a) => new Option(a.name, a.id)), new Option(t('l2l.newArea'), NEW_AREA));
  areaSelect.value = shownArea;
}
areaSelect.addEventListener('change', () => {
  if (areaSelect.value !== NEW_AREA) return Learn2learn.showArea(areaSelect.value);
  areaSelect.value = shownArea;   // until the new one is named
  Learn2learn.askNewArea();
});
I18N.onChange(fillAreas);

// Group by area: a folding card per area (only with all areas shown, so the button hides otherwise).
const groupButton = document.getElementById('group');
let grouped = view.grouped;
groupButton.setAttribute('aria-pressed', String(grouped));
groupButton.addEventListener('click', () => {
  grouped = !grouped;
  groupButton.setAttribute('aria-pressed', String(grouped));
  Learn2learn.group(grouped);
});

// The cards redraw every second, so they follow a language switch by themselves.
Learn2learn.mount(document.getElementById('cards'), {
  text: (key, vars) => t(`l2l.${key}`, vars),
  locale: () => I18N.lang,
  view,
  settingsExtra: () => Transfer.buttons(),
  onView: (now) => STORE.set(VIEW_KEY, now),
  drawer: true,
  // The link of an area, on the clipboard: named "learn2learn-<area>" where links are shown, else the address.
  // Where the clipboard is refused, the address is shown to be copied by hand.
  share: async (set) => {
    const url = areaLink(location.origin + location.pathname, set);
    try { await copyLink(url, `learn2learn-${set.area}`); } catch {
      prompt(t('l2l.copyLink'), url);
      throw new Error('not copied');   // no "Copied!"
    }
  },
  onAreas: (list, shown) => {
    areas = list;
    shownArea = shown;
    groupButton.hidden = shown !== '';
    fillAreas();
  },
});
const infoDialog = document.getElementById('infoDialog');
document.getElementById('info').addEventListener('click', () => infoDialog.showModal());
document.getElementById('infoClose').addEventListener('click', () => infoDialog.close());
infoDialog.addEventListener('click', (e) => { if (e.target === infoDialog) infoDialog.close(); });   // backdrop
document.getElementById('add').addEventListener('click', Learn2learn.askNew);
document.getElementById('settings').addEventListener('click', Learn2learn.askSettings);
document.getElementById('areas').addEventListener('click', Learn2learn.manageAreas);
// Persistent storage (js/persist.js), asked once after the first use of the cards.
for (const id of ['cards', 'add', 'areas']) document.getElementById(id).addEventListener('click', Persist.used);

// Called straight from the click: Safari refuses the clipboard later.
function copyLink(url, label) {
  if (!window.ClipboardItem || !navigator.clipboard.write) return navigator.clipboard.writeText(url);
  const link = Object.assign(document.createElement('a'), { href: url, textContent: label });
  const blob = (text, type) => new Blob([text], { type });
  return navigator.clipboard.write([new ClipboardItem({ 'text/plain': blob(url, 'text/plain'), 'text/html': blob(link.outerHTML, 'text/html') })]);
}

// A link that sets up an area (js/link.js). It is used once: taken out of the address, so a reload does not repeat it.
// One that would change an area already there asks first.
function openLink() {
  const set = parseLink(location.hash);
  if (!set) return;
  history.replaceState(null, '', location.pathname + location.search);
  const plan = Learn2learn.initArea(set, true);
  if (plan.existing && Transfer.changes(plan.summary)) Transfer.confirmLink(plan, () => Learn2learn.initArea(set));
  else Learn2learn.initArea(set);
}
addEventListener('hashchange', openLink);
openLink();
