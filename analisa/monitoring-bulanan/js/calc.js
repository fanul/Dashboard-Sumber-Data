// Penjumlahan data per bulan menurut filter. Satu putaran atas baris data per perhitungan.
import { state } from "./state.js";
import { BLN } from "./fmt.js";

export const METRIK = [
  { kode: "tk_aktif_jkk", nama: "TK aktif JKK", satuan: "orang", jenis: "stok", ket: "Jumlah TK aktif program JKK pada bulan yang bersangkutan." },
  { kode: "tk_aktif_jht", nama: "TK aktif JHT", satuan: "orang", jenis: "stok", ket: "Jumlah TK aktif program JHT pada bulan yang bersangkutan." },
  { kode: "tk_aktif_jpn", nama: "TK aktif JP", satuan: "orang", jenis: "stok", ket: "Jumlah TK aktif program JP (kolom tk_aktif_jpn) pada bulan yang bersangkutan." },
  { kode: "tk_keluar_jkk", nama: "TK keluar JKK", satuan: "orang", jenis: "kum", buruk: true, ket: "Jumlah TK keluar dari JKK; nilainya meningkat sepanjang tahun dan dimulai kembali setiap Januari." },
  { kode: "tk_keluar_jht", nama: "TK keluar JHT", satuan: "orang", jenis: "kum", buruk: true, ket: "Jumlah TK keluar dari JHT; pola tahunannya sama dengan TK keluar JKK." },
  { kode: "tk_keluar_jpn", nama: "TK keluar JP", satuan: "orang", jenis: "kum", buruk: true, ket: "Jumlah TK keluar dari JP; pola tahunannya sama dengan TK keluar JKK." },
  { kode: "penerimaan_iuran", nama: "Penerimaan iuran", satuan: "rupiah", jenis: "kum", ket: "Penerimaan iuran dalam rupiah; nilainya meningkat sepanjang tahun dan dimulai kembali setiap Januari." },
  { kode: "piutang", nama: "Piutang iuran", satuan: "rupiah", jenis: "stok", buruk: true, sumber: "piutang", col: 4,
    ket: "Nominal piutang iuran per bulan (detil_piutang_inv, aktif = Y). Tidak memiliki kode segmen; tersedia hanya untuk Nov 2020, Nov dan Des 2021, Des 2022, serta Jan 2023 sampai Nov 2026." },
  { kode: "denda", nama: "Denda piutang", satuan: "rupiah", jenis: "stok", buruk: true, sumber: "piutang", col: 5, ket: "Nominal denda atas piutang iuran; sumber dan cakupan bulan sama dengan Piutang iuran." },
  { kode: "piutang_denda", nama: "Piutang plus denda", satuan: "rupiah", jenis: "stok", buruk: true, sumber: "piutang", col: -1, ket: "Jumlah piutang iuran dan denda; sumber dan cakupan bulan sama dengan Piutang iuran." },
];
export const KOLEK = { lancar: "Lancar (umur 1 sampai 3)", kurang_lancar: "Kurang lancar (umur lebih dari 3 sampai 6)", macet: "Macet (umur lebih dari 6 sampai 12)", diragukan: "Diragukan (umur lebih dari 12)" };

export const metrik = () => METRIK.find((m) => m.kode === state.metrik);
export const tahunMulai = (i) => Number(state.data.bulan[i].slice(0, 4));
export const labelBulan = (i) => `${BLN[Number(state.data.bulan[i].slice(5)) - 1]} ${tahunMulai(i)}`;
export const semuaTahun = () => [...new Set(state.data.bulan.map((b) => Number(b.slice(0, 4))))];

const filt = (o) => ({ seg: state.seg, wil: state.wil, ska: state.ska, kol: state.kol, mode: state.mode, ...o });
const cocok = (r, f) => (f.seg < 0 || r[1] === f.seg) && (f.wil < 0 || r[2] === f.wil) && (f.ska < 0 || r[3] === f.ska);

function perBulanPiutang(m, f) {
  const pt = state.data.piutang, out = Array(state.data.bulan.length).fill(null);
  pt.bulan_ada.forEach((i) => { out[i] = 0; });
  const k = f.kol ? pt.kolek.indexOf(f.kol) : -1;
  for (const r of pt.baris) {
    if ((f.wil >= 0 && r[1] !== f.wil) || (f.ska >= 0 && r[2] !== f.ska) || (k >= 0 && r[3] !== k)) continue;
    out[r[0]] += m.col < 0 ? r[4] + r[5] : r[m.col];
  }
  return out;
}

/**
 * Nilai per bulan; null untuk bulan tanpa data (hanya piutang).
 * `o` menimpa filter halaman: { seg, wil, ska, kol, mode, metrik } (dipakai analisa per dimensi).
 */
export function perBulan(o = {}) {
  const d = state.data, f = filt(o), m = o.metrik ? METRIK.find((x) => x.kode === o.metrik) : metrik();
  if (m.sumber === "piutang") return perBulanPiutang(m, f);
  const col = 4 + d.kolom.indexOf(m.kode);
  const out = Array(d.bulan.length).fill(0);
  for (const r of d.baris) if (cocok(r, f)) out[r[0]] += r[col];
  if (m.jenis === "kum" && f.mode === "bln") {
    const asli = [...out];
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

/** Bulan acuan efektif: bulan terakhir sampai acuan yang punya nilai. */
export function acuanEfektif(v) {
  let i = state.acuan;
  while (i > 0 && v[i] == null) i--;
  return i;
}

export const bagi = (a, b) => (b ? a / b : null);

/** Warna garis per tahun: ungu makin pekat ke tahun baru, tahun terakhir oranye (token dasbor). */
export function warnaTahun(y) {
  const ys = semuaTahun(), i = ys.indexOf(y), n = ys.length;
  if (i === n - 1) return "#f0874a";
  return `color-mix(in srgb,#8b74e8 ${Math.round(38 + (62 * i) / Math.max(1, n - 2))}%,#fff)`;
}
