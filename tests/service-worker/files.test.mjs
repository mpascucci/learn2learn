// The service worker's file list (APP_FILES in app/js/files.js) must cover every file of the app, and list only files
// that exist. A file left out is not stored for offline use, and its changes never reach installed apps; a listed file
// that is missing makes the service worker's install fail.
// With the "numbered" variant (VERSION in sw.js), read FILES from sw.js instead (see the module's NOTES.md).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { load, plain } from '../helpers/load.mjs';

const APP_DIR = path.resolve(import.meta.dirname, '../../app');
const win = load(['js/files.js', 'js/sw-register.js']);   // no fetch, no serviceWorker in the sandbox: nothing runs
const FILES = plain(win.APP_FILES);

// every file under app/, relative and with forward slashes; the service worker itself and OS files are not listed
const NOT_LISTED = new Set(['sw.js', '.DS_Store']);
function walk(dir, rel = '') {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const r = rel ? `${rel}/${e.name}` : e.name;
    if (e.isDirectory()) return walk(path.join(dir, e.name), r);
    return NOT_LISTED.has(e.name) || /\.test\.m?js$/.test(e.name) ? [] : [r];
  });
}

test('every file of the app is in APP_FILES (js/files.js)', () => {
  assert.deepEqual(walk(APP_DIR).filter((f) => !FILES.includes(f)), []);
});

test('every file in APP_FILES exists', () => {
  assert.deepEqual(FILES.filter((f) => f !== './' && !fs.existsSync(path.join(APP_DIR, f))), []);
});

test('buildId: known FNV-1a values, 7 hex digits, and any change to the text changes it', () => {
  assert.equal(win.buildId(''), '811c9dc');
  assert.equal(win.buildId('a'), 'e40c292');
  assert.equal(win.buildId('foobar'), 'bf9cf96');
  assert.match(win.buildId('é€ long '.repeat(3000)), /^[0-9a-f]{7}$/);
  assert.notEqual(win.buildId('const x = 1;'), win.buildId('const x = 2;'));
});
