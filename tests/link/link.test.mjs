// Area: links that set up an area (js/link.js, and initArea in the tracker).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { load, memoryStorage, plain } from '../helpers/load.mjs';

const { parseLink } = load(['js/link.js'], { URLSearchParams });
const { create } = createRequire(import.meta.url)('../../app/js/learn2learn.js');
const parse = (hash) => plain(parseLink(hash));

const named = (...titles) => titles.map((title) => ({ title, task: false, fill: 0 }));
const tasks = (...titles) => titles.map((title) => ({ title, task: true, fill: 0 }));

test('reads the area, its colour, type and activities', () => {
  assert.deepEqual(parse('#area=Music&color=Teal&type=timed&activity=Piano&fill=20&activity=Sight%20reading&activity=Ear+training&fill=abc'),
    { area: 'Music', color: 5, activities: [{ title: 'Piano', task: false, fill: 20 }, ...named('Sight reading', 'Ear training')] });
  assert.deepEqual(parse('#area=A&type=Tasks&activity=x&fill=20').activities, tasks('x'));   // an older link
  assert.deepEqual(parse('#area=A&task=x&fill=20&activity=y').activities, [...tasks('x'), ...named('y')]);
});

test('no area, no set-up; unknown colours and empty or repeated activities are left out', () => {
  for (const hash of ['', '#', '#type=timed&activity=Piano', '#area=%20&type=timed', '#area=A', '#area=A&type=other&activity=x', '#section']) assert.equal(parse(hash), null, hash);
  assert.deepEqual(parse('#area=A&type=timed&color=constructor&fill=9&activity=&fill=30&activity=x&activity=X&fill=40'), { area: 'A', color: 0, activities: named('x') });
});

test('limits what a link can add', () => {
  const many = Array.from({ length: 250 }, (_, i) => `activity=${i}`).join('&');
  const set = parse(`#area=${'a'.repeat(200)}&type=timed&${many}`);
  assert.equal(set.area.length, 80);
  assert.equal(set.activities.length, 200);
});

test('initArea makes the area, then only adds the activities it misses', () => {
  const storage = memoryStorage();
  const core = create({ storage });
  const set = { area: 'Music', color: 5, activities: [{ title: 'Piano', fill: 20 }, { title: 'Scales', fill: 0 }] };
  const id = core.initArea(set).area;
  const titles = () => core.list(id).map((c) => c.title).sort();
  assert.deepEqual(titles(), ['Piano', 'Scales']);
  core.remove(core.list(id).find((c) => c.title === 'Scales').id);
  const again = { area: 'music', color: 1, activities: [{ title: 'PIANO', fill: 60 }, { title: 'Scales', fill: 0 }, { title: 'Ear', fill: 30 }] };
  assert.equal(core.initArea(again).area, id);
  assert.deepEqual(titles(), ['Ear', 'Piano', 'Scales']);
  assert.equal(core.getFill(core.list(id).find((c) => c.title === 'Piano').id), 20);
  assert.equal(core.areas()[0].color, 5);
});

test('a link adds tasks and timed activities to the same area', () => {
  const core = create({ storage: memoryStorage() });
  const id = core.initArea({ area: 'Home', color: 0, activities: tasks('Dishes') }).area;
  assert.equal(core.initArea({ area: 'Home', color: 2, activities: named('Piano') }).area, id);
  assert.deepEqual(core.list(id).map((c) => [c.title, c.task]).sort(), [['Dishes', true], ['Piano', false]]);
});

test('the link of an area sets up the same area elsewhere', () => {
  const { areaLink } = load(['js/link.js'], { URLSearchParams });
  const core = create({ storage: memoryStorage() });
  const id = core.initArea({ area: 'Home & garden', color: 4, activities: [...tasks('Dishes', 'Water #1 + 2'), ...named('Été')] }).area;
  const set = core.describeArea(id);
  const url = areaLink('https://example.org/app/', set);
  assert.ok(url.startsWith('https://example.org/app/#area='));
  assert.deepEqual(parse(new URL(url).hash), set);
  assert.equal(core.describeArea('none'), null);
});

test('the link of an empty area still sets it up', () => {
  const { areaLink } = load(['js/link.js'], { URLSearchParams });
  const from = create({ storage: memoryStorage() });
  const set = from.describeArea(from.addArea('Later', 3));
  const parsed = parse(new URL(areaLink('https://example.org/', set)).hash);
  assert.deepEqual(parsed, set);
  const to = create({ storage: memoryStorage() });
  to.initArea(parsed);
  assert.deepEqual(to.areas().map((a) => [a.name, a.color]), [['Later', 3]]);
});

test('the link of a timed area carries the minutes that fill each bar', () => {
  const { areaLink } = load(['js/link.js'], { URLSearchParams });
  const from = create({ storage: memoryStorage() });
  from.setFill(30);
  const id = from.initArea({ area: 'Music', color: 0, activities: [{ title: 'Piano', fill: 20 }, { title: 'Scales', fill: 500 }] }).area;
  const set = parse(new URL(areaLink('https://example.org/', from.describeArea(id))).hash);
  assert.deepEqual(set.activities.map(({ title, fill }) => ({ title, fill })), [{ title: 'Piano', fill: 20 }, { title: 'Scales', fill: 30 }]);
  const to = create({ storage: memoryStorage() });   // its general minutes are 10
  const there = to.initArea(set).area;
  assert.deepEqual(to.list(there).map((c) => to.getFill(c.id)).sort(), [20, 30]);
});
