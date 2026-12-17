// A link that sets up an area: <app URL>#area=Music&color=teal&activity=Piano&fill=20&task=Scales
// `activity` is a timed one, `task` a task. `areaid`, `date` (when it was made) and `id` after either let a newer link
// update what an older one made. `fill` after a timed activity is the minutes that fill its bar.
// Older links had a `type` for the whole area: with type=tasks every `activity` is a task.
// After "#", so that nothing of it reaches the server. `color` is optional (white). parseLink is pure; main.js
// hands what it returns to Learn2learn.initArea. areaLink makes such a link.
(() => {
  // The shades of css/learn2learn.css (--l2l-c1 …), by name.
  const COLORS = { red: 1, orange: 2, yellow: 3, green: 4, teal: 5, blue: 6, violet: 7, pink: 8, white: 9, grey: 10, gray: 10 };
  const MAX_NAME = 80, MAX_ACTIVITIES = 200;   // a link is written by someone else

  const clean = (s) => s.trim().slice(0, MAX_NAME);
  const validId = (kind, id) => new RegExp(`^${kind}:[a-z0-9-]{1,40}$`, 'i').test(id ?? '');

  // areaLink('https://…/app/', set) -> the link that sets up `set`, as parseLink returns it.
  window.areaLink = (base, { area, color, areaId, date, activities }) => {
    const params = new URLSearchParams({ area });
    const name = Object.keys(COLORS).find((key) => COLORS[key] === color);
    if (name) params.set('color', name);
    if (areaId) params.set('areaid', areaId);
    if (date) params.set('date', date);
    for (const { title, task, fill, id } of activities) {
      params.append(task ? 'task' : 'activity', title);
      if (id) params.append('id', id);
      if (fill && !task) params.append('fill', fill);
    }
    return `${base}#${params}`;
  };

  // parseLink('#area=…') -> { area, color (0: none given), activities: [{ title, task, fill (0: none given) }] },
  // or null without an area, or with nothing that makes it an area link (an activity, a task, an area id or a type).
  window.parseLink = (hash) => {
    const params = new URLSearchParams(String(hash).replace(/^#/, ''));
    const area = clean(params.get('area') ?? '');
    const type = params.get('type')?.toLowerCase();
    if (!area || (type ? type !== 'timed' && type !== 'tasks' : !params.has('activity') && !params.has('task') && !validId('area', params.get('areaid')))) return null;
    const found = new Map();   // lower case title -> the activity as first written
    let last = null;           // the one a `fill` is about
    for (const [key, value] of params) {
      if (key === 'activity' || key === 'task') {
        const title = clean(value), lower = title.toLowerCase();
        last = title && !found.has(lower) ? { title, task: key === 'task' || type === 'tasks', fill: 0 } : null;
        if (last) found.set(lower, last);
      } else if (key === 'fill' && last && !last.task) last.fill = Number(value) || 0;
      else if (key === 'id' && last && validId('manual', value)) last.id = value;
    }
    const color = (params.get('color') ?? '').toLowerCase();
    const areaId = params.get('areaid'), date = Number(params.get('date'));
    return { area, color: Object.hasOwn(COLORS, color) ? COLORS[color] : 0, ...(validId('area', areaId) && { areaId }), ...(date > 0 && { date }),
      activities: [...found.values()].slice(0, MAX_ACTIVITIES) };
  };
})();
