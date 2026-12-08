// Grafik garis SVG bergaya clay dasbor: realisasi LPP dengan area bergradasi, proyeksi teknikal dengan rentang 80%,
// proyeksi makro, penanda target ICK dan RKAT di setiap tahun, dan satu anotasi gap untuk tahun simulasi.
import { state } from "../core/state.js";
import { val, full, tiny, rp, esc } from "../core/fmt.js";
import { bindTips } from "../ui/tip.js";
import { PASTEL, WARNA } from "../ui/icons.js";
import { ind } from "./filters.js";
import { TGT, RKAT, targetTitik, markSvg, gapSvg, compact, persen } from "./targets.js";

const $ = (id) => document.getElementById(id);
const W = 900, H = 350, L = 64, R = 24, T = 52, B = 36;
const MK = PASTEL.oranye.aksen;
let pts = [];

const short = (v, s) => (s === "rupiah" ? rp(v).replace("Rp", "") : tiny(v));

function makroProj(i) {
  const h = state.data.makro.hasil?.[i.key];
  return state.lap === "makro" && h?.proyeksi ? h.proyeksi : null;
}

/** Gradasi area dan bayangan lembut, sama seperti grafik clay dasbor. */
const defs = (c) => `<defs><linearGradient id="tl-ar" x1="0" x2="0" y1="0" y2="1">` +
  `<stop offset="0" stop-color="${c.aksen}" stop-opacity=".32"/><stop offset="1" stop-color="${c.latar}" stop-opacity="0"/></linearGradient>` +
  `<filter id="tl-sh" x="-20%" y="-40%" width="140%" height="200%"><feDropShadow dx="0" dy="3" stdDeviation="2.5" flood-color="#6e5abe" flood-opacity=".22"/></filter></defs>`;

