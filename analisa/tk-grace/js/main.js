// Titik masuk halaman Analisa TK Grace: muat data.json, pasang komponen, render ulang saat filter berubah.
import { state, subscribe } from "./state.js";
import { esc } from "./fmt.js";
import { initFilters, renderFilters } from "./ui/filters.js";
import { renderKpis } from "./ui/kpis.js";
import { renderTrend } from "./ui/trend.js";
import { renderBridge } from "./ui/bridge.js";
import { renderKanwil, initKanwil } from "./ui/kanwil.js";
import { renderScatter } from "./ui/scatter.js";
import { renderTop } from "./ui/top.js";
import { renderKantor, initKantor, syncSearch } from "./ui/kantor.js";
import { initDetail } from "./ui/detail.js";
import { renderNotes } from "./ui/notes.js";
import { initCsv } from "./ui/csv.js";
import { hideTip } from "./ui/tip.js";

const $ = (id) => document.getElementById(id);

function renderAll(_s, changed = []) {
  hideTip();
  renderFilters();
  syncSearch();
  const tableOnly = changed.length && changed.every((k) => ["q", "flag", "page", "sortKc"].includes(k));
  if (!tableOnly) {
    if (!changed.length || !changed.every((k) => k === "sortKw")) {
      renderKpis();
      renderTrend();
      renderBridge();
      renderScatter();
      renderTop();
    }
    renderKanwil();
  }
  renderKantor();
}

async function start() {
  try {
    const res = await fetch("data.json", { cache: "no-cache" });
    if (!res.ok) throw new Error(`data.json tidak bisa dimuat (${res.status})`);
    state.data = await res.json();
  } catch (err) {
    const hint = location.protocol === "file:" ? " Buka lewat server http, misalnya python3 -m http.server." : "";
    $("subjudul").textContent = "Data gagal dimuat.";
    $("kpis").innerHTML = `<p class="warn">${esc(err.message)}.${esc(hint)}</p>`;
    return;
  }
  document.title = state.data.judul;
  $("judul").textContent = state.data.judul;
  $("subjudul").textContent = state.data.subjudul;
  initFilters();
  initKanwil();
  initKantor();
  initDetail();
  initCsv();
  renderNotes();
  renderAll();
  subscribe(renderAll);
}

start();
