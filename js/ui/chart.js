// Grafik batang tahunan untuk indikator terpilih.
import { esc, full, short, isPercent } from "../format.js";
import { state, currentIndicator } from "../state.js";
import { $ } from "./dom.js";

function bar(ind, cell, j, top) {
  if (cell.nilai == null) return '<span class="bar na"></span>';
  const color = j === state.dy ? ind.aksen : `color-mix(in srgb,${ind.aksen} 52%,#fff)`;
  const height = Math.max(3, (cell.nilai / top) * 80);
  return `<span class="bar" style="--bc:${color};height:${height}%"></span>`;
}

function column(ind, cell, j, top) {
  const p = state.model.periode[j];
  const value = cell.nilai == null ? "tidak ada data" : full(ind, cell.nilai);
  return `<button class="col${j === state.dy ? " on" : ""}" data-i="${state.cur}" data-j="${j}" aria-haspopup="dialog"
    aria-label="${esc(ind.nama)} ${p.panjang}: ${esc(value)}">
    <span class="bt">${esc(short(ind, cell.nilai))}</span>${bar(ind, cell, j, top)}<span class="yl">${p.pendek}</span>
  </button>`;
}

export function renderChart() {
  const ind = currentIndicator();
  $("bt").textContent = ind.nama;
  $("bd").textContent = ind.deskripsi;
  const top = isPercent(ind) ? 100 : Math.max(...ind.seri.map((c) => c.nilai || 0));
  const bars = $("bars");
  bars.style.setProperty("--n", ind.seri.length);
  bars.innerHTML = ind.seri.map((cell, j) => column(ind, cell, j, top)).join("");
}
