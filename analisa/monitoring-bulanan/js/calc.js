// Penjumlahan data per bulan menurut filter. Satu putaran atas baris data per perhitungan.
import { state } from "./state.js";
import { BLN } from "./fmt.js";

export const METRIK = [
  { kode: "tk_aktif_jkk", nama: "TK aktif JKK", satuan: "orang", jenis: "stok", ket: "Jumlah TK aktif program JKK pada bulan itu." },
  { kode: "tk_aktif_jht", nama: "TK aktif JHT", satuan: "orang", jenis: "stok", ket: "Jumlah TK aktif program JHT pada bulan itu." },
  { kode: "tk_aktif_jpn", nama: "TK aktif JP", satuan: "orang", jenis: "stok", ket: "Jumlah TK aktif program JP (kolom tk_aktif_jpn) pada bulan itu." },
  { kode: "tk_keluar_jkk", nama: "TK keluar JKK", satuan: "orang", jenis: "kum", buruk: true, ket: "Jumlah TK keluar dari JKK; di data naik sepanjang tahun lalu mulai lagi dari Januari." },
  { kode: "tk_keluar_jht", nama: "TK keluar JHT", satuan: "orang", jenis: "kum", buruk: true, ket: "Jumlah TK keluar dari JHT; pola tahunannya sama dengan TK keluar JKK." },
  { kode: "tk_keluar_jpn", nama: "TK keluar JP", satuan: "orang", jenis: "kum", buruk: true, ket: "Jumlah TK keluar dari JP; pola tahunannya sama dengan TK keluar JKK." },
  { kode: "penerimaan_iuran", nama: "Penerimaan iuran", satuan: "rupiah", jenis: "kum", ket: "Penerimaan iuran dalam rupiah; di data naik sepanjang tahun lalu mulai lagi dari Januari." },
];

export const metrik = () => METRIK.find((m) => m.kode === state.metrik);
export const tahunMulai = (i) => Number(state.data.bulan[i].slice(0, 4));
export const labelBulan = (i) => `${BLN[Number(state.data.bulan[i].slice(5)) - 1]} ${tahunMulai(i)}`;
export const semuaTahun = () => [...new Set(state.data.bulan.map((b) => Number(b.slice(0, 4))))];

const cocok = (r) => (state.seg < 0 || r[1] === state.seg) && (state.wil < 0 || r[2] === state.wil) && (state.ska < 0 || r[3] === state.ska);

/** Nilai per bulan (indeks sama dengan data.bulan) untuk indikator dan filter terpilih. */
export function perBulan() {
  const d = state.data, m = metrik(), col = 4 + d.kolom.indexOf(m.kode);
  const out = new Float64Array(d.bulan.length);
  for (const r of d.baris) if (cocok(r)) out[r[0]] += r[col];
  if (m.jenis === "kum" && state.mode === "bln") {
    const asli = Float64Array.from(out);
    d.bulan.forEach((b, i) => { if (!b.endsWith("-01") && i > 0) out[i] = asli[i] - asli[i - 1]; });
  }
  return out;
}

/** [{ y, v: [12 nilai atau null] }] urut tahun. */
export function perTahun(v) {
  const peta = new Map();
  state.data.bulan.forEach((b, i) => {
    const y = Number(b.slice(0, 4));
    if (!peta.has(y)) peta.set(y, { y, v: Array(12).fill(null) });
    peta.get(y).v[Number(b.slice(5)) - 1] = v[i];
  });
  return [...peta.values()];
}

export const bagi = (a, b) => (b ? a / b : null);

/** Warna garis per tahun: ungu makin pekat ke tahun baru, tahun terakhir oranye (token dasbor). */
export function warnaTahun(y) {
  const ys = semuaTahun(), i = ys.indexOf(y), n = ys.length;
  if (i === n - 1) return "#f0874a";
  return `color-mix(in srgb,#8b74e8 ${Math.round(38 + (62 * i) / Math.max(1, n - 2))}%,#fff)`;
}
