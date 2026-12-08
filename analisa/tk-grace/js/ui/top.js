// 15 kantor dengan tambahan TK grace terbesar dalam cakupan filter.
import { nf, tiny, pct, pp } from "../fmt.js";
import { state, pair, scopeMetrics, kanwilName } from "../state.js";
import { bindTips, grads, GRACE } from "./tip.js";
import { openKantor } from "./detail.js";

const $ = (id) => document.getElementById(id);
const W = 520, L = 170, R = 110, ROW = 26, T = 6;
let list = [];

export function renderTop() {
  const { a, b } = pair();
  const per = state.data.periode;
  const all = scopeMetrics();
  const totalUp = all.reduce((s, m) => s + m.dg, 0);
  list = all.filter((m) => m.dg > 0).sort((p, q) => q.dg - p.dg).slice(0, 15);
  if (!list.length) {
    $("top").innerHTML = `<p class="sm">Tidak ada kantor dengan kenaikan TK grace di cakupan ini.</p>`;
    $("top-sub").textContent = "";
    return;
  }
  const max = list[0].dg, H = T + list.length * ROW + 4;
  const sum = list.reduce((s, m) => s + m.dg, 0);
  const bars = list.map((m, i) => {
    const yy = T + i * ROW, w = Math.max(2, (W - L - R) * (m.dg / max));
    return `<g class="hit" tabindex="0" data-tip="${m.k.k}" aria-label="${m.k.n}: tambahan grace ${nf(m.dg)}">` +
      `<rect class="bg" x="0" y="${yy}" width="${W}" height="${ROW}" rx="6"/>` +
      `<text class="lbl" x="${L - 8}" y="${yy + 16}" text-anchor="end">${m.k.n.length > 24 ? m.k.n.slice(0, 23) + "…" : m.k.n}</text>` +
      `<rect class="mark" fill="url(#tpg)" filter="url(#tpsh)" x="${L}" y="${yy + 6}" width="${w}" height="${ROW - 12}" rx="${(ROW - 12) / 2}"/>` +
      `<text x="${L + w + 6}" y="${yy + 16}">+${tiny(m.dg)} · ${pct(m.rB, 0)}</text></g>`;
  }).join("");
  $("top").innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="group" aria-label="Kantor dengan tambahan TK grace terbesar">${grads("tp")}${bars}</svg>`;
  const share = totalUp > 0 ? sum / totalUp : null;
  $("top-sub").textContent = `Tambahan TK grace ${per[a].label} ke ${per[b].label}, dengan rasio grace ${per[b].label} di belakang angka. ` +
    (share == null ? "Total grace di cakupan ini tidak naik." : `Ke-${list.length} kantor ini menyumbang ${pct(share, 0)} dari kenaikan bersih TK grace di cakupan ini.`);
  bindTips($("top"), info, (id) => openKantor(id));
}

function info(id) {
  const m = list.find((p) => p.k.k === id);
  return {
    title: `${m.k.n} (${m.k.k})`,
    rows: [
      { label: "Kanwil", value: kanwilName(m.k.w) },
      { color: GRACE, label: "TK grace", value: `${nf(m.gA)} ke ${nf(m.gB)}` },
      { color: "#8b74e8", label: "TK aktif", value: `${nf(m.aA)} ke ${nf(m.aB)}` },
      { label: "Rasio grace", value: `${pct(m.rA)} ke ${pct(m.rB)} (${pp(m.dpp)})` },
    ],
    note: "Klik untuk detail kantor",
  };
}
