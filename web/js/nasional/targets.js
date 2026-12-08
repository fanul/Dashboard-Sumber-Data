// Titik target per tahun untuk grafik timeline: Target/RKAT LPP tahun lalu, ICK (basis KPJ), dan isian pengguna per tahun.
import { overrides } from "../core/api.js";
import { tiny, rp, nf, esc } from "../core/fmt.js";

export const TGT = "#ee6f92";

/** Nominal ringkas bertanda: −2,1 jt atau +1,3 T. */
export function compact(v, satuan) {
  const a = Math.abs(v), s = v > 0 ? "+" : v < 0 ? "−" : "";
  return s + (satuan === "rupiah" ? rp(a).replace("Rp", "") : tiny(a));
}

export const persen = (p) => `${p > 0 ? "+" : p < 0 ? "−" : ""}${nf(Math.abs(p) * 100, 1)}%`;

/**
 * Pasangkan target tiap tahun dengan nilai pembandingnya: realisasi untuk tahun riwayat,
 * proyeksi (makro bila dipilih dan tersedia, selain itu teknikal) untuk tahun proyeksi.
 */
export function targetTitik(i, pr, mk) {
  const tg = new Map(i.target_seri.tahun.map((yr, k) => [yr, { t: i.target_seri.nilai[k], src: i.target_seri.sumber[k] }]));
  for (const yr of pr.tahun) {
    const o = overrides(yr)[i.key];
    if (o != null) tg.set(yr, { t: o, src: `Isian pengguna untuk ${yr}` });
  }
  const real = new Map(i.riwayat.tahun.map((yr, k) => [yr, { v: i.riwayat.nilai[k], jenis: "Realisasi" }]));
  pr.tahun.forEach((yr, k) => real.has(yr) || real.set(yr, { v: pr.nilai[k], jenis: `Proyeksi teknikal ${pr.model}` }));
  if (mk) mk.tahun.forEach((yr, k) => real.set(yr, { v: mk.nilai[k], jenis: "Proyeksi makro" }));
  return [...tg].filter(([yr]) => real.has(yr)).sort((a, b) => a[0] - b[0])
    .map(([yr, g]) => ({ yr, ...g, ...real.get(yr), selisih: real.get(yr).v - g.t, pct: real.get(yr).v / g.t - 1 }));
}

/**
 * SVG garis gap vertikal (titik nilai ke titik target), penanda target, dan label % serta nominal ringkas.
 * Label yang terlalu rapat dengan label sebelumnya disembunyikan; angkanya tetap ada di tooltip.
 */
export function gapSvg(list, x, y, satuan, dot, [xmin, xmax]) {
  let svg = "", lastX = -Infinity;
  for (const g of list) {
    const px = x(g.yr), y1 = y(g.v), y2 = y(g.t), top = Math.min(y1, y2);
    const warna = g.selisih < 0 ? "var(--up)" : "var(--down)";
    svg += `<line x1="${px}" x2="${px}" y1="${y1}" y2="${y2}" stroke="${TGT}" stroke-width="2.2" stroke-dasharray="4 3" stroke-linecap="round"/>`;
    if (px - lastX >= 46) {
      const a = px > xmax - 24 ? "end" : px < xmin + 24 ? "start" : "middle", tx = a === "end" ? px + 6 : a === "start" ? px - 6 : px;
      svg += `<text x="${tx}" y="${top - 22}" text-anchor="${a}" style="fill:${warna};font-size:11px">${esc(persen(g.pct))}</text>` +
        `<text x="${tx}" y="${top - 10}" text-anchor="${a}" style="font-size:10.5px">${esc(compact(g.selisih, satuan))}</text>`;
      lastX = px;
    }
    svg += dot(g.yr, g.t, TGT, `Target ${g.yr}: ${g.src}`, g);
  }
  return svg;
}
