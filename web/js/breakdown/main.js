// Titik masuk halaman Breakdown Target: ambil alokasi dari API setiap indikator, metode, atau lapisan berubah.
import { state, subscribe, update } from "../core/state.js";
import { breakdown, metode, tahunAktif } from "../core/api.js";
import { esc } from "../core/fmt.js";
import { initSidebar } from "../ui/sidebar.js";
import { initDialog } from "../ui/detail.js";
import { hideTip } from "../ui/tip.js";
import { initFilters, renderFilters } from "./filters.js";
import { renderTiles } from "./tiles.js";
import { renderKanwil, initKanwil } from "./kanwil.js";
import { renderKantor, initKantor } from "./kantor.js";
import { initCsv } from "./csv.js";
import { renderNotes, initMethod } from "./notes.js";
import { renderLokal } from "./lokal.js";
import { initNaskah } from "../ui/naskah.js";
import { hasilBreakdown } from "./naskah-hasil.js";

const $ = (id) => document.getElementById(id);
const FETCH = ["ind", "met", "lap", "dasar", "tahun"];
const TABLE = ["q", "page", "sortKc"];

async function fetchData() {
  try {
    update({ data: await breakdown(state.ind, state.met, state.lap, state.dasar, state.tahun) });
  } catch (err) {
    $("subjudul").textContent = "Data gagal dimuat.";
    $("tiles").innerHTML = `<div class="empty" style="grid-column:1/-1">${esc(err.message)}. Jalankan aplikasi dengan start.sh atau start.bat.</div>`;
  }
}

function renderAll(_s, changed = []) {
  if (changed.some((k) => FETCH.includes(k))) return fetchData();
  hideTip();
  renderFilters();
  if (changed.length && changed.every((k) => TABLE.includes(k))) return renderKantor();
  renderTiles();
  renderKanwil();
  renderKantor();
  renderNotes();
  renderLokal();
}

async function start() {
  Object.assign(state, { tahun: tahunAktif(), ind: "tk_jkk", met: "proporsional", lap: "teknikal", dasar: "porsi", kw: "", q: "", page: 0,
    sortKc: { key: "alokasi_gap", dir: "desc" }, metode: await metode().catch(() => ({})) });
  await fetchData();
  if (!state.data) return;
  initSidebar();
  initDialog();
  initFilters();
  initKanwil();
  initKantor();
  initCsv();
  initMethod();
  initNaskah(hasilBreakdown);
  renderAll();
  subscribe(renderAll);
}

start();
