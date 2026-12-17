// Area: combining histories (js/merge.js, with exportData / importData of the tracker) and updates by link.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { memoryStorage } from '../helpers/load.mjs';

const { create } = createRequire(import.meta.url)('../../app/js/learn2learn.js');
const MIN = 60e3, DAY = 864e5;
const clock = { t: new Date(2030, 0, 10, 12).getTime() };
const later = (ms = MIN) => { clock.t += ms; };
function device() {
  const storage = memoryStorage();
  const open = () => create({ now: () => clock.t, storage });
  return { core: open(), open };
}
const send = (from, to, mode) => to.core.importData(JSON.parse(JSON.stringify(from.core.exportData())), mode);
const titles = (d) => d.core.list().map((c) => c.title).sort();
const card = (d, id) => d.core.list().find((c) => c.id === id);
const comparable = (d) => { const { exported, ...state } = d.core.exportData(); return state; };

test('practice on two devices adds up, and importing again changes nothing', () => {
  const phone = device(), laptop = device();
  const id = phone.core.addManual('Piano');
  phone.core.record(id, 5);
  send(phone, laptop);
  later();
  phone.core.record(id, 10);
  laptop.core.record(id, 5);
  send(phone, laptop);
  assert.equal(card(laptop, id).total, 20 * MIN);
  send(laptop, phone);
  assert.equal(card(phone, id).total, 20 * MIN);
  const before = comparable(phone);
  const again = send(laptop, phone);
  assert.deepEqual(again.summary.activities, { added: 0, updated: 0, deleted: 0 });
  assert.deepEqual(comparable(phone), before);
  assert.deepEqual(comparable(laptop), before);
  assert.equal(phone.open().list()[0].total, 20 * MIN);   // saved
});

test('a side with the whole history keeps its bar; two halves are worked out again', () => {
  const phone = device(), laptop = device();
  const id = phone.core.addManual('Piano');
  send(phone, laptop);
  phone.core.record(id, 4);
  send(phone, laptop);
  assert.equal(card(laptop, id).level, card(phone, id).level);
  phone.core.record(id, 2);
  laptop.core.record(id, 3);
  send(phone, laptop);
  assert.ok(Math.abs(card(laptop, id).level - 0.9) < 1e-9);
  assert.equal(card(laptop, id).days, 1);
});

test('same name in areas of the same name: one activity, the same id on both', () => {
  const phone = device(), laptop = device();
  for (const d of [phone, laptop]) {
    later();
    d.core.record(d.core.addManual('Scales', d.core.addArea('Music')), 5);
  }
  send(phone, laptop);
  send(laptop, phone);
  assert.equal(laptop.core.areas().length, 1);
  assert.deepEqual(titles(laptop), ['Scales']);
  assert.equal(laptop.core.list()[0].total, 10 * MIN);
  assert.deepEqual(comparable(phone), comparable(laptop));
});

test('a deletion travels, unless the activity was practised after it', () => {
  const phone = device(), laptop = device();
  const gone = phone.core.addManual('Gone'), back = phone.core.addManual('Back');
  send(phone, laptop);
  later();
  phone.core.remove(gone);
  phone.core.remove(back);
  later();
  laptop.core.record(back, 5);
  assert.equal(send(phone, laptop).summary.activities.deleted, 1);
  assert.deepEqual(titles(laptop), ['Back']);
  send(laptop, phone);
  assert.deepEqual(titles(phone), ['Back']);
});

test('a deleted area goes with its activities, but stays for one practised since', () => {
  const phone = device(), laptop = device();
  const area = phone.core.addArea('Sport');
  const run = phone.core.addManual('Run', area);
  phone.core.addManual('Swim', area);
  send(phone, laptop);
  later();
  phone.core.removeArea(area);
  later();
  laptop.core.record(run, 5);
  send(phone, laptop);
  assert.deepEqual(titles(laptop), ['Run']);
  assert.deepEqual(laptop.core.areas().map((a) => a.name), ['Sport']);
});

