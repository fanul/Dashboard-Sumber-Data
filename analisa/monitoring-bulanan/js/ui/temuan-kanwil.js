// Temuan per kanwil: posisi, pertumbuhan dibanding nasional, ciri yang paling menyimpang dari komposisi nasional, dan pendorong perubahan.
import { metrik, perBulan, labelBulan } from "../calc.js";
import { dimensi, uraikan } from "../analisa.js";
import { short, growth, nf } from "../fmt.js";

const pc = (v) => `${nf(v * 100, 1)}%`;
const pt = (v) => `${v >= 0 ? "+" : "−"}${nf(Math.abs(v) * 100, 1)} poin`;
const peringkat = (rows, f, id) => [...rows].sort((a, b) => f(b) - f(a)).findIndex((r) => r.id === id) + 1;

export function temuanKanwil() {
  const m = metrik(), s = m.satuan, dims = dimensi().map(uraikan), kw = dims.find((u) => u.dim.key === "wil");
  const { ai, lalu } = kw, lain = dims.filter((u) => u.dim.key !== "wil");
  const rows = kw.rows.filter((r) => r.porsi >= 0.005 && r.nilai != null);
  const tr = rows.filter((r) => r.tumbuh != null), ch = rows.filter((r) => r.churn != null);
  return rows.map((r) => {
    const baris = [], tag = [];
    const pn = peringkat(rows, (x) => x.nilai, r.id);
    let t1 = `Peringkat ${pn} dari ${rows.length}, ${pc(r.porsi)} dari total nasional (${short(r.nilai, s)}).`;
    if (r.tumbuh != null && kw.tumbuh != null) {
      const k = peringkat(tr, (x) => x.tumbuh, r.id), beda = r.tumbuh - kw.tumbuh;
      t1 += ` Tumbuh ${growth(r.tumbuh)} dari ${labelBulan(lalu)}, ${pt(beda)} dibanding nasional (${growth(kw.tumbuh)}), peringkat ${k} dari ${tr.length}.`;
      if (k === 1) tag.push("Tumbuh tercepat");
      if (k === tr.length) tag.push("Tumbuh paling lambat");
    }
    baris.push(t1);
    let ciri = null, drv = null;
    for (const u of lain) for (const a of u.rows) {
      const v = perBulan({ wil: r.id, [u.dim.key]: a.id }), x = v[ai], l = lalu == null ? null : v[lalu];
      const dev = r.nilai ? x / r.nilai - a.porsi : 0;
      if (a.porsi != null && (!ciri || Math.abs(dev) > Math.abs(ciri.dev))) ciri = { dev, nama: a.nama, jenis: u.dim.judul, share: r.nilai ? x / r.nilai : 0, nat: a.porsi };
      if (u === lain[0] && l != null && r.lalu != null && r.nilai !== r.lalu) {
        const bag = (x - l) / (r.nilai - r.lalu);
        if (!drv || Math.abs(x - l) > Math.abs(drv.d)) drv = { d: x - l, bag, nama: a.nama, jenis: u.dim.judul };
      }
    }
    if (ciri && Math.abs(ciri.dev) >= 0.02) {
      baris.push(`Ciri paling menyimpang: ${ciri.nama} (${ciri.jenis}) ${pc(ciri.share)} dari kanwil ini, nasional ${pc(ciri.nat)} (${pt(ciri.dev)}).`);
      tag.push(ciri.dev > 0 ? `${ciri.nama} dominan` : `${ciri.nama} rendah`);
    }
    if (drv && drv.bag > 0.3) baris.push(`Perubahan kanwil ini terutama dari ${drv.nama} (${drv.jenis}; ${short(Math.abs(drv.d), s)}${s === "orang" ? " TK" : ""}, ${nf(drv.bag * 100, 0)}% dari seluruh perubahan).`);
    if (r.churn != null && ch.length > 2) {
      const k = peringkat(ch, (x) => x.churn, r.id);
      baris.push(`TK keluar tahun berjalan setara ${pc(r.churn)} dari TK aktif (nasional ${pc(ch.reduce((a, c) => a + c.churn * c.nilai, 0) / kw.T)}), tertinggi ke-${k} dari ${ch.length}.`);
      if (k === 1) tag.push("TK keluar tertinggi");
    }
    return { nama: r.nama, tag, baris };
  });
}
