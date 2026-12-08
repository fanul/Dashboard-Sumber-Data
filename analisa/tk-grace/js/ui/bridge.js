// Asal tambahan TK aktif per kanwil: perubahan TK membayar dan TK grace, batang mendatar dari nol.
import { byKanwil } from "../calc.js";
import { nf, tiny, pct, growth } from "../fmt.js";
import { state, update, pair, baseRows } from "../state.js";
import { bindTips, grads, PAY, GRACE } from "./tip.js";

const $ = (id) => document.getElementById(id);
const W = 560, L = 120, R = 64, ROW = 36, T = 22;
let rows = [];

export function renderBridge() {
  const { a, b } = pair();
  const per = state.data.periode;
  rows = byKanwil(baseRows(), state.data.kanwil, a, b).sort((x, y) => y.dg - x.dg);
  const ext = Math.max(1, ...rows.flatMap((w) => [Math.abs(w.dp), Math.abs(w.dg)]));
  const H = T + rows.length * ROW + 24;
  const x0 = L + (W - L - R) * (Math.min(0, ...rows.flatMap((w) => [w.dp, w.dg])) < 0 ? 0.35 : 0);
  const sc = (v) => (v >= 0 ? (W - R - x0) : (x0 - L)) * (Math.abs(v) / ext);
  const bar = (v, yy, cls) => {
    const w = Math.max(1.5, sc(v));
    return `<rect class="mark" fill="url(#br${cls === "pay" ? "p" : "g"})" filter="url(#brsh)" x="${v >= 0 ? x0 : x0 - w}" y="${yy}" width="${w}" height="11" rx="5.5"/>`;
  };
  let body = "";
  rows.forEach((w, i) => {
    const yy = T + i * ROW, on = !state.kw || state.kw === w.kode;
    const label = (v, yv) => `<text x="${v >= 0 ? x0 + sc(v) + 6 : x0 - sc(v) - 6}" y="${yv + 10}" text-anchor="${v >= 0 ? "start" : "end"}">${v > 0 ? "+" : ""}${tiny(v)}</text>`;
    body += `<g class="hit" tabindex="0" data-tip="${w.kode}" opacity="${on ? 1 : 0.35}" aria-label="${w.nama}: TK membayar ${nf(w.dp)}, TK grace ${nf(w.dg)}">` +
      `<rect class="bg" x="0" y="${yy - 4}" width="${W}" height="${ROW}" rx="8"/>` +
      `<text class="lbl" x="${L - 10}" y="${yy + 16}" text-anchor="end">${w.nama}</text>` +
      bar(w.dp, yy, "pay") + bar(w.dg, yy + 13, "grc") + label(w.dp, yy) + label(w.dg, yy + 13) + `</g>`;
  });
  $("bridge").innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="group" aria-label="Perubahan TK membayar dan TK grace per kanwil">${grads("br")}` +
    `<line class="axis" x1="${x0}" x2="${x0}" y1="${T - 8}" y2="${H - 20}"/>${body}` +
    `<text x="${x0}" y="${H - 4}" text-anchor="middle">0</text></svg>`;
  $("lg-bridge").innerHTML = `<span><i style="background:${PAY}"></i>Perubahan TK membayar</span><span><i style="background:${GRACE}"></i>Perubahan TK grace</span>`;
  $("bridge-sub").textContent = `Perubahan ${per[a].label} ke ${per[b].label}, diurutkan dari tambahan grace terbesar. Batang ungu di kiri nol berarti TK yang membayar berkurang.`;
  bindTips($("bridge"), info, (id) => update({ kw: state.kw === Number(id) ? 0 : Number(id) }));
}

function info(id) {
  const w = rows.find((r) => r.kode === Number(id));
  return {
    title: w.nama,
    rows: [
      { color: "#8b74e8", label: "Perubahan TK aktif", value: `${w.da > 0 ? "+" : ""}${nf(w.da)} (${growth(w.ga)})` },
      { color: PAY, label: "Perubahan TK membayar", value: `${w.dp > 0 ? "+" : ""}${nf(w.dp)} (${growth(w.gp)})` },
      { color: GRACE, label: "Perubahan TK grace", value: `${w.dg > 0 ? "+" : ""}${nf(w.dg)} (${growth(w.gg)})` },
      { label: "Rasio grace", value: `${pct(w.rA)} ke ${pct(w.rB)}` },
    ],
    note: state.kw === w.kode ? "Klik lagi untuk melepas filter kanwil" : "Klik untuk memfilter halaman ke kanwil ini",
  };
}
