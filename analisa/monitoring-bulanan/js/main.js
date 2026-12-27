// Titik masuk halaman Monitoring Bulanan: muat data.json, pasang komponen, render ulang saat filter berubah.
import { state, subscribe } from "./state.js";
import { esc } from "./fmt.js";
import { semuaTahun, labelBulan } from "./calc.js";
import { initFilters, renderFilters } from "./ui/filters.js";
import { renderTiles } from "./ui/tiles.js";
import { initSidebar } from "./ui/sidebar.js";
import { initChart, renderChart, initChips, renderChips } from "./ui/chart.js";
import { renderTable } from "./ui/table.js";
import { renderUraian } from "./ui/uraian.js";
import { renderNotes, initInfo } from "./ui/info.js";
import { initCsv } from "./ui/csv.js";
import { hideTip } from "./ui/tip.js";

const $ = (id) => document.getElementById(id);

function renderAll() {
  hideTip();
  renderFilters();
  renderTiles();
  renderChips();
  renderChart();
  renderTable();
  renderUraian();
}

async function start() {
  try {
    const res = await fetch("data.json", { cache: "no-cache" });
    if (!res.ok) throw new Error(`data.json tidak bisa dimuat (${res.status})`);
    state.data = await res.json();
  } catch (err) {
    const hint = location.protocol === "file:" ? " Buka lewat server http, misalnya python3 -m http.server." : "";
    $("subjudul").textContent = "Data gagal dimuat.";
    $("tiles").removeAttribute("aria-busy");
    $("tiles").innerHTML = `<div class="empty" style="grid-column:1/-1">${esc(err.message)}.${esc(hint)}</div>`;
    return;
  }
  state.acuan = state.data.bulan.length - 1;
  state.tahun = new Set(semuaTahun());
  $("subjudul").textContent = `Data internal bulanan periode ${labelBulan(0)} sampai ${labelBulan(state.acuan)}. Setiap garis mewakili satu tahun.`;
  initSidebar();
  initFilters();
  initChart();
  initChips();
  initInfo();
  initCsv();
  renderNotes();
  renderAll();
  subscribe(renderAll);
}

start();
