// Titik target per tahun untuk grafik timeline. Seri utama: target ICK (penetapan DJSN, 2027 basis KPJ) dan isian
// pengguna per tahun. Seri acuan tambahan: target RKAT dari LPP.
import { overrides } from "../core/api.js";
import { tiny, rp, nf, esc } from "../core/fmt.js";
import { PASTEL } from "../ui/icons.js";

/** Warna dari pasangan aksen dasbor: target ICK merah muda; target RKAT cincin abu (token --mut). */
export const TGT = PASTEL.pink, RKAT = "var(--mut)";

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

/** Penanda target di setiap tahun tanpa angka: ICK titik merah muda, RKAT cincin kecil. */
export function markSvg({ ick, rkat }, dot) {
  return rkat.map((g) => dot(g.yr, g.t, "rkat", `${g.label} ${g.yr}: ${g.src}`, g)).join("") +
    ick.map((g) => dot(g.yr, g.t, "ick", `${g.label} ${g.yr}: ${g.src}`, g)).join("");
}

/**
 * Satu anotasi gap untuk tahun simulasi saja: garis titik-titik dari proyeksi ke target ICK
 * dan label pil "Gap −6,5% · −3,55 jt" bergaya kartu dasbor.
 */
export function gapSvg(g, x, y, satuan, [xmin, xmax]) {
  if (!g) return "";
  const px = x(g.yr), y1 = y(g.v), y2 = y(g.t), top = Math.min(y1, y2);
  const teks = `Gap ${persen(g.pct)} · ${compact(g.selisih, satuan)}`, w = teks.length * 6.6 + 22;
  const bx = Math.min(xmax - w, Math.max(xmin, px - w / 2)), by = top - 40;
  const warna = g.selisih < 0 ? "var(--up)" : "var(--down)";
  return `<line x1="${px}" x2="${px}" y1="${y1}" y2="${y2}" stroke="${TGT.aksen}" stroke-width="2.5" stroke-dasharray="1 5" stroke-linecap="round"/>` +
    `<g class="gp"><rect x="${bx}" y="${by}" width="${w}" height="26" rx="13" style="fill:var(--card)" filter="url(#tl-sh)"/>` +
    `<text x="${bx + w / 2}" y="${by + 17}" text-anchor="middle" style="fill:${warna};font-weight:900">${esc(teks)}</text></g>`;
}