export function renderChart() {
  const i = ind(), pr = i.proyeksi, mk = makroProj(i), th = state.data.tahun_target;
  const c = PASTEL[WARNA[i.key]], col = c.aksen;
  const years = [...i.riwayat.tahun, ...pr.tahun];
  const tg = targetTitik(i, pr, mk);
  const all = [...i.riwayat.nilai, ...pr.atas, ...pr.bawah, ...tg.ick.map((g) => g.t), ...tg.rkat.map((g) => g.t), ...(mk ? mk.atas : [])].filter((v) => v != null);
  const max = Math.max(...all) * 1.05, min = Math.min(0, ...all);
  const x = (y) => L + ((y - years[0]) / (years.at(-1) - years[0])) * (W - L - R);
  const y = (v) => T + (1 - (v - min) / (max - min)) * (H - T - B);
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => min + f * (max - min));
  const line = (xs, vs) => xs.map((yr, j) => `${j ? "L" : "M"}${x(yr).toFixed(1)},${y(vs[j]).toFixed(1)}`).join("");
  const lastY = i.riwayat.tahun.at(-1), lastV = i.riwayat.nilai.at(-1);
  const band = (p) => `${line([lastY, ...p.tahun], [lastV, ...p.atas])}L${[...p.tahun].reverse().map((yr, j) =>
    `${x(yr).toFixed(1)},${y([...p.bawah].reverse()[j]).toFixed(1)}`).join("L")}L${x(lastY)},${y(lastV)}Z`;
  const area = `${line(i.riwayat.tahun, i.riwayat.nilai)}L${x(lastY)},${y(min)}L${x(i.riwayat.tahun[0])},${y(min)}Z`;
  const GAYA = {
    real: [col, "", 5.5], proj: ["var(--card)", col, 5], makro: [MK, "", 5],
    ick: [TGT.aksen, "", 6], rkat: ["var(--card)", RKAT, 4.5],
  };
  pts = [];
  const dot = (yr, v, kind, lab, g) => {
    pts.push({ yr, v, lab, g, kind });
    const [fill, stroke, r] = GAYA[kind], k = pts.length - 1;
    return `<g class="hit" tabindex="0" data-tip="${k}"><circle class="dot" cx="${x(yr)}" cy="${y(v)}" r="${r}" style="fill:${fill}` +
      `${stroke ? `;stroke:${stroke};stroke-width:2.5` : ""}"/></g>`;
  };
  let svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(i.nama)}: riwayat, proyeksi, dan target">${defs(c)}` +
    `<g class="grid">${ticks.map((t) => `<line x1="${L}" x2="${W - R}" y1="${y(t)}" y2="${y(t)}"/>`).join("")}</g>` +
    ticks.map((t) => `<text x="${L - 8}" y="${y(t) + 4}" text-anchor="end">${short(t, i.satuan)}</text>`).join("") +
    years.filter((yr, k) => k % Math.ceil(years.length / 14) === 0 || yr === years.at(-1))
      .map((yr) => `<text x="${x(yr)}" y="${H - 12}" text-anchor="middle">${yr}</text>`).join("") +
    `<line class="ref" x1="${x(lastY + 0.5)}" x2="${x(lastY + 0.5)}" y1="${T}" y2="${H - B}"/>` +
    `<path d="${area}" fill="url(#tl-ar)"/>` +
    `<path d="${band(pr)}" fill="${c.latar}" opacity=".75"/>` +
    `<path class="mark" d="${line(i.riwayat.tahun, i.riwayat.nilai)}" fill="none" stroke="${col}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" filter="url(#tl-sh)"/>` +
    `<path class="mark" d="${line([lastY, ...pr.tahun], [lastV, ...pr.nilai])}" fill="none" stroke="${col}" stroke-width="3" stroke-dasharray="7 6" stroke-linecap="round"/>`;
  if (mk) svg += `<path class="mark" d="${line([lastY, ...mk.tahun], [lastV, ...mk.nilai])}" fill="none" stroke="${MK}" stroke-width="3" stroke-dasharray="2 6" stroke-linecap="round"/>`;
  svg += gapSvg(tg.ick.find((g) => g.yr === th), x, y, i.satuan, [L, W - R]);
  svg += markSvg(tg, dot);
  svg += i.riwayat.tahun.map((yr, j) => dot(yr, i.riwayat.nilai[j], "real", `Realisasi (${i.riwayat.sumber[j]})`)).join("");
  svg += pr.tahun.map((yr, j) => dot(yr, pr.nilai[j], "proj", `Proyeksi teknikal ${pr.model}`)).join("");
  if (mk) svg += mk.tahun.map((yr, j) => dot(yr, mk.nilai[j], "makro", "Proyeksi makro")).join("");
  $("chart").innerHTML = `${svg}</svg>`;
  $("ch-title").textContent = `${i.nama}: riwayat, proyeksi, dan target`;
  $("ch-sub").textContent = `Garis utuh realisasi LPP ${i.riwayat.tahun[0]} sampai ${lastY}; garis putus proyeksi model ${pr.model} ` +
    `dengan rentang 80% dari galat backtest. Titik merah muda target ICK (${state.data.tahun_ick} basis KPJ) atau isian Anda; cincin abu target RKAT LPP. ` +
    `Angka gap hanya untuk ${th}: target ICK dibanding proyeksi; tahun lain lihat tooltip.` + (state.lap === "makro" && !mk ? " Proyeksi makro belum tersedia." : "");
  $("lg-chart").innerHTML = `<span><i style="background:${col}"></i>Realisasi</span><span><i style="background:var(--card);box-shadow:inset 0 0 0 2.5px ${col}"></i>Proyeksi teknikal</span>` +
    (mk ? `<span><i style="background:${MK}"></i>Proyeksi makro</span>` : "") +
    (tg.ick.length ? `<span><i style="background:${TGT.aksen}"></i>Target ICK</span>` : "") +
    (tg.rkat.length ? `<span><i style="background:var(--card);box-shadow:inset 0 0 0 2.5px ${RKAT}"></i>Target RKAT (LPP)</span>` : "");
  bindTips($("chart"), (k) => tip(pts[Number(k)], i, col));
}

function tip(p, i, col) {
  if (!p.g) return { title: `${p.yr}`, rows: [{ color: p.kind === "makro" ? MK : col, label: i.nama, value: val(p.v, i.satuan) }], note: `${p.lab}. ${full(p.v, i.satuan)}` };
  const g = p.g;
  return { title: `${g.label} ${p.yr}`, rows: [{ color: p.kind === "ick" ? TGT.aksen : RKAT, label: g.label, value: val(g.t, i.satuan) },
    { color: col, label: g.jenis, value: val(g.v, i.satuan) },
    { color: g.selisih < 0 ? "var(--up)" : "var(--down)", label: "Selisih", value: `${compact(g.selisih, i.satuan)} (${persen(g.pct)})` }],
    note: `${g.src}. Target ${full(g.t, i.satuan)}` };
}
