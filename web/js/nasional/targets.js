// Titik target per tahun untuk grafik timeline. Seri utama: target ICK (penetapan DJSN, 2027 basis KPJ) dan isian
// pengguna per tahun. Seri acuan tambahan: target RKAT dari LPP.
import { overrides } from "../core/api.js";
import { tiny, rp, nf, esc } from "../core/fmt.js";

export const TGT = "#ee6f92", RKAT = "#b56ee0";

/** Nominal ringkas bertanda: −2,1 jt atau +1,3 T. */
export function compact(v, satuan) {
  const a = Math.abs(v), s = v > 0 ? "+" : v < 0 ? "−" : "";
  return s + (satuan === "rupiah" ? rp(a).replace("Rp", "") : tiny(a));
}

export const persen = (p) => `${p > 0 ? "+" : p < 0 ? "−" : ""}${nf(Math.abs(p) * 100, 1)}%`;

/** Nilai pembanding per tahun: realisasi, lalu proyeksi teknikal, ditimpa proyeksi makro bila dipilih. */
function pembanding(i, pr, mk) {
  const real = new Map(i.riwayat.tahun.map((yr, k) => [yr, { v: i.riwayat.nilai[k], jenis: "Realisasi" }]));
  pr.tahun.forEach((yr, k) => real.has(yr) || real.set(yr, { v: pr.nilai[k], jenis: `Proyeksi teknikal ${pr.model}` }));
  if (mk) mk.tahun.forEach((yr, k) => real.set(yr, { v: mk.nilai[k], jenis: "Proyeksi makro" }));
  return real;
}

function pasang(seri, real, label) {
  return [...seri].filter(([yr]) => real.has(yr)).sort((a, b) => a[0] - b[0])
    .map(([yr, g]) => ({ yr, label, ...g, ...real.get(yr), selisih: real.get(yr).v - g.t, pct: real.get(yr).v / g.t - 1 }));
}

const peta = (s) => new Map(s.tahun.map((yr, k) => [yr, { t: s.nilai[k], src: s.sumber[k] }]));

/** Dua seri titik target yang sudah dipasangkan dengan realisasi atau proyeksi: { ick, rkat }. */
export function targetTitik(i, pr, mk) {
  const real = pembanding(i, pr, mk), ick = peta(i.ick_seri);
  for (const yr of pr.tahun) {
    const o = overrides(yr)[i.key];
    if (o != null) ick.set(yr, { t: o, src: `Isian pengguna untuk ${yr}` });
  }
  return { ick: pasang(ick, real, "Target ICK"), rkat: pasang(peta(i.target_seri), real, "Target RKAT") };
}

/**
 * SVG garis gap vertikal (nilai ke target), penanda target, dan label % serta nominal ringkas.
 * Seri ICK berlabel di tiap titiknya; seri RKAT bergaris tipis dan berlabel hanya di tahun tanpa ICK.
 * Label yang terlalu rapat disembunyikan; angkanya tetap ada di tooltip.
 */
export function gapSvg({ ick, rkat }, x, y, satuan, dot, [xmin, xmax]) {
  const adaIck = new Set(ick.map((g) => g.yr));
  const semua = [...rkat.map((g) => ({ ...g, utama: false })), ...ick.map((g) => ({ ...g, utama: true }))];
  let garis = "", label = "", titik = "", lastX = -Infinity;
  for (const g of semua) {
    const px = x(g.yr) + (g.utama ? 0 : 3), c = g.utama ? TGT : RKAT;
    garis += `<line x1="${px}" x2="${px}" y1="${y(g.v)}" y2="${y(g.t)}" stroke="${c}" stroke-width="${g.utama ? 2.2 : 1.4}" ` +
      `stroke-dasharray="${g.utama ? "4 3" : "2 3"}" stroke-linecap="round"/>`;
    titik += dot(g.yr, g.t, c, `${g.label} ${g.yr}: ${g.src}`, g, g.utama ? 5.5 : 4.5);
  }
  for (const g of semua.filter((h) => h.utama || !adaIck.has(h.yr)).sort((a, b) => a.yr - b.yr)) {
    const px = x(g.yr);
    if (px - lastX < 46) continue;
    const top = Math.min(y(g.v), ...semua.filter((h) => h.yr === g.yr).map((h) => y(h.t)));
    const a = px > xmax - 24 ? "end" : px < xmin + 24 ? "start" : "middle", tx = a === "end" ? px + 6 : a === "start" ? px - 6 : px;
    const warna = g.selisih < 0 ? "var(--up)" : "var(--down)";
    label += `<text x="${tx}" y="${top - 22}" text-anchor="${a}" style="fill:${warna};font-size:11px">${esc(persen(g.pct))}</text>` +
      `<text x="${tx}" y="${top - 10}" text-anchor="${a}" style="font-size:10.5px${g.utama ? "" : `;fill:${RKAT}`}">${esc(compact(g.selisih, satuan))}</text>`;
    lastX = px;
  }
  return garis + label + titik;
}
