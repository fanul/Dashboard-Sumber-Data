// Batang bertumpuk bergaya clay per tahun: TK membayar (bawah) dan TK grace (atas), rasio di atas batang.
import { series } from "../calc.js";
import { nf, tiny, pct, signed } from "../fmt.js";
import { state, pair, scopeRows } from "../state.js";
import { bindTips } from "./tip.js";
import { openDialog } from "./detail.js";
import { PASTEL } from "./icons.js";

const $ = (id) => document.getElementById(id);
const PAY = "var(--pay)", GRACE = "var(--grace)";
let s = null;

export function renderTrend() {
  s = series(scopeRows());
  const per = state.data.periode;
  const { a, b } = pair();
  const max = Math.max(1, ...s.a);
  const cols = per.map((p, i) => {
    const pay = s.a[i] - s.g[i], h = (s.a[i] / max) * 100;
    const r = s.a[i] ? s.g[i] / s.a[i] : null;
    const off = i !== a && i !== b ? " off" : "";
    const gSeg = s.g[i] > 0
      ? `<i class="seg g${pay > 0 ? "" : " solo"}" style="flex:${s.g[i]}">${s.g[i] / max > 0.07 ? tiny(s.g[i]) : ""}</i>` : "";
    const pSeg = pay > 0
      ? `<i class="seg p${s.g[i] > 0 ? "" : " solo"}" style="flex:${pay}">${pay / max > 0.07 ? tiny(pay) : ""}</i>` : "";
    return `<button class="col${off}" data-tip="${i}" aria-label="${p.label}: TK aktif ${nf(s.a[i])}, grace ${nf(s.g[i])}, rasio ${pct(r)}">` +
      `<span class="bt">${pct(r)}</span><span class="stack" style="height:calc(${h}% - 34px)">${gSeg}${pSeg}</span>` +
      `<span class="yl">${p.label}</span></button>`;
  }).join("");
  $("trend").innerHTML = `<div class="stk" style="--n:${per.length}">${cols}</div>`;
  $("lg-trend").innerHTML = `<span><i style="background:${PAY}"></i>TK membayar</span><span><i style="background:${GRACE}"></i>TK grace</span>` +
    `<span class="sm">Batang pudar berada di luar perbandingan terpilih</span>`;
  bindTips($("trend"), info, pick);
}

function info(id) {
  const i = Number(id), p = state.data.periode[i];
  const prev = i > 0 ? s.a[i] - s.a[i - 1] : null;
  return {
    title: `blth ${p.blth}`,
    rows: [
      { color: "#b6a5f5", label: "TK aktif", value: nf(s.a[i]) },
      { color: "#8b74e8", label: "TK membayar", value: nf(s.a[i] - s.g[i]) },
      { color: "#f0874a", label: "TK grace", value: nf(s.g[i]) },
      { label: "Rasio grace", value: pct(s.a[i] ? s.g[i] / s.a[i] : null) },
    ],
    note: prev == null ? "Klik untuk detail" : `Perubahan TK aktif dari tahun sebelumnya ${signed(prev)}. Klik untuk detail.`,
  };
}

function pick(id) {
  const i = Number(id), p = state.data.periode[i];
  const rows = [0, 1, 2].map((j) => ({ y: state.data.periode[j].label, a: s.a[j], g: s.g[j] }));
  const tr = rows.map((r) => `<tr${r.y === p.label ? ' class="tot"' : ""}><td>${r.y}</td><td>${nf(r.a)}</td><td>${nf(r.a - r.g)}</td><td>${nf(r.g)}</td><td>${pct(r.a ? r.g / r.a : null)}</td></tr>`).join("");
  openDialog({
    icon: "users", accent: PASTEL.ungu, title: `TK aktif ${p.label}`, subtitle: `blth ${p.blth}`,
    html: `<div class="big">${nf(s.a[i])}</div><p class="unit">TK aktif, terdiri dari ${nf(s.a[i] - s.g[i])} membayar dan ${nf(s.g[i])} grace</p>` +
      `<table><thead><tr><th>Tahun</th><th>Aktif</th><th>Membayar</th><th>Grace</th><th>Rasio</th></tr></thead><tbody>${tr}</tbody></table>`,
  });
}
