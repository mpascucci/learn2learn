// Local settings: namespaced, versioned localStorage keys that never throw.
// - Keys are 'learn2learn:<name>'. Put a version in the name ('settings:v1') and bump it when the shape changes
//   incompatibly; prefer migrating old values in the validator, so users keep their settings.
// - localStorage can be missing or throw (private mode, blocked storage, quota): every access is in try/catch
//   and the app must work without it.
// - Always validate and clamp what you read: it may come from an older version or be edited by hand.
// - Other tabs and same-origin iframes see changes through the `storage` event: STORE.watch().
// (js/i18n.js and the theme module use localStorage directly, because they run before this file.)
(() => {
  const PREFIX = 'learn2learn:';
  const key = (name) => PREFIX + name;

  // get('settings:v1', defaults, validate): validate(value) returns the cleaned value, or undefined to reject it.
  function get(name, fallback, validate = (v) => v) {
    try {
      const raw = localStorage.getItem(key(name));
      if (raw == null) return fallback;
      const v = validate(JSON.parse(raw));
      return v === undefined ? fallback : v;
    } catch { return fallback; }
  }
  function set(name, value) {
    try { localStorage.setItem(key(name), JSON.stringify(value)); return true; } catch { return false; }
  }
  function remove(name) { try { localStorage.removeItem(key(name)); } catch {} }
  // Called when another tab or iframe changes the key (not for this document's own writes).
  function watch(name, fn) {
    addEventListener('storage', (e) => { if (e.key === key(name)) fn(e.newValue == null ? undefined : get(name)); });
  }

  // Helpers for validators.
  const clamp = (v, lo, hi, dflt) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : dflt);
  const oneOf = (v, list, dflt) => (list.includes(v) ? v : dflt);

  window.STORE = { key, get, set, remove, watch, clamp, oneOf };
})();
