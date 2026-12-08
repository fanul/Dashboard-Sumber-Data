// Lima kartu angka utama untuk cakupan filter, periode akhir dibanding periode awal.
import { compare, series } from "../calc.js";
import { nf, short, pct, pp, growth, tone, goodTone, esc } from "../fmt.js";
import { state, pair, scopeRows } from "../state.js";
import { PAY, GRACE } from "./tip.js";

const $ = (id) => document.getElementById(id);

function tile({ label, value, title, delta, cls, color }) {
  return `<article class="kpi clay"><i class="bar" style="background:${color}"></i>` +
    `<p class="lb">${esc(label)}</p><p class="v" title="${esc(title)}">${esc(value)}</p>` +
    `<p class="d ${cls}">${esc(delta)}</p></article>`;
}

export function renderKpis() {
  const { a, b } = pair();
  const yA = state.data.periode[a].label, yB = state.data.periode[b].label;
  const m = compare(series(scopeRows()), a, b);
  const vs = `dibanding ${yA}`;
  const share = m.da > 0 ? m.dg / m.da : null;
  const shareText = m.da > 0
    ? `${nf(m.dg)} dari ${nf(m.da)} tambahan TK aktif`
    : `TK aktif turun ${nf(Math.abs(m.da))}`;
  $("kpis").innerHTML = [
    tile({ label: `TK aktif ${yB}`, value: short(m.aB), title: nf(m.aB), delta: `${growth(m.ga)} ${vs}`, cls: goodTone(m.ga), color: "#8b74e8" }),
    tile({ label: `TK membayar ${yB}`, value: short(m.pB), title: nf(m.pB), delta: `${growth(m.gp)} ${vs}`, cls: goodTone(m.gp), color: PAY }),
    tile({ label: `TK grace ${yB}`, value: short(m.gB), title: nf(m.gB), delta: `${growth(m.gg)} ${vs}`, cls: tone(m.gg), color: GRACE }),
    tile({ label: `Rasio grace ${yB}`, value: pct(m.rB), title: `${nf(m.gB)} / ${nf(m.aB)}`, delta: `${pp(m.dpp)} dari ${pct(m.rA)}`, cls: tone(m.dpp), color: GRACE }),
    tile({
      label: "Porsi tambahan TK aktif yang berupa grace",
      value: share == null ? "-" : pct(share, 0), title: shareText,
      delta: shareText, cls: share == null ? "up" : share > 0.5 ? "up" : share < 0 ? "down" : "flat", color: GRACE,
    }),
  ].join("");
}
