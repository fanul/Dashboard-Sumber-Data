// Titik masuk halaman Analisa TK Grace: muat data.json, pasang komponen, render ulang saat filter berubah.
import { state, subscribe } from "./state.js";
import { esc } from "./fmt.js";
import { initFilters, renderFilters } from "./ui/filters.js";
import { renderTiles, initTiles } from "./ui/tiles.js";
import { initSidebar } from "./ui/sidebar.js";
import { initSearch } from "./ui/search.js";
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

const ONLY_KANTOR = ["q", "flag", "page", "sortKc"];
const ONLY_KANWIL = ["sortKw", "kwFrom", "kwTo", "kwShow"];

function renderAll(_s, changed = []) {
  hideTip();
  renderFilters();
  syncSearch();
  const only = (keys) => changed.length && changed.every((k) => keys.includes(k));
  if (only(ONLY_KANWIL)) return renderKanwil();
  if (!only(ONLY_KANTOR)) {
    renderTiles();
    renderTrend();
    renderBridge();
    renderScatter();
    renderTop();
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
    $("tiles").removeAttribute("aria-busy");
    $("tiles").innerHTML = `<div class="empty" style="grid-column:1/-1">${esc(err.message)}.${esc(hint)}</div>`;
    return;
  }
  document.title = state.data.judul;
  $("judul").textContent = state.data.judul;
  $("subjudul").textContent = state.data.subjudul;
  initSidebar();
  initSearch();
  initTiles();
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
