// Grafik garis SVG bergaya clay dasbor: garis "tabung" bergradasi dengan bayangan dan kilap, titik 3D bergradasi radial,
// area bergradasi, rentang proyeksi 80%, proyeksi makro, penanda target ICK dan RKAT, dan satu anotasi gap untuk tahun simulasi.
// Setiap tahun adalah satu kolom: titik mana pun di tahun itu menampilkan rincian yang sama.
import { state } from "../core/state.js";
import { tiny, rp, esc } from "../core/fmt.js";
import { bindTips } from "../ui/tip.js";
import { PASTEL, WARNA } from "../ui/icons.js";
import { clayDefs, tube } from "../ui/clay.js";
import { ind } from "./filters.js";
import { TGT, RKAT, targetTitik, gapSvg } from "./targets.js";
import { infoTahun } from "./chart-tip.js";

const $ = (id) => document.getElementById(id);
const W = 900, H = 350, L = 64, R = 24, T = 52, B = 36, PX = "tl";
const MK = PASTEL.oranye.aksen;
let ctx = null;

const short = (v, s) => (s === "rupiah" ? rp(v).replace("Rp", "") : tiny(v));

function makroProj(i) {
  const h = state.data.makro.hasil?.[i.key];
  return state.lap === "makro" && h?.proyeksi ? h.proyeksi : null;
}

/** Area bawah garis realisasi: gradasi aksen ke latar. */
const areaDef = (c) => `<defs><linearGradient id="${PX}-ar" x1="0" x2="0" y1="0" y2="1">` +
  `<stop offset="0" stop-color="${c.aksen}" stop-opacity=".34"/><stop offset="1" stop-color="${c.latar}" stop-opacity="0"/></linearGradient></defs>`;

/** Titik 3D: bola bergradasi radial untuk realisasi, makro, dan ICK; cincin bergradasi untuk proyeksi dan RKAT. */
function dot(x, y, kind, pair) {
  const sh = `filter="url(#${PX}sh)"`;
  if (kind === "proj") return `<circle class="dot" cx="${x}" cy="${y}" r="6" style="fill:var(--card);stroke:url(#${PX}V-${pair});stroke-width:3" ${sh}/>`;
  if (kind === "rkat") return `<circle class="dot" cx="${x}" cy="${y}" r="5" style="fill:var(--card);stroke:${RKAT};stroke-width:2.5" ${sh}/>`;
  const p = kind === "ick" ? "pink" : kind === "makro" ? "oranye" : pair, r = kind === "ick" ? 7 : 6.5;
  return `<circle class="dot" cx="${x}" cy="${y}" r="${r}" fill="url(#${PX}R-${p})" ${sh}/>`;
}

/** Arsir tahun yang tidak sebanding dan tidak dipakai model (Jakon open polis sebelum 2021), dengan labelnya. */
function arsir(pt, x, step) {
  if (!pt) return "";
  const x0 = L - 6, x1 = x(pt.sampai) + step / 2, k = PASTEL.kuning;
  return `<rect x="${x0}" y="${T - 14}" width="${x1 - x0}" height="${H - B - T + 14}" rx="12" fill="${k.latar}" stroke="${k.aksen}" stroke-opacity=".5" stroke-dasharray="5 5"/>` +
    `<text x="${(x0 + x1) / 2}" y="${T - 22}" text-anchor="middle" style="fill:${k.aksen};font-weight:800">${esc(pt.label)}: tidak dipakai proyeksi</text>`;
}

