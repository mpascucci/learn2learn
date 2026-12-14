// Loads classic browser scripts (the app has no modules) into a sandbox with minimal browser stubs, and returns
// its global object, so tests can call what the scripts define (window.STORE, I18N, t, …).
// Only for logic: anything that needs real layout, rendering, audio or user gestures is checked by hand.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const APP_DIR = path.resolve(import.meta.dirname, '../../app');

// Objects made inside the sandbox come from another realm: deepStrictEqual rejects them against plain literals.
// Compare plain(value) instead (JSON round-trip: data only).
export const plain = (v) => (v === undefined ? v : JSON.parse(JSON.stringify(v)));

export function memoryStorage(init = {}) {
  const m = new Map(Object.entries(init));
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => { m.set(k, String(v)); },
    removeItem: (k) => { m.delete(k); },
    clear: () => m.clear(),
    get length() { return m.size; },
    dump: () => Object.fromEntries(m),
  };
}

// load(['js/storage.js'], {localStorage, navigator, extra globals…}) -> the sandbox's window
export function load(files, globals = {}) {
  const listeners = {};
  const doc = {
    documentElement: { lang: 'en', dataset: {}, classList: { add() {}, remove() {}, toggle() {} } },
    querySelectorAll: () => [],
    querySelector: () => null,
    getElementById: () => null,
    addEventListener() {},
    readyState: 'complete',
  };
  const win = {
    document: doc,
    localStorage: memoryStorage(),
    navigator: { languages: ['en-US'], language: 'en-US' },
    location: { origin: 'http://localhost', href: 'http://localhost/', protocol: 'http:' },
    Intl, console, setTimeout, clearTimeout, URL,
    matchMedia: () => ({ matches: false, addEventListener() {} }),
    addEventListener: (type, fn) => { (listeners[type] ||= []).push(fn); },
    dispatchEvent: (ev) => { for (const fn of listeners[ev.type] || []) fn(ev); return true; },
    Event: class { constructor(type) { this.type = type; } },
    ...globals,
  };
  win.window = win.self = win.globalThis = win;
  win.parent = win;
  // Simulates a `storage` event from another tab: fire(win, {key, newValue}).
  win.__fire = (type, ev) => { for (const fn of listeners[type] || []) fn({ type, ...ev }); };
  const ctx = vm.createContext(win);
  for (const f of files) vm.runInContext(fs.readFileSync(path.join(APP_DIR, f), 'utf8'), ctx, { filename: f });
  return win;
}
