// Titik masuk halaman Breakdown Target: ambil alokasi dari API setiap indikator, metode, atau lapisan berubah.
import { state, subscribe, update } from "../core/state.js";
import { breakdown, metode, monteCarlo, tahunAktif } from "../core/api.js";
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
import { renderLokal, renderDasar } from "./lokal.js";
import { renderPorsi } from "./porsi.js";
import { renderMc } from "./montecarlo.js";
import { renderKunci, initKunci } from "./kunci.js";
import { initNaskah } from "../ui/naskah.js";
import { hasilBreakdown } from "./naskah-hasil.js";

const $ = (id) => document.getElementById(id);
const FETCH = ["ind", "met", "lap", "dasar", "tahun", "model", "rumus", "kunciVer"];
let nomor = 0;
const TABLE = ["q", "page", "sortKc"];

async function fetchData() {
  try {
    const a = [state.ind, state.met, state.lap, state.dasar, state.tahun, state.model, state.rumus], ini = ++nomor;
    update({ data: await breakdown(...a), mc: null });
    monteCarlo(...a).then((mc) => ini === nomor && update({ mc }), () => ini === nomor && update({ mc: { gagal: true } }));
  } catch (err) {
    $("subjudul").textContent = "Data gagal dimuat.";
    $("tiles").innerHTML = `<div class="empty" style="grid-column:1/-1">${esc(err.message)}. Jalankan aplikasi dengan start.sh atau start.bat.</div>`;
  }
}

function renderAll(_s, changed = []) {
  if (changed.some((k) => FETCH.includes(k))) return fetchData();
  if (changed.length === 1 && changed[0] === "mc") return (renderMc(), renderKantor());
  hideTip();
  renderFilters();
  if (changed.length && changed.every((k) => TABLE.includes(k))) return renderKantor();
  renderTiles();
  renderKunci();
  renderKanwil();
  renderKantor();
  renderNotes();
  renderLokal();
  renderDasar();
  renderPorsi();
  renderMc();
}

async function start() {
  const metodeAda = await metode().catch(() => ({})), minta = new URLSearchParams(location.search).get("metode");
  Object.assign(state, { tahun: tahunAktif(), ind: "tk_jkk", met: minta in metodeAda ? minta : "kanwil", lap: "teknikal", dasar: "uji", model: "", rumus: "", mc: null, kw: "", q: "", page: 0,
    sortKc: { key: "alokasi_gap", dir: "desc" }, metode: metodeAda });
  await fetchData();
  if (!state.data) return;
  initSidebar();
  initDialog();
  initFilters();
  initKanwil();
  initKantor();
  initKunci();
  initCsv();
  initMethod();
  initNaskah(hasilBreakdown);
  renderAll();
  subscribe(renderAll);
}

start();
