// Keadaan halaman dan turunannya. Komponen membaca dari sini dan memanggil update().
import { PAIRS, compare, flagsOf } from "./calc.js";

export const state = {
  data: null,
  pair: 0,        // indeks PAIRS
  kw: 0,          // kode kanwil, 0 = semua
  kl: "",         // kelas kantor, "" = semua
  j0x: true,      // sertakan kode J0X
  q: "",          // pencarian tabel kantor
  flag: "",       // tanda yang difilter di tabel kantor
  kwFrom: 0,      // kolom rasio tabel kanwil: dari periode
  kwTo: 2,        // sampai periode
  kwShow: "",     // filter baris tabel kanwil (lihat KW_SHOW di ui/kanwil.js)
  sortKw: { key: "dpp", dir: "desc" },
  sortKc: { key: "dg", dir: "desc" },
  page: 0,
};

const subs = [];
export const subscribe = (fn) => subs.push(fn);

export function update(patch) {
  Object.assign(state, patch);
  if (!("page" in patch)) state.page = 0;
  subs.forEach((fn) => fn(state, Object.keys(patch)));
}

export const pair = () => PAIRS[state.pair];

/** Kantor setelah filter kelas dan J0X (dipakai tabel dan grafik kanwil). */
export function baseRows() {
  return state.data.kantor.filter((k) =>
    (state.j0x || k.k !== "J0X") && (!state.kl || k.kl === state.kl));
}

/** Kantor setelah semua filter halaman (kanwil, kelas, J0X). */
export function scopeRows() {
  return baseRows().filter((k) => !state.kw || k.w === state.kw);
}

/** Kantor dalam cakupan, dengan metrik perbandingan dan tanda. */
export function scopeMetrics() {
  const { a, b } = pair();
  return scopeRows().map((k) => {
    const m = compare(k, a, b);
    return { k, ...m, flags: flagsOf(m) };
  });
}

export const kanwilName = (kode) =>
  state.data.kanwil.find((w) => w.kode === kode)?.nama ?? String(kode);

/** Teks cakupan filter untuk keterangan di bawah bar filter. */
export function scopeLabel() {
  const parts = [state.kw ? `Kanwil ${kanwilName(state.kw)}` : "Semua kanwil"];
  parts.push(state.kl || "semua kelas kantor");
  if (!state.j0x) parts.push("tanpa J0X");
  return parts.join(", ");
}