export function renderChart() {
  const i = ind(), pr = i.proyeksi, mk = makroProj(i), th = state.data.tahun_target;
  const pair = WARNA[i.key], c = PASTEL[pair], col = c.aksen;
  const years = [...i.riwayat.tahun, ...pr.tahun];
  const tg = targetTitik(i, pr, mk);
  const all = [...i.riwayat.nilai, ...pr.atas, ...pr.bawah, ...tg.ick.map((g) => g.t), ...tg.rkat.map((g) => g.t), ...(mk ? mk.atas : [])].filter((v) => v != null);
  const max = Math.max(...all) * 1.05, min = Math.min(0, ...all);
  const x = (y) => L + ((y - years[0]) / (years.at(-1) - years[0])) * (W - L - R);
  const y = (v) => T + (1 - (v - min) / (max - min)) * (H - T - B);
  const step = (W - L - R) / (years.length - 1);
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => min + f * (max - min));
  const line = (xs, vs) => xs.map((yr, j) => `${j ? "L" : "M"}${x(yr).toFixed(1)},${y(vs[j]).toFixed(1)}`).join("");
  const lastY = i.riwayat.tahun.at(-1), lastV = i.riwayat.nilai.at(-1);
  const band = (p) => `${line([lastY, ...p.tahun], [lastV, ...p.atas])}L${[...p.tahun].reverse().map((yr, j) =>
    `${x(yr).toFixed(1)},${y([...p.bawah].reverse()[j]).toFixed(1)}`).join("L")}L${x(lastY)},${y(lastV)}Z`;
  const area = `${line(i.riwayat.tahun, i.riwayat.nilai)}L${x(lastY)},${y(min)}L${x(i.riwayat.tahun[0])},${y(min)}Z`;
  ctx = { i, pr, mk, tg, col, mkCol: MK, th };

  // Satu kolom per tahun: latar sorot saat diarahkan, lalu semua titik di tahun itu.
  const kolom = years.map((yr) => {
    const pts = [];
    const ri = i.riwayat.tahun.indexOf(yr), pi = pr.tahun.indexOf(yr), mi = mk ? mk.tahun.indexOf(yr) : -1;
    const rk = tg.rkat.find((g) => g.yr === yr), ic = tg.ick.find((g) => g.yr === yr);
    if (rk) pts.push(dot(x(yr), y(rk.t), "rkat", pair));
    if (ri >= 0) pts.push(dot(x(yr), y(i.riwayat.nilai[ri]), "real", pair));
    if (pi >= 0) pts.push(dot(x(yr), y(pr.nilai[pi]), "proj", pair));
    if (mi >= 0) pts.push(dot(x(yr), y(mk.nilai[mi]), "makro", pair));
    if (ic) pts.push(dot(x(yr), y(ic.t), "ick", pair));
    return `<g class="hit" tabindex="0" data-tip="${yr}" aria-label="${esc(i.nama)} ${yr}">` +
      `<rect class="bg" x="${x(yr) - step / 2 + 2}" y="${T - 14}" width="${step - 4}" height="${H - B - T + 14}" rx="12"/>${pts.join("")}</g>`;
  }).join("");

  let svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(i.nama)}: riwayat, proyeksi, dan target">${clayDefs(PX)}${areaDef(c)}` +
    arsir(i.patahan, x, step) + `<g class="grid">${ticks.map((t) => `<line x1="${L}" x2="${W - R}" y1="${y(t)}" y2="${y(t)}"/>`).join("")}</g>` +
    ticks.map((t) => `<text x="${L - 8}" y="${y(t) + 4}" text-anchor="end">${short(t, i.satuan)}</text>`).join("") +
    years.filter((yr, k) => k % Math.ceil(years.length / 14) === 0 || yr === years.at(-1))
      .map((yr) => `<text x="${x(yr)}" y="${H - 12}" text-anchor="middle">${yr}</text>`).join("") +
    `<line class="ref" x1="${x(lastY + 0.5)}" x2="${x(lastY + 0.5)}" y1="${T}" y2="${H - B}"/>` +
    `<path d="${area}" fill="url(#${PX}-ar)"/>` +
    `<path d="${band(pr)}" fill="url(#${PX}V-${pair})" opacity=".22"/>` +
    tube(line(i.riwayat.tahun, i.riwayat.nilai), PX, pair, { w: 4.5 }) +
    tube(line([lastY, ...pr.tahun], [lastV, ...pr.nilai]), PX, pair, { w: 3.5, dash: "8 7" });
  if (mk) svg += tube(line([lastY, ...mk.tahun], [lastV, ...mk.nilai]), PX, "oranye", { w: 3.5, dash: "2 7" });
  svg += gapSvg(tg.ick.find((g) => g.yr === th), x, y, i.satuan, [L, W - R]);
  $("chart").innerHTML = `${svg}${kolom}</svg>`;
  $("ch-title").textContent = `${i.nama}: riwayat, proyeksi, dan target`;
  $("ch-sub").textContent = `Garis utuh realisasi LPP ${i.riwayat.tahun[0]} sampai ${lastY}; garis putus proyeksi model ${pr.model} ` +
    `dengan rentang 80% dari deviasi-error backtest. Titik merah muda target ICK (${state.data.tahun_ick} basis KPJ) atau isian Anda; cincin abu target RKAT LPP. ` +
    `Angka gap hanya untuk ${th}: target ICK dibanding proyeksi. Arahkan ke kolom tahun mana pun untuk rincian lengkap tahun itu.` +
    (i.patahan ? ` Arsir kuning ${i.riwayat.tahun[0]} sampai ${i.patahan.sampai}: ${i.patahan.keterangan}` : "") +
    (state.lap === "makro" && !mk ? " Proyeksi makro belum tersedia." : "");
  const ball = (a) => `background:radial-gradient(circle at 35% 30%,#fff 0,${a} 70%)`;
  $("lg-chart").innerHTML = `<span><i style="${ball(col)}"></i>Realisasi</span><span><i style="background:var(--card);box-shadow:inset 0 0 0 2.5px ${col}"></i>Proyeksi teknikal</span>` +
    (mk ? `<span><i style="${ball(MK)}"></i>Proyeksi makro</span>` : "") +
    (i.patahan ? `<span><i style="background:${PASTEL.kuning.latar};box-shadow:inset 0 0 0 2px ${PASTEL.kuning.aksen}"></i>${esc(i.patahan.label)} (tidak dipakai proyeksi)</span>` : "") +
    (tg.ick.length ? `<span><i style="${ball(TGT.aksen)}"></i>Target ICK</span>` : "") +
    (tg.rkat.length ? `<span><i style="background:var(--card);box-shadow:inset 0 0 0 2.5px ${RKAT}"></i>Target RKAT (LPP)</span>` : "");
  bindTips($("chart"), (yr) => infoTahun(Number(yr), ctx));
}
