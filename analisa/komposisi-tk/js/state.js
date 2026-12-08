// Keadaan halaman dan turunannya. Komponen membaca dari sini dan memanggil update().
import { total, ringkas } from "./calc.js";

export const state = {
  data: null,
  per: 0,        // indeks periode yang dilihat (diisi periode terakhir saat data dimuat)
  banding: 0,    // indeks periode pembanding untuk pertumbuhan
  kw: 0,         // kode kanwil, 0 = semua
  kl: "",        // kelas kantor, "" = semua
  prog: "jkk",   // program untuk komposisi segmen dan skala
  satuan: "pct", // tabel: "pct" porsi atau "org" orang
  q: "",
  sortKw: { key: "jkk", dir: "desc" },
  sortKc: { key: "jkk", dir: "desc" },
  page: 0,
};

const subs = [];
export const subscribe = (fn) => subs.push(fn);

export function update(patch) {
  Object.assign(state, patch);
  if (!("page" in patch)) state.page = 0;
  subs.forEach((fn) => fn(state, Object.keys(patch)));
}

/** Kantor setelah filter kelas (dipakai tabel kanwil). */
export const baseRows = () => state.data.kantor.filter((k) => !state.kl || k.kl === state.kl);

/** Kantor setelah semua filter halaman. */
export const scopeRows = () => baseRows().filter((k) => !state.kw || k.w === state.kw);

/** Total cakupan per periode, sudah diringkas. */
export const scopeSeries = () => total(scopeRows(), state.data.periode.length).map(ringkas);

export const kanwilName = (kode) => state.data.kanwil.find((w) => w.kode === kode)?.nama ?? String(kode);

export const perLabel = (i = state.per) => state.data.periode[i].label;

export function scopeLabel() {
  return [state.kw ? `Kanwil ${kanwilName(state.kw)}` : "Semua kanwil", state.kl || "semua kelas kantor"].join(", ");
}
