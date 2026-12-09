// Titik masuk halaman Target Nasional: muat hasil uji dan proyeksi dari API, pasang komponen, render ulang saat pilihan berubah.
import { state, subscribe, update } from "../core/state.js";
import { nasional, tahunAktif } from "../core/api.js";
import { esc } from "../core/fmt.js";
import { initSidebar } from "../ui/sidebar.js";
import { initDialog } from "../ui/detail.js";
import { hideTip } from "../ui/tip.js";
import { initFilters, renderFilters } from "./filters.js";
import { renderTiles, initTiles } from "./tiles.js";
import { renderChart } from "./chart.js";
import { renderUji, initUji } from "./uji.js";
import { renderGap, initGap } from "./gap.js";
import { renderKunciNasional, initKunciNasional } from "./kunci.js";
import { renderPaket, initPaket } from "./paket.js";
import { renderKomposisi, initKomposisi } from "./komposisi.js";
import { renderMakro } from "./makro.js";
import { renderPeserta } from "./peserta.js";
import { initMethod } from "./notes.js";
import { initNaskah } from "../ui/naskah.js";
import { hasilNasional } from "./naskah-hasil.js";

const $ = (id) => document.getElementById(id);

function renderAll(_s, changed = []) {
  if (changed.includes("tahun")) return load();
  hideTip();
  renderFilters();
  renderTiles();
  renderChart();
  renderGap();
  renderKunciNasional();
  renderPaket();
  renderKomposisi();
  renderPeserta();
  renderUji();
  renderMakro();
}

export async function load() {
  try {
    update({ data: await nasional(state.tahun) });
  } catch (err) {
    $("subjudul").textContent = "Data gagal dimuat.";
    $("tiles").removeAttribute("aria-busy");
    $("tiles").innerHTML = `<div class="empty" style="grid-column:1/-1">${esc(err.message)}. Jalankan aplikasi dengan start.sh atau start.bat.</div>`;
    return false;
  }
  $("subjudul").textContent = `Simulasi ${state.data.tahun_target}: lapisan teknikal dari uji statistik greedy atas seri LPP, ` +
    "lalu lapisan makro dan geopolitik bila data eksternal tersedia. " +
    (state.data.tahun_target === state.data.tahun_ick ? "Target dari ICK." : "Target tahun ini dari kunci target nasional (ICK hanya untuk " + state.data.tahun_ick + ").");
  return true;
}

async function start() {
  Object.assign(state, { tahun: tahunAktif(), ind: "tk_jkk", lap: "teknikal" });
  if (!(await load())) return;
  initSidebar();
  initDialog();
  initFilters();
  initTiles();
  initGap();
  initKunciNasional(async () => { if (await load()) update({ data: state.data, t: Date.now() }); });
  initPaket();
  initKomposisi();
  initUji();
  initMethod();
  initNaskah(hasilNasional);
  renderAll();
  subscribe(renderAll);
}

start();
