// Format angka dan teks untuk tampilan. Fungsi murni, tanpa DOM.
import { MONTHS } from "./config.js";

/** Tanda * untuk angka yang memakai asumsi (lihat kunci `asumsi`). */
export const star = (cell) => (cell.asumsi ? "*" : "");

export const nf = (v, digits = 0) =>
  v.toLocaleString("id-ID", { minimumFractionDigits: digits, maximumFractionDigits: digits });

const ENTITIES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
export const esc = (s) => String(s).replace(/[&<>"']/g, (m) => ENTITIES[m]);

/** Satu desimal untuk persen pecahan, nol desimal untuk bilangan bulat. */
export const decimals = (v) => (v % 1 ? 1 : 0);

export const isRupiah = (ind) => ind.satuan === "rupiah";
export const isPercent = (ind) => ind.satuan === "persen";

/** Kata satuan di bawah angka besar; kosong untuk rupiah dan persen. */
export const unitWord = (ind) => (isRupiah(ind) || isPercent(ind) ? "" : ind.satuan);

/** Angka ringkas untuk semua tampilan dasbor (kartu, grafik, donat, tabel), misalnya "Rp68,25 T" atau "69,31 juta". */
export function short(ind, v) {
  if (v == null) return "Tidak ada data";
  if (isRupiah(ind)) return v < 1e12 ? `Rp${nf(v / 1e9)} M` : `Rp${nf(v / 1e12, 2)} T`;
  if (isPercent(ind)) return `${nf(v, decimals(v))}%`;
  return v >= 1e6 ? `${nf(v / 1e6, 2)} juta` : nf(v);
}

/** Angka lengkap tanpa singkatan, untuk pop up, keterangan arahkan kursor, dan CSV. */
export function full(ind, v) {
  if (isRupiah(ind)) return `Rp${nf(v)}`;
  if (isPercent(ind)) return `${nf(v, decimals(v))}%`;
  return nf(v);
}

/** Angka lengkap untuk rincian (komponen persen ditulis sebagai angka biasa). */
export const plain = (ind, v) => (isRupiah(ind) ? `Rp${nf(v)}` : nf(v));

/** "2025-12-31" menjadi "31 Desember 2025". */
export function longDate(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

/** "2026-06-30" menjadi "30/06/2026"; dengan yy=true menjadi "30/06/26". */
export function slashDate(iso, yy = false) {
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${yy ? y.slice(2) : y}`;
}
