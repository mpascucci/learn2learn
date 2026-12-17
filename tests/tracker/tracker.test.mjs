// Area: the tracker's calculations (create() in app/js/learn2learn.js), with its own clock and storage.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { memoryStorage } from '../helpers/load.mjs';

const { create, dayOf } = createRequire(import.meta.url)('../../app/js/learn2learn.js');
const MIN = 60e3, DAY = 864e5;

// A tracker with a clock moved by hand, starting at a made-up local noon.
function setup(storage = memoryStorage()) {
  const clock = { t: new Date(2030, 0, 10, 12).getTime() };
  const core = create({ now: () => clock.t, storage });
  // Practise `ids` for `ms`, the host calling about twice a minute.
  const practise = (ids, ms) => {
    core.setActive(ids);
    for (let left = ms; left > 0; left -= 30e3) { clock.t += Math.min(left, 30e3); core.setActive(ids); }
  };
  const card = (id) => core.list().find((c) => c.id === id);
  return { clock, core, practise, card, storage };
}
const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} != ${expected}`);

test('a practice day starts at 4 in the morning', () => {
  assert.equal(dayOf(new Date(2030, 0, 10, 3, 59).getTime()), '2030-1-9');
  assert.equal(dayOf(new Date(2030, 0, 10, 4, 0).getTime()), '2030-1-10');
});

test('a session counts from one minute on, and then all of it', () => {
  const { core, practise, card } = setup();
  practise(['a'], 30e3);
  assert.equal(card('a'), undefined);
  practise(['a'], 30e3);
  assert.equal(card('a').total, MIN);
  core.setActive([]);
});

test('a pause of up to a minute resumes the session', () => {
  const { clock, core, practise, card } = setup();
  practise(['a'], 30e3);
  core.setActive([]);
  clock.t += 30e3;
  practise(['a'], 30e3);
  assert.equal(card('a').total, MIN);
});

test('a long silence of the host is not practice', () => {
  const { clock, core, practise, card } = setup();
  practise(['a'], 2 * MIN);
  clock.t += 10 * MIN;
  core.setActive(['a']);
  assert.equal(card('a').total, 2 * MIN);
});

test('ten minutes fill the bar, which empties more slowly after each further day', () => {
  const { clock, core, card } = setup();
  const id = core.addManual('Piano');
  core.record(id, 10);
  close(card(id).level, 1);
  clock.t += DAY;
  close(card(id).level, Math.exp(-1));
  core.record(id, 10);
  clock.t += DAY;
  close(card(id).level, Math.exp(-1 / (1 + 4 * Math.exp(-1) * (1 - Math.exp(-1)))));
});

test('the minutes that fill a bar: bounded, general or per activity', () => {
  const { core, card } = setup();
  const a = core.addManual('A'), b = core.addManual('B');
  core.setFill(20);
  core.setFill(40, b);
  core.setFill(1);
  core.setFill(500, b);
  assert.equal(core.getFill(a), 20);
  assert.equal(core.getFill(b), 40);
  core.record(a, 10);
  core.record(b, 10);
  close(card(a).level, 0.5);
  close(card(b).level, 0.25);
  core.setFill(20, b);
  core.setFill(30);
  assert.equal(core.getFill(b), 30);
});

test('activities at the same time: each has its whole time, the total counts it once', () => {
  const { core, practise, card } = setup();
  practise(['a', 'b'], 5 * MIN);
  assert.equal(card('a').total, 5 * MIN);
  assert.equal(card('b').total, 5 * MIN);
  assert.equal(core.total(), 5 * MIN);
  assert.equal(core.history(undefined, 1)[0].ms, 5 * MIN);
});

test('a timed activity survives the screen being off, up to an hour', () => {
  const { clock, core, card } = setup();
  const id = core.addManual('Run');
  core.toggle(id);
  clock.t += 30 * MIN;
  core.toggle(id);
  assert.equal(card(id).total, 30 * MIN);
  assert.equal(core.timing(), false);
});

test('saved history is read back, and a removed activity is gone', () => {
  const { core, storage } = setup();
  const id = core.addManual('Chess');
  core.record(id, 5);
  core.setFill(30);
  const again = setup(storage).core;
  assert.equal(again.list()[0].total, 5 * MIN);
  assert.equal(again.getFill(), 30);
  again.remove(id);
  assert.deepEqual(setup(storage).core.list(), []);
});

test('data saved before the history was kept is completed', () => {
  const { clock } = setup();
  const old = { a: { level: 0.5, at: clock.t, day: '2030-1-10', ms: 5 * MIN, days: 1 } };
  const { core, card } = setup(memoryStorage({ 'l2l-app:items': JSON.stringify(old) }));
  assert.equal(card('a').total, 5 * MIN);
  assert.equal(core.history('a', 1)[0].ms, 5 * MIN);
  close(core.history('a', 1)[0].level, 0.5);
});

test('corrupted or refused storage does not stop the tracker', () => {
  const broken = { getItem() { throw new Error('denied'); }, setItem() { throw new Error('quota'); } };
  for (const storage of [broken, memoryStorage({ 'l2l-app:items': '{oops' }), null]) {
    const core = create({ storage });
    assert.ok(core.addManual('x'));
    assert.equal(core.list().length, 1);
  }
});

test('at first open there are no activities', () => {
  const { core, storage } = setup();
  assert.deepEqual(core.list(), []);
  assert.equal(core.total(), 0);
  assert.deepEqual(storage.dump(), {});
});

test('areas filter the activities, and count what they share once', () => {
  const { core, practise } = setup();
  const music = core.addArea(' Music ');
  assert.equal(core.addArea('music'), music);
  assert.equal(core.addArea('  '), null);
  practise(['a', 'b', 'c'], 5 * MIN);
  core.setArea('a', music);
  core.setArea('b', music);
  core.setArea('c', 'no such area');
  assert.deepEqual(core.list(music).map((c) => c.id).sort(), ['a', 'b']);
  assert.equal(core.list().length, 3);
  assert.equal(core.total(music), 5 * MIN);
  assert.equal(core.history(null, 1, music)[0].ms, 5 * MIN);
});

test('areas are saved, renamed and deleted; a deleted one takes its activities', () => {
  const { core, storage } = setup();
  const area = core.addArea('Sport');
  const id = core.addManual('Run', area);
  core.renameArea(area, 'Outdoors');
  const again = setup(storage).core;
  assert.deepEqual(again.areas(), [{ id: area, name: 'Outdoors' }]);
  assert.equal(again.list(area)[0].id, id);
  const other = again.addManual('Read');
  again.removeArea(area);
  assert.deepEqual(again.areas(), []);
  assert.deepEqual(setup(storage).core.list().map((c) => c.id), [other]);
});

test('the activities of an area share its colour, one of ten, or none', () => {
  const { core, storage } = setup();
  for (const [given, kept] of [[3, 3], [10, 10], [0, 0], [11, 0], [1.5, 0], ['2', 0]]) {
    const area = core.addArea(`Area ${given}`, given);
    const ids = [core.addManual('x', area), core.addManual('y', area)];
    const cards = setup(storage).core.list(area);
    assert.deepEqual(cards.map((c) => c.color), ids.map(() => kept), `${given}`);
  }
  const loose = core.addManual('z');
  assert.equal(core.list().find((c) => c.id === loose).color, 0);
});

test('in the history of everything, a day has the colour of the area practised longest', () => {
  const { core } = setup();
  const music = core.addArea('Music', 1), sport = core.addArea('Sport', 4);
  const a = core.addManual('a', music), b = core.addManual('b', sport), c = core.addManual('c', sport);
  const color = (...args) => core.history(...args)[0].color;
  core.record(a, 30);
  core.record(b, 20);
  assert.equal(color(null, 1), 1);
  core.record(c, 20);   // two activities of an area add up
  assert.equal(color(null, 1), 4);
  core.record(core.addManual('loose'), 60);
  assert.equal(color(null, 1), 0);
  assert.equal(color(null, 1, sport), 0);
  assert.equal(color(a, 1), 0);
});

test("an area's colour can be changed, and is saved", () => {
  const { core, storage } = setup();
  const area = core.addArea('Music', 1);
  core.addManual('Piano', area);
  core.setAreaColor(area, 5);
  core.setAreaColor(area, 99);
  assert.equal(setup(storage).core.list()[0].color, 5);
});

test('a task is ticked, not timed: the bar is full, no time is counted', () => {
  const { clock, core, card } = setup();
  const area = core.addArea('Home', 1), id = core.addManual('Dishes', area, true);
  core.record(id, 10);
  core.toggle(id);
  assert.equal(core.timing(), false);
  assert.equal(card(id).task, true);
  close(card(id).level, 0);
  core.tick(id);
  close(card(id).level, 1);
  clock.t += DAY;
  core.tick(id);
  close(card(id).level, 1);
  assert.equal(card(id).days, 2);
  assert.equal(card(id).total, 0);
  const timed = core.addManual('Piano', area);
  core.tick(timed);
  close(card(timed).level, 0);
});

test('the score of a practised day: the bars of all activities over their number', () => {
  const { clock, core } = setup();
  const area = core.addArea('Home', 1);
  const a = core.addManual('a', area, true);
  core.addManual('b', area, true);
  const c = core.addManual('c', area);
  const share = (of) => core.history(null, 1, of)[0].share;
  assert.equal(share(area), undefined);   // nothing practised
  core.tick(a);
  close(share(area), 1 / 3);   // those not started count as empty
  core.record(c, 5);
  close(share(area), 0.5);
  close(share(), 0.5);
  clock.t += DAY;
  assert.equal(share(area), undefined);
  core.addManual('d', area);
  close(core.history(null, 2, area)[0].share, 0.5);   // an activity added later does not change the past
});

test('any activity can move to any area', () => {
  const { core, card } = setup();
  const id = core.addManual('Run'), home = core.addArea('Home'), sport = core.addArea('Sport', 3);
  core.addManual('Dishes', home, true);
  core.setArea(id, home);
  assert.equal(card(id).area, home);
  core.setArea(id, sport);
  assert.equal(card(id).color, 3);
});

test('areas saved with a type: their activities are tasks or timed', () => {
  const storage = memoryStorage();
  storage.setItem('l2l-app:areas', JSON.stringify([{ id: 'area:1', name: 'Home', type: 'tasks' }]));
  storage.setItem('l2l-app:items', JSON.stringify({ 'manual:1': { title: 'Dishes', area: 'area:1', level: 0, at: 0, day: '', ms: 0, days: 0, total: 0, log: {}, by: {}, totals: {}, marks: [] } }));
  const { core, card } = setup(storage);
  assert.equal(card('manual:1').task, true);
  assert.equal(core.areas()[0].type, undefined);
  assert.equal(setup(storage).card('manual:1').task, true);   // saved so
});

test('a further day slows forgetting most when about half of the bar is left', () => {
  // A day of full practice, then another one `wait` later: the bar a day after that.
  const after = (wait) => {
    const { clock, core, card } = setup();
    const id = core.addManual('x');
    core.record(id, 10);
    clock.t += wait;
    core.record(id, 10);
    clock.t += DAY;
    return card(id).level;
  };
  const strength = (wait) => -1 / Math.log(after(wait));
  close(strength(Math.LN2 * DAY), 2);   // half left: a whole step
  assert.ok(strength(DAY / 10) < 1.4);   // still nearly full
  assert.ok(strength(30 * DAY) < 1.001);   // forgotten
});

test('starting over empties the bar, keeps the history and forgets as on the first day', () => {
  const { clock, core, card } = setup();
  const id = core.addManual('x');
  for (let d = 0; d < 3; d++) { core.record(id, 20); clock.t += DAY; }
  for (const practisedToday of [true, false]) {
    if (practisedToday) core.record(id, 20);
    const { total } = card(id);
    core.restart(id);
    close(card(id).level, 0);
    assert.equal(card(id).total, total);
    core.record(id, 20);
    clock.t += DAY;
    close(card(id).level, Math.exp(-1));
  }
});
