// Isi tooltip grafik timeline per tahun: semua titik di tahun yang sama menampilkan rincian yang sama dan paling lengkap.
import { full, val, nf } from "../core/fmt.js";
import { TGT, RKAT, compact, persen } from "./targets.js";

const tumbuh = (v, prev) => (prev ? `${persen(v / prev - 1)} dari tahun sebelumnya` : null);
const warnaGap = (s) => (s < 0 ? "var(--up)" : "var(--down)");

function nilaiDi(seri, yr) {
  const k = seri ? seri.tahun.indexOf(yr) : -1;
  return k < 0 ? null : k;
}

/** Nilai seri utama di tahun yr (realisasi bila ada, lalu proyeksi teknikal); untuk pertumbuhan. */
function utama(i, pr, yr) {
  const a = nilaiDi(i.riwayat, yr);
  if (a != null) return i.riwayat.nilai[a];
  const b = nilaiDi(pr, yr);
  return b == null ? null : pr.nilai[b];
}

function target(rows, notes, g, label, color, s) {
  if (!g) return;
  rows.push({ color, label, value: full(g.t, s) });
  const kata = g.jenis.split(" ")[0].toLowerCase();
  rows.push({ color: warnaGap(g.selisih), label: `Selisih ${kata} vs ${label}`, value: `${compact(g.selisih, s)} (${persen(g.pct)})` });
  rows.push({ label: `Capaian ${kata} vs ${label}`, value: `${nf((g.v / g.t) * 100, 1)}%` });
  notes.push(`${label}: ${g.src}`);
}

/**
 * Rincian satu tahun: realisasi atau proyeksi teknikal beserta rentang 80%, proyeksi makro,
 * target ICK atau isian, target RKAT, selisih dan capaian, pertumbuhan, dan sumber setiap angka.
 */
export function infoTahun(yr, { i, pr, mk, tg, col, mkCol, th }) {
  const s = i.satuan, rows = [], notes = [], prev = utama(i, pr, yr - 1);
  const a = nilaiDi(i.riwayat, yr), b = nilaiDi(pr, yr), c = nilaiDi(mk, yr);
  if (a != null) {
    const v = i.riwayat.nilai[a];
    rows.push({ color: col, label: "Realisasi LPP", value: full(v, s) });
    const t = tumbuh(v, prev);
    if (t) rows.push({ label: "Pertumbuhan", value: t });
    notes.push(`Realisasi: ${i.riwayat.sumber[a]}`);
    if (i.patahan && yr <= i.patahan.sampai) notes.push(`${i.patahan.label}: angka tahun ini tidak sebanding dengan ${i.patahan.sampai + 1} ke atas dan tidak dipakai proyeksi.`);
  }
  if (b != null) {
    const v = pr.nilai[b];
    rows.push({ color: col, label: `Proyeksi teknikal (${pr.model})`, value: full(v, s) });
    rows.push({ label: "Rentang 80%", value: `${val(pr.bawah[b], s)} sampai ${val(pr.atas[b], s)}` });
    const t = tumbuh(v, prev);
    if (t) rows.push({ label: "Pertumbuhan", value: t });
    notes.push(`Proyeksi teknikal: model ${pr.model} paling akurat di antara yang lolos uji; rentang 80% conformal dari deviasi-error backtest.`);
  }
  if (c != null) {
    rows.push({ color: mkCol, label: "Proyeksi makro", value: full(mk.nilai[c], s) });
    if (mk.bawah && mk.atas) rows.push({ label: "Rentang makro", value: `${val(mk.bawah[c], s)} sampai ${val(mk.atas[c], s)}` });
  }
  target(rows, notes, tg.ick.find((g) => g.yr === yr), "Target ICK", TGT.aksen, s);
  target(rows, notes, tg.rkat.find((g) => g.yr === yr), "Target RKAT", RKAT, s);
  if (!tg.ick.some((g) => g.yr === yr) && !tg.rkat.some((g) => g.yr === yr)) notes.push("Tidak ada target ICK atau RKAT untuk tahun ini.");
  const sub = a != null ? "realisasi" : yr === th ? "tahun simulasi" : "proyeksi";
  return { title: `${i.nama} · ${yr} (${sub})`, rows, note: notes, wide: true };
}
