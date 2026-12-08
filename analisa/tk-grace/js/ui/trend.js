// Batang bertumpuk per tahun: TK membayar (bawah) dan TK grace (atas), rasio di atas batang.
import { series } from "../calc.js";
import { nf, short, pct } from "../fmt.js";
import { state, pair, scopeRows } from "../state.js";
import { bindTips, PAY, GRACE } from "./tip.js";

const $ = (id) => document.getElementById(id);
const W = 560, H = 380, L = 56, R = 12, T = 34, B = 30;

function niceMax(v) {
  const p = 10 ** Math.floor(Math.log10(v || 1));
  return Math.ceil(v / p / 2) * p * 2;
}

let cache = null;

export function renderTrend() {
  const s = series(scopeRows());
  const per = state.data.periode;
  const { a, b } = pair();
  const max = niceMax(Math.max(...s.a));
  const y = (v) => T + (H - T - B) * (1 - v / max);
  const slot = (W - L - R) / per.length, bw = Math.min(86, slot * 0.5);
  let g = "";
  for (let t = 0; t <= 4; t++) {
    const v = (max / 4) * t;
    g += `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/><text x="${L - 8}" y="${y(v) + 4}" text-anchor="end">${short(v)}</text>`;
  }
  let bars = "";
  per.forEach((p, i) => {
    const x = L + slot * i + (slot - bw) / 2, pay = s.a[i] - s.g[i];
    const yTop = y(s.a[i]), yMid = y(pay), base = y(0);
    const dim = i === a || i === b ? 1 : 0.45;
    const r = s.a[i] ? s.g[i] / s.a[i] : null;
    const payH = Math.max(0, base - yMid), grH = Math.max(0, yMid - yTop - 2);
    bars += `<g class="hit" tabindex="0" role="img" data-tip="${i}" aria-label="${p.label}: TK aktif ${nf(s.a[i])}, grace ${nf(s.g[i])}, rasio ${pct(r)}" opacity="${dim}">` +
      `<rect class="bg" x="${x - 10}" y="${T - 24}" width="${bw + 20}" height="${H - T - B + 24}" rx="10"/>` +
      `<rect class="mark pay" x="${x}" y="${yMid}" width="${bw}" height="${payH}"/>` +
      (grH > 0 ? `<path class="mark grc" d="M${x},${yMid - 2}V${yTop + 4}q0,-4 4,-4h${bw - 8}q4,0 4,4V${yMid - 2}z"/>` : "") +
      (payH > 22 ? `<text x="${x + bw / 2}" y="${yMid + 16}" text-anchor="middle" fill="#fff" style="fill:#fff">${short(pay)}</text>` : "") +
      (grH > 22 ? `<text x="${x + bw / 2}" y="${yTop + 16}" text-anchor="middle" class="lbl">${short(s.g[i])}</text>` : "") +
      `<text class="val" x="${x + bw / 2}" y="${yTop - 8}" text-anchor="middle">${pct(r)}</text>` +
      `<text x="${x + bw / 2}" y="${H - 10}" text-anchor="middle" class="lbl">${p.label}</text></g>`;
  });
  $("trend").innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="group" aria-label="Tren TK aktif, membayar, dan grace">` +
    `<g class="grid">${g}</g><line class="axis" x1="${L}" x2="${W - R}" y1="${y(0)}" y2="${y(0)}"/>${bars}</svg>`;
  $("lg-trend").innerHTML = `<span><i style="background:${PAY}"></i>TK membayar</span><span><i style="background:${GRACE}"></i>TK grace</span><span class="sm">Batang pudar berada di luar perbandingan terpilih</span>`;
  cache = s;
  bindTips($("trend"), info);
}

function info(id) {
  const i = Number(id), s = cache, p = state.data.periode[i];
  const prev = i > 0 ? s.a[i] - s.a[i - 1] : null;
  return {
    title: `blth ${p.blth}`,
    rows: [
      { color: "#8b74e8", label: "TK aktif", value: nf(s.a[i]) },
      { color: PAY, label: "TK membayar", value: nf(s.a[i] - s.g[i]) },
      { color: GRACE, label: "TK grace", value: nf(s.g[i]) },
      { label: "Rasio grace", value: pct(s.a[i] ? s.g[i] / s.a[i] : null) },
    ],
    note: prev == null ? "" : `Perubahan TK aktif dari tahun sebelumnya: ${prev > 0 ? "+" : ""}${nf(prev)}`,
  };
}
