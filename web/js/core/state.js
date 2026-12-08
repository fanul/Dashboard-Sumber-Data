// Keadaan halaman dan langganan perubahan, dipakai bersama oleh kedua halaman.
export const state = {};
const subs = [];

export function subscribe(fn) {
  subs.push(fn);
}

export function update(patch) {
  const changed = Object.keys(patch).filter((k) => state[k] !== patch[k]);
  Object.assign(state, patch);
  if (changed.length) subs.forEach((fn) => fn(state, changed));
}
