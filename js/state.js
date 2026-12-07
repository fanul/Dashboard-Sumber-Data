// Satu sumber keadaan UI: model data, indikator terpilih, dan tahun terpilih.

const listeners = new Set();

export const state = {
  /** Hasil buildModel(); null sebelum data dimuat. */
  model: null,
  /** Indeks indikator terpilih di model.indikator. */
  cur: 0,
  /** Indeks periode terpilih di model.periode. */
  dy: 0,
};

/** Ubah keadaan lalu beri tahu semua pendengar beserta kunci yang berubah. */
export function update(patch) {
  const changed = Object.keys(patch).filter((k) => state[k] !== patch[k]);
  Object.assign(state, patch);
  for (const fn of listeners) fn(state, changed);
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export const currentIndicator = () => state.model.indikator[state.cur];
