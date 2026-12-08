// Titik masuk halaman Target Nasional: muat hasil uji dan proyeksi dari API, pasang komponen, render ulang saat pilihan berubah.
import { state, subscribe, update } from "../core/state.js";
import { nasional } from "../core/api.js";
import { esc } from "../core/fmt.js";
import { initSidebar } from "../ui/sidebar.js";
import { initDialog } from "../ui/detail.js";
import { hideTip } from "../ui/tip.js";
import { initFilters, renderFilters } from "./filters.js";
import { renderTiles, initTiles } from "./tiles.js";
import { renderChart } from "./chart.js";
import { renderUji } from "./uji.js";
import { renderGap, renderPaket, initGap } from "./gap.js";
import { renderMakro } from "./makro.js";
import { renderNotes, renderSources, initMethod } from "./notes.js";

const $ = (id) => document.getElementById(id);

function renderAll() {
  hideTip();
  renderFilters();
  renderTiles();
  renderChart();
  renderGap();
  renderPaket();
  renderUji();
  renderMakro();
  renderSources();
}

export async function load() {
  try {
    update({ data: await nasional() });
  } catch (err) {
    $("subjudul").textContent = "Data gagal dimuat.";
    $("tiles").removeAttribute("aria-busy");
    $("tiles").innerHTML = `<div class="empty" style="grid-column:1/-1">${esc(err.message)}. Jalankan aplikasi dengan start.sh atau start.bat.</div>`;
    return false;
  }
  $("subjudul").textContent = `Simulasi ${state.data.tahun_target}: lapisan teknikal dari uji statistik greedy atas seri LPP, ` +
    "lalu lapisan makro dan geopolitik bila data eksternal tersedia. Target dari ICK.";
  return true;
}

async function start() {
  Object.assign(state, { ind: "tk_jkk", lap: "teknikal" });
  if (!(await load())) return;
  initSidebar();
  initDialog();
  initFilters();
  initTiles();
  initGap(load);
  initMethod();
  renderNotes();
  renderAll();
  subscribe(renderAll);
}

start();
