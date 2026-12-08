// Sebaran kantor: rasio grace periode awal (x) dan akhir (y). Titik di atas garis diagonal memburuk.
import { MIN_TK, spearman } from "../calc.js";
import { nf, pct, pp } from "../fmt.js";
import { state, pair, scopeMetrics, kanwilName } from "../state.js";
import { bindTips, grads, PAY, GRACE } from "./tip.js";
import { openKantor } from "./detail.js";

const $ = (id) => document.getElementById(id);
const W = 520, H = 400, L = 48, R = 16, T = 16, B = 44;
let pts = [];

export function renderScatter() {
  const { a, b } = pair();
  const per = state.data.periode;
  pts = scopeMetrics().filter((m) => m.aA >= MIN_TK && m.aB >= MIN_TK);
  const max = Math.min(1, Math.ceil(Math.max(0.2, ...pts.flatMap((m) => [m.rA, m.rB])) * 10) / 10);
  const x = (v) => L + (W - L - R) * (v / max), y = (v) => H - B - (H - T - B) * (v / max);
  const big = Math.max(1, ...pts.map((m) => m.aB));
  let g = "";
  for (let v = 0; v <= max + 1e-9; v += 0.1) {
    g += `<line x1="${x(v)}" x2="${x(v)}" y1="${T}" y2="${H - B}"/><line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/>` +
      `<text x="${x(v)}" y="${H - B + 16}" text-anchor="middle">${Math.round(v * 100)}%</text>` +
      `<text x="${L - 6}" y="${y(v) + 4}" text-anchor="end">${Math.round(v * 100)}%</text>`;
  }
  const dots = [...pts].sort((p, q) => q.aB - p.aB).map((m) => {
    const r = 3.5 + 9 * Math.sqrt(m.aB / big), hot = m.flags.includes("lonjak");
    return `<g class="hit" tabindex="0" data-tip="${m.k.k}" aria-label="${m.k.n}: rasio ${pct(m.rA)} ke ${pct(m.rB)}">` +
      `<circle cx="${x(m.rA)}" cy="${y(m.rB)}" r="${Math.max(12, r + 4)}" fill="transparent"/>` +
      `<circle class="dot" fill="url(#sc${hot ? "dg" : "dp"})" cx="${x(m.rA)}" cy="${y(m.rB)}" r="${r}" fill-opacity=".9"/></g>`;
  }).join("");
  $("scatter").innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="group" aria-label="Sebaran rasio grace kantor">${grads("sc")}` +
    `<g class="grid">${g}</g><line class="ref" x1="${x(0)}" y1="${y(0)}" x2="${x(max)}" y2="${y(max)}"/>` +
    `<text x="${x(max) - 4}" y="${y(max) + 16}" text-anchor="end">sama dengan ${per[a].label}</text>` +
    `<text x="${L + 6}" y="${T + 12}">Memburuk</text><text x="${W - R - 6}" y="${H - B - 8}" text-anchor="end">Membaik</text>` +
    `${dots}<text class="lbl" x="${(L + W - R) / 2}" y="${H - 6}" text-anchor="middle">Rasio grace ${per[a].label}</text>` +
    `<text class="lbl" transform="translate(12 ${(T + H - B) / 2}) rotate(-90)" text-anchor="middle">Rasio grace ${per[b].label}</text></svg>`;
  const worse = pts.filter((m) => m.dpp > 0).length;
  const rho = spearman(pts.map((m) => m.rA), pts.map((m) => m.rB));
  $("sc-sub").innerHTML = `${nf(pts.length)} kantor dengan TK aktif minimal ${nf(MIN_TK)} di kedua periode. ` +
    `${nf(worse)} kantor memburuk, ${nf(pts.length - worse)} membaik atau tetap. Korelasi peringkat ${rho == null ? "-" : nf(rho, 2)}. ` +
    `Ukuran titik mengikuti TK aktif. <span class="legend" style="display:inline-flex"><span><i style="background:${GRACE}"></i>Lonjakan 20 pp atau lebih</span> <span><i style="background:${PAY}"></i>Kantor lain</span></span>`;
  bindTips($("scatter"), info, (id) => openKantor(id));
}

function info(id) {
  const m = pts.find((p) => p.k.k === id);
  return {
    title: `${m.k.n} (${m.k.k})`,
    rows: [
      { label: "Kanwil", value: kanwilName(m.k.w) },
      { color: "#8b74e8", label: "TK aktif", value: `${nf(m.aA)} ke ${nf(m.aB)}` },
      { color: GRACE, label: "TK grace", value: `${nf(m.gA)} ke ${nf(m.gB)}` },
      { label: "Rasio grace", value: `${pct(m.rA)} ke ${pct(m.rB)} (${pp(m.dpp)})` },
    ],
    note: "Klik untuk detail kantor",
  };
}
