// Grafik garis SVG: riwayat LPP, proyeksi teknikal dengan rentang 80%, proyeksi makro, target tiap tahun, dan garis gap.
import { state } from "../core/state.js";
import { val, full, tiny, rp, esc } from "../core/fmt.js";
import { bindTips } from "../ui/tip.js";
import { PASTEL, WARNA } from "../ui/icons.js";
import { ind } from "./filters.js";
import { TGT, RKAT, targetTitik, gapSvg, compact, persen } from "./targets.js";

const $ = (id) => document.getElementById(id);
const W = 900, H = 350, L = 64, R = 24, T = 46, B = 36;
const MK = "#f0874a";
let pts = [];

const short = (v, s) => (s === "rupiah" ? rp(v).replace("Rp", "") : tiny(v));

function makroProj(i) {
  const h = state.data.makro.hasil?.[i.key];
  return state.lap === "makro" && h?.proyeksi ? h.proyeksi : null;
}

export function renderChart() {
  const i = ind(), pr = i.proyeksi, mk = makroProj(i);
  const col = PASTEL[WARNA[i.key]].aksen;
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
  pts = [];
  const dot = (yr, v, c, lab, g, r = 5.5) => { pts.push({ yr, v, lab, g, c }); const k = pts.length - 1;
    return `<g class="hit" tabindex="0" data-tip="${k}"><circle class="dot" cx="${x(yr) + (c === RKAT ? 3 : 0)}" cy="${y(v)}" r="${r}" fill="${c}"/></g>`; };
  let svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(i.nama)}: riwayat dan proyeksi">` +
    `<g class="grid">${ticks.map((t) => `<line x1="${L}" x2="${W - R}" y1="${y(t)}" y2="${y(t)}"/>`).join("")}</g>` +
    ticks.map((t) => `<text x="${L - 8}" y="${y(t) + 4}" text-anchor="end">${short(t, i.satuan)}</text>`).join("") +
    years.filter((yr, k) => k % Math.ceil(years.length / 14) === 0 || yr === years.at(-1))
      .map((yr) => `<text x="${x(yr)}" y="${H - 12}" text-anchor="middle">${yr}</text>`).join("") +
    `<line class="ref" x1="${x(lastY + 0.5)}" x2="${x(lastY + 0.5)}" y1="${T}" y2="${H - B}"/>` +
    `<path d="${band(pr)}" fill="${col}" opacity=".14"/>` +
    `<path class="mark" d="${line(i.riwayat.tahun, i.riwayat.nilai)}" fill="none" stroke="${col}" stroke-width="3.5" stroke-linecap="round"/>` +
    `<path class="mark" d="${line([lastY, ...pr.tahun], [lastV, ...pr.nilai])}" fill="none" stroke="${col}" stroke-width="3" stroke-dasharray="7 6"/>`;
  if (mk) svg += `<path class="mark" d="${line([lastY, ...mk.tahun], [lastV, ...mk.nilai])}" fill="none" stroke="${MK}" stroke-width="3" stroke-dasharray="2 6" stroke-linecap="round"/>`;
  svg += gapSvg(tg, x, y, i.satuan, dot, [L, W - R]);
  svg += i.riwayat.tahun.map((yr, j) => dot(yr, i.riwayat.nilai[j], col, `Realisasi (${i.riwayat.sumber[j]})`)).join("");
  svg += pr.tahun.map((yr, j) => dot(yr, pr.nilai[j], "#fff", `Proyeksi teknikal ${pr.model}`)).join("");
  if (mk) svg += mk.tahun.map((yr, j) => dot(yr, mk.nilai[j], MK, "Proyeksi makro")).join("");
  $("chart").innerHTML = `${svg}</svg>`;
  $("chart").querySelectorAll("circle[fill='#fff']").forEach((c) => c.setAttribute("stroke", col));
  $("ch-title").textContent = `${i.nama}: riwayat, proyeksi, dan target`;
  $("ch-sub").textContent = `Garis utuh realisasi LPP ${i.riwayat.tahun[0]} sampai ${lastY}; garis putus proyeksi model ${pr.model} ` +
    `dengan rentang 80% dari galat backtest. Titik merah muda adalah target ICK penetapan DJSN (${state.data.tahun_ick} basis KPJ) atau isian Anda; ` +
    `titik ungu kecil adalah target RKAT dari LPP sebagai acuan tambahan. Garis putus vertikal menunjukkan selisih realisasi atau proyeksi terhadap target.` + (state.lap === "makro" && !mk ? " Proyeksi makro belum tersedia." : "");
  $("lg-chart").innerHTML = `<span><i style="background:${col}"></i>Realisasi</span><span><i style="background:${col};opacity:.4"></i>Proyeksi teknikal</span>` +
    (mk ? `<span><i style="background:${MK}"></i>Proyeksi makro</span>` : "") +
    (tg.ick.length ? `<span><i style="background:${TGT}"></i>Target ICK</span>` : "") +
    (tg.rkat.length ? `<span><i style="background:${RKAT}"></i>Target RKAT (LPP)</span>` : "");
  bindTips($("chart"), (k) => {
    const p = pts[Number(k)];
    if (p.g) return { title: `${p.g.label} ${p.yr}`, rows: [{ color: p.c, label: p.g.label, value: val(p.g.t, i.satuan) },
      { color: col, label: p.g.jenis, value: val(p.g.v, i.satuan) },
      { color: p.g.selisih < 0 ? "var(--up)" : "var(--down)", label: "Selisih", value: `${compact(p.g.selisih, i.satuan)} (${persen(p.g.pct)})` }],
      note: `${p.g.src}. Target ${full(p.g.t, i.satuan)}` };
    return { title: `${p.yr}`, rows: [{ color: col, label: i.nama, value: val(p.v, i.satuan) }], note: `${p.lab}. ${full(p.v, i.satuan)}` };
  });
}
