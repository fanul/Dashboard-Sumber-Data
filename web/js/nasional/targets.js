// Target per tahun untuk grafik timeline. Seri utama: target ICK (penetapan DJSN, 2027 basis KPJ) dan isian
// pengguna per tahun. Seri acuan tambahan: target RKAT dari LPP.
import { overrides } from "../core/api.js";
import { tiny, rp, nf } from "../core/fmt.js";
import { PASTEL } from "../ui/icons.js";

export const TGT = PASTEL.pink.aksen, RKAT = PASTEL.violet.aksen;

/** Nominal ringkas bertanda: −2,1 jt atau +1,3 T. */
export function compact(v, satuan) {
  const a = Math.abs(v), s = v > 0 ? "+" : v < 0 ? "−" : "";
  return s + (satuan === "rupiah" ? rp(a).replace("Rp", "") : tiny(a));
}

export const persen = (p) => `${p > 0 ? "+" : p < 0 ? "−" : ""}${nf(Math.abs(p) * 100, 1)}%`;

const peta = (s) => new Map(s.tahun.map((yr, k) => [yr, { t: s.nilai[k], src: s.sumber[k] }]));

/** Peta target per tahun: { ick, rkat }. Isian pengguna untuk tahun proyeksi menimpa ICK tahun itu. */
export function targetPeta(i, tahunProyeksi) {
  const ick = peta(i.ick_seri);
  for (const yr of tahunProyeksi) {
    const o = overrides(yr)[i.key];
    if (o != null) ick.set(yr, { t: o, src: `Isian pengguna untuk ${yr}` });
  }
  return { ick, rkat: peta(i.target_seri) };
}
