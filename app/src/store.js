// Ticks, bookmarks and settings. Kept in this browser only; every access is guarded because some phones block storage for opened files.
const KEY = 'pyq3d', other = { done: new Set(), saved: new Set() };   // other: ticks this file has no question for, kept so that a one-year file never deletes the other years'
export const store = { done: new Set(), saved: new Set(), theme: '', lite: null, kept: true };
const pack = () => ({ app: KEY, v: 1, done: [...store.done, ...other.done], saved: [...store.saved, ...other.saved], theme: store.theme, lite: store.lite });
export function load(known) {
  try { const o = JSON.parse(localStorage.getItem(KEY) || '{}'); read(o, known); for (const k in other) if (Array.isArray(o[k])) for (const id of o[k]) if (!known.has(id)) other[k].add(id); localStorage.setItem(KEY + '-test', '1'); localStorage.removeItem(KEY + '-test'); } catch { store.kept = false; }
}
export function save() { try { localStorage.setItem(KEY, JSON.stringify(pack())); store.kept = true; } catch { store.kept = false; } return store.kept; }
function read(o, known) {
  for (const k of ['done', 'saved']) if (Array.isArray(o[k])) for (const id of o[k]) if (known.has(id)) store[k].add(id);
  if (['dark', 'light'].includes(o.theme)) store.theme = o.theme; if ([true, false].includes(o.lite)) store.lite = o.lite;
}
export const backup = () => JSON.stringify({ ...pack(), date: new Date().toISOString() });
/** Adds a backup to what is here, so that a restore can never delete a tick. Returns how many were new. */
export function restore(text, known) {
  const o = JSON.parse(text); if (o?.app !== KEY || !Array.isArray(o.done) || !Array.isArray(o.saved)) throw new Error('not a backup');
  const d = store.done.size, s = store.saved.size; read({ done: o.done, saved: o.saved }, known); save(); return [store.done.size - d, store.saved.size - s];
}
