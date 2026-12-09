// Kartu ringkasan breakdown: target nasional, baseline, gap, dan cakupan filter kanwil.
import { state } from "../core/state.js";
import { val, full, pct, nf, esc } from "../core/fmt.js";
import { icon, PASTEL } from "../ui/icons.js";
import { scoped, NAMA } from "./filters.js";

const $ = (id) => document.getElementById(id);

export function renderTiles() {
  const d = state.data, s = d.indikator === "iuran" ? "rupiah" : "orang", n = d.nasional;
  const rows = scoped(d.kantor), sum = (k) => rows.reduce((t, r) => t + r[k], 0), j = d.jakon;
  const defs = j ? [
    { c: "pink", ic: "target", lb: `Target TK aktif total ${d.tahun}`, v: j.target_total, ch: `Non-Jakon ${val(n.target, s)} + Jakon ${val(j.target, s)}` },
    { c: "ungu", ic: "grow", lb: `Proyeksi ${d.lapisan} ${d.tahun}`, v: n.baseline + j.baseline, ch: `${pct((n.baseline + j.baseline) / j.target_total)} dari target` },
    { c: "oranye", ic: "split", lb: "Gap yang dibagi", v: j.target_total - n.baseline - j.baseline,
      ch: `Non-Jakon ${val(n.gap, s)} + Jakon ${val(j.target - j.baseline, s)}`, bad: n.gap > 0 },
    { c: "biru", ic: "bld", lb: state.kw ? `Target total Kanwil ${state.kw}` : "Jumlah target total kantor", v: sum("target_total"),
      ch: `${nf(rows.filter((r) => r.target_total > 0).length)} kantor, Jakon ${val(sum("target_jakon"), s)}` },
  ] : [
    { c: "pink", ic: "target", lb: `Target nasional ${d.tahun}`, v: n.target, ch: NAMA[d.indikator] },
    { c: "ungu", ic: "grow", lb: `Proyeksi ${d.lapisan} ${d.tahun}`, v: n.baseline, ch: `${pct(n.baseline / n.target)} dari target` },
    { c: "oranye", ic: "split", lb: "Gap yang dibagi", v: n.gap, ch: n.gap > 0 ? "Target di atas proyeksi" : "Tidak ada gap positif", bad: n.gap > 0 },
    { c: "biru", ic: "bld", lb: state.kw ? `Target Kanwil ${state.kw}` : "Jumlah target kantor", v: sum("target"),
      ch: `${nf(rows.filter((r) => r.realisasi > 0).length)} kantor, gap ${val(sum("alokasi_gap"), s)}` },
  ];
  $("tiles").removeAttribute("aria-busy");
  $("tiles").innerHTML = defs.map((x, i) => {
    const p = PASTEL[x.c];
    return `<div class="tile" style="--a:${p.aksen};--t:${p.latar};--n:${i}"><div class="ico">${icon(x.ic)}</div>` +
      `<p class="lb">${esc(x.lb)}</p><span class="num" title="${esc(full(x.v, s))}">${esc(val(x.v, s))}</span>` +
      `<span class="ch${x.bad ? " dn" : ""}">${esc(x.ch)}</span></div>`;
  }).join("");
}
