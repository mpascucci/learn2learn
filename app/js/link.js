// A link that sets up an area: <app URL>#area=Music&color=teal&type=timed&activity=Piano&fill=20&activity=Scales
// `type` is timed or tasks, and has to be there. `areaid`, `date` (when it was made) and `id` after an activity let a
// newer link update what an older one made. In a timed area, `fill` after an activity is the minutes that fill its bar.
// After "#", so that nothing of it reaches the server. `color` is optional (white). parseLink is pure; main.js
// hands what it returns to Learn2learn.initArea. areaLink makes such a link.
(() => {
  // The shades of css/learn2learn.css (--l2l-c1 …), by name.
  const COLORS = { red: 1, orange: 2, yellow: 3, green: 4, teal: 5, blue: 6, violet: 7, pink: 8, white: 9, grey: 10, gray: 10 };
  const MAX_NAME = 80, MAX_ACTIVITIES = 200;   // a link is written by someone else

  const clean = (s) => s.trim().slice(0, MAX_NAME);
  const validId = (kind, id) => new RegExp(`^${kind}:[a-z0-9-]{1,40}$`, 'i').test(id ?? '');

  // areaLink('https://…/app/', set) -> the link that sets up `set`, as parseLink returns it.
  window.areaLink = (base, { area, color, type, areaId, date, activities }) => {
    const params = new URLSearchParams({ area });
    const name = Object.keys(COLORS).find((key) => COLORS[key] === color);
    if (name) params.set('color', name);
    params.set('type', type === 'tasks' ? 'tasks' : 'timed');
    if (areaId) params.set('areaid', areaId);
    if (date) params.set('date', date);
    for (const { title, fill, id } of activities) {
      params.append('activity', title);
      if (id) params.append('id', id);
      if (fill && type !== 'tasks') params.append('fill', fill);
    }
    return `${base}#${params}`;
  };

  // parseLink('#area=…') -> { area, color (0: none given), type, activities: [{ title, fill (0: none given) }] },
  // or null without an area or a type.
  window.parseLink = (hash) => {
    const params = new URLSearchParams(String(hash).replace(/^#/, ''));
    const area = clean(params.get('area') ?? '');
    const type = params.get('type')?.toLowerCase();
    if (!area || (type !== 'timed' && type !== 'tasks')) return null;
    const found = new Map();   // lower case title -> the activity as first written
    let last = null;           // the one a `fill` is about
    for (const [key, value] of params) {
      if (key === 'activity') {
        const title = clean(value), lower = title.toLowerCase();
        last = title && !found.has(lower) ? { title, fill: 0 } : null;
        if (last) found.set(lower, last);
      } else if (key === 'fill' && last && type === 'timed') last.fill = Number(value) || 0;
      else if (key === 'id' && last && validId('manual', value)) last.id = value;
    }
    const color = (params.get('color') ?? '').toLowerCase();
    const areaId = params.get('areaid'), date = Number(params.get('date'));
    return { area, color: Object.hasOwn(COLORS, color) ? COLORS[color] : 0, type, ...(validId('area', areaId) && { areaId }), ...(date > 0 && { date }),
      activities: [...found.values()].slice(0, MAX_ACTIVITIES) };
  };
})();
