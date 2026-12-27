// Uraian indikator per dimensi (segmen, kanwil, skala usaha, kolektibilitas): nilai, porsi, pertumbuhan, sumbangan.
import { state } from "./state.js";
import { metrik, perBulan, acuanEfektif, KOLEK } from "./calc.js";

/** Dimensi yang berlaku untuk indikator terpilih; piutang tidak punya segmen tetapi punya kolektibilitas. */
export function dimensi() {
  const d = state.data, pi = metrik().sumber === "piutang";
  const nama = (daftar) => daftar.map((x, i) => ({ id: i, nama: x.nama }));
  const L = [
    ...(pi ? [] : [{ key: "seg", judul: "segmen", semua: -1, anggota: nama(d.segmen) }]),
    { key: "wil", judul: "kanwil", semua: -1, anggota: nama(d.wilayah) },
    { key: "ska", judul: "skala usaha", semua: -1, anggota: nama(d.skala) },
    ...(pi ? [{ key: "kol", judul: "kolektibilitas", semua: "", anggota: Object.entries(KOLEK).map(([id, n]) => ({ id, nama: n })) }] : []),
  ];
  return L.map((x) => ({ ...x, terfilter: state[x.key] !== x.semua }));
}

const ada = (v) => v.some((x) => x);
const rasio = (a, b) => (a == null || !b ? null : a / b);

/** Satu dimensi diuraikan; filter milik dimensi itu sendiri diabaikan agar semua anggotanya tampil. */
export function uraikan(dim) {
  const m = metrik(), total = perBulan({ [dim.key]: dim.semua }), ai = acuanEfektif(total);
  const lalu = ai >= 12 ? ai - 12 : null, T = total[ai], TL = lalu == null ? null : total[lalu];
  const churn = m.kode.startsWith("tk_aktif_") && dim.key !== "kol";
  const rows = dim.anggota.map((a) => {
    const v = perBulan({ [dim.key]: a.id });
    if (!ada(v)) return null;
    const nilai = v[ai], l = lalu == null ? null : v[lalu];
    const keluar = churn ? perBulan({ [dim.key]: a.id, metrik: `tk_keluar_${m.kode.slice(9)}`, mode: "kum" })[ai] : null;
    return {
      ...a, v, nilai, lalu: l, porsi: rasio(nilai, T), porsiLalu: rasio(l, TL),
      tumbuh: l ? (nilai - l) / l : null, sumbangan: TL ? (nilai - (l ?? 0)) / TL : null, churn: churn ? rasio(keluar, nilai) : null,
    };
  }).filter(Boolean);
  if (dim.key !== "kol") rows.sort((a, b) => (b.nilai ?? 0) - (a.nilai ?? 0));
  return { dim, rows, total, ai, lalu, T, TL, tumbuh: rasio(T - TL, TL) };
}

export const median = (xs) => {
  const s = [...xs].sort((a, b) => a - b);
  return s.length ? s[Math.floor(s.length / 2)] : 0;
};

/** Lonjakan bulanan terbesar pada deret total (selisih absolut dibanding selisih tipikal). */
export function lonjakan(total, n = 3) {
  const d = [];
  for (let i = 1; i < total.length; i++) if (total[i] != null && total[i - 1] != null) d.push({ i, dx: total[i] - total[i - 1], dasar: total[i - 1] });
  const tip = median(d.map((x) => Math.abs(x.dx)));
  return { tip, atas: d.filter((x) => tip && Math.abs(x.dx) > 0).map((x) => ({ ...x, kali: Math.abs(x.dx) / tip })).sort((a, b) => b.kali - a.kali).slice(0, n) };
}

/** Rata-rata perubahan Desember ke Januari berikutnya (indikator stok). */
export function efekJanuari(total) {
  const b = state.data.bulan, hasil = [];
  b.forEach((x, i) => {
    if (x.endsWith("-01") && i > 0 && total[i] != null && total[i - 1]) hasil.push((total[i] - total[i - 1]) / total[i - 1]);
  });
  return { n: hasil.length, turun: hasil.filter((x) => x < 0).length, rata: hasil.length ? hasil.reduce((a, c) => a + c, 0) / hasil.length : null };
}

/**
 * Drop event: untuk tiap tahun, bulan dengan penurunan tertajam dibanding bulan yang sama tahun sebelumnya (hanya bila turun).
 * `ys` = perTahun(deret) lengkap. Hasil: Map tahun -> { i: indeks bulan 0..11, pct, dx }.
 */
export function dropEvents(ys) {
  const out = new Map();
  for (let k = 1; k < ys.length; k++) {
    let best = null;
    ys[k].v.forEach((x, i) => {
      const p = ys[k - 1].v[i];
      if (x == null || !p) return;
      const pct = (x - p) / p;
      if (pct < 0 && (!best || pct < best.pct)) best = { i, pct, dx: x - p };
    });
    if (best) out.set(ys[k].y, best);
  }
  return out;
}