test('the latest change of a name, a colour or the minutes wins', () => {
  const phone = device(), laptop = device();
  const area = phone.core.addArea('Music', 1);
  const id = phone.core.addManual('Piano', area);
  send(phone, laptop);
  later();
  phone.core.rename(id, 'Old name');
  later();
  laptop.core.rename(id, 'New name');
  laptop.core.setAreaColor(area, 5);
  laptop.core.setFill(30, id);
  send(laptop, phone);
  send(phone, laptop);
  assert.deepEqual([card(phone, id).title, card(phone, id).color, phone.core.getFill(id)], ['New name', 5, 30]);
  assert.deepEqual(comparable(phone), comparable(laptop));
});

test('replace brings back what was deleted; practice after it still adds to the other devices', () => {
  const phone = device(), laptop = device();
  const id = phone.core.addManual('Piano');
  phone.core.record(id, 5);
  const backup = phone.core.exportData();
  later();
  phone.core.record(id, 5);
  send(phone, laptop);
  later();
  phone.core.remove(id);
  phone.core.importData(backup, 'replace');
  assert.equal(card(phone, id).total, 5 * MIN);
  later();
  phone.core.record(id, 2);
  send(phone, laptop);
  assert.equal(card(laptop, id).total, 12 * MIN);
});

test('dry run changes nothing; a file that is not an export is refused, junk in one is left out', () => {
  const phone = device(), laptop = device();
  phone.core.addManual('Piano');
  const data = phone.core.exportData();
  assert.equal(laptop.core.importData(data, 'merge', true).summary.activities.added, 1);
  assert.deepEqual(titles(laptop), []);
  for (const bad of [null, {}, { app: 'other', format: 1 }, 'text']) assert.equal(laptop.core.importData(bad), null);
  const junk = JSON.parse('{"app":"learn2learn","format":1,"items":{"__proto__":{"title":"x"},"a":7,"b":{"title":"Ok","fill":9999,"level":50,"log":{"nope":1}}},"areas":[5,{"id":1}],"deleted":[1]}');
  laptop.core.importData(junk);
  assert.deepEqual(titles(laptop), ['Ok']);
  assert.equal(laptop.core.getFill('b'), 10);   // out of bounds: left out
  assert.equal(({}).title, undefined);
});

test('a newer link updates what an older one made, but not what the student changed', () => {
  const teacher = device(), student = device();
  const area = teacher.core.addArea('Study', 1);
  const a = teacher.core.addManual('Verbs', area), b = teacher.core.addManual('Nouns', area);
  const first = teacher.core.describeArea(area);
  student.core.initArea(first);
  student.core.record(a, 5);
  student.core.rename(b, 'My nouns');
  later(DAY);
  teacher.core.rename(a, 'Irregular verbs');
  teacher.core.rename(b, 'Plurals');
  teacher.core.renameArea(area, 'Exam');
  teacher.core.setFill(20, a);
  teacher.core.addManual('Idioms', area);
  const second = teacher.core.describeArea(area);
  const plan = student.core.initArea(second, 'Timed', true);
  assert.equal(plan.existing, true);
  assert.deepEqual(plan.summary, { activities: { added: 1, updated: 1, deleted: 0 }, areas: { added: 0, updated: 1, deleted: 0 } });
  student.core.initArea(second);
  assert.deepEqual(titles(student), ['Idioms', 'Irregular verbs', 'My nouns']);
  assert.equal(student.core.areas()[0].name, 'Exam');
  assert.equal(card(student, a).total, 5 * MIN);
  assert.equal(student.core.getFill(a), 20);
  student.core.initArea(first);   // the older link again
  assert.deepEqual(titles(student), ['Idioms', 'Irregular verbs', 'My nouns']);
  later();
  teacher.core.remove(b);
  student.core.initArea(teacher.core.describeArea(area));
  assert.equal(titles(student).length, 3);   // removed by the teacher: kept
});

test('an export with a typed area merges into the area of that name, its activities as tasks', () => {
  const d = device();
  const area = d.core.addArea('Home');
  d.core.importData({ app: 'learn2learn', format: 1, areas: [{ id: 'area:old', name: 'Home', type: 'tasks' }], items: { 'manual:old': { title: 'Dishes', area: 'area:old', marks: [] } }, deleted: {} });
  assert.equal(d.core.areas().length, 1);
  assert.equal(card(d, 'manual:old').task, true);
  assert.equal(card(d, 'manual:old').area, d.core.areas()[0].id);
  assert.ok(area);
});
