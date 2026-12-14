// Area: translations (js/i18n.js and every strings file). Run alone: node --test "tests/i18n/**/*.test.mjs"
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { load, memoryStorage } from '../helpers/load.mjs';

const APP = path.resolve(import.meta.dirname, '../../app');

test('detects the first supported browser language, falling back to English', () => {
  assert.equal(load(['js/i18n.js'], { navigator: { languages: ['xx', 'fr-CA'] } }).I18N.lang, 'fr');
  assert.equal(load(['js/i18n.js'], { navigator: { languages: ['xx'] } }).I18N.lang, 'en');
});

test('a stored choice wins over the browser language', () => {
  const ls = memoryStorage();
  load(['js/i18n.js'], { localStorage: ls, navigator: { languages: ['fr'] } }).I18N.set('de', true);
  assert.equal(load(['js/i18n.js'], { localStorage: ls, navigator: { languages: ['fr'] } }).I18N.lang, 'de');
});

test('t(): placeholders, plurals, fallback to English, then to the key', () => {
  const w = load(['js/i18n.js'], { navigator: { languages: ['it'] } });
  w.I18N.add({ en: { hi: 'Hi {name}', n: { one: '{n} item', other: '{n} items' }, only: 'Only EN' }, it: { hi: 'Ciao {name}' } });
  assert.equal(w.t('hi', { name: 'Ada' }), 'Ciao Ada');
  assert.equal(w.t('only'), 'Only EN');
  assert.equal(w.t('missing'), 'missing');
  w.I18N.set('en');
  assert.equal(w.t('n', { n: 1 }), '1 item');
  assert.equal(w.t('n', { n: 3 }), '3 items');
});

// Every key used in a non-English block exists in all the other languages (a text identical to English may be
// left out, so this only flags keys present in some translations and missing in others).
test('every strings file translates the same keys in every language', () => {
  const files = [];
  const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p); else if (/(^|\.)strings\.js$/.test(e.name)) files.push(path.relative(APP, p));
  } };
  walk(APP);
  assert.ok(files.length > 0);
  for (const f of files) {
    let dict;
    load([f], { I18N: { add: (d) => { dict = d; } } });
    const langs = Object.keys(dict).filter((l) => l !== 'en');
    const all = new Set(langs.flatMap((l) => Object.keys(dict[l])));
    for (const l of langs) {
      const missing = [...all].filter((k) => !(k in dict[l]));
      assert.deepEqual(missing, [], `${f}: '${l}' is missing ${missing.join(', ')}`);
    }
  }
});
