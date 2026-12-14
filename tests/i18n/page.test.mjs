// Area: translations. Every text of the page and of the cards exists in every language, with the same placeholders.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { load } from '../helpers/load.mjs';

const APP = path.resolve(import.meta.dirname, '../../app');
const read = (f) => fs.readFileSync(path.join(APP, f), 'utf8');
const dict = {};
for (const f of ['strings.js', 'install.strings.js', 'share.strings.js', 'credits.strings.js']) {
  load([f], { I18N: { add: (d) => { for (const l in d) dict[l] = { ...dict[l], ...d[l] }; } } });
}
const LANGS = load(['js/i18n.js']).I18N.LANGS;
const holes = (s) => (s.match(/\{\w+\}/g) ?? []).sort();

test('every text of the cards (TEXT in learn2learn.js) is translated, placeholders included', () => {
  const block = read('js/learn2learn.js').match(/const TEXT = \{([\s\S]*?)\};\n/)[1];
  const text = Object.fromEntries([...block.matchAll(/(\w+): '((?:[^'\\]|\\.)*)'/g)].map((m) => [m[1], m[2]]));
  assert.ok(Object.keys(text).length > 20);
  for (const l of LANGS) {
    for (const [key, english] of Object.entries(text)) {
      const s = dict[l]?.[`l2l.${key}`];
      assert.ok(s, `'${l}' is missing l2l.${key}`);
      assert.deepEqual(holes(s), holes(english), `'${l}' l2l.${key}: placeholders differ`);
    }
  }
});

test('every data-i18n key of index.html is translated', () => {
  const html = read('index.html');
  const keys = [...html.matchAll(/data-i18n="([^"]+)"/g)].map((m) => m[1])
    .concat([...html.matchAll(/data-i18n-attr="[\w-]+:([^"\s]+)"/g)].map((m) => m[1]));
  for (const l of LANGS.filter((l) => l !== 'en')) {
    assert.deepEqual(keys.filter((k) => !dict[l][k]), [], `'${l}'`);
  }
});
