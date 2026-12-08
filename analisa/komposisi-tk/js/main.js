// Titik masuk halaman Komposisi TK Aktif: muat data.json, pasang komponen, render ulang saat filter berubah.
import { state, subscribe } from "./state.js";
import { esc } from "./fmt.js";
import { initFilters, renderFilters } from "./ui/filters.js";
import { renderTiles, initTiles } from "./ui/tiles.js";
import { initSidebar } from "./ui/sidebar.js";
import { initSearch } from "./ui/search.js";
import { renderKomposisi } from "./ui/komposisi.js";
import { renderKanwil, initKanwil } from "./ui/kanwil.js";
import { renderKantor, initKantor, syncSearch } from "./ui/kantor.js";
import { initDetail } from "./ui/detail.js";
import { renderNotes } from "./ui/notes.js";
import { initCsv } from "./ui/csv.js";
import { hideTip } from "./ui/tip.js";

const $ = (id) => document.getElementById(id);

const ONLY_KANTOR = ["q", "page", "sortKc"];
const ONLY_KANWIL = ["sortKw"];

function renderAll(_s, changed = []) {
  hideTip();
  renderFilters();
  syncSearch();
  const only = (keys) => changed.length && changed.every((k) => keys.includes(k));
  if (only(ONLY_KANWIL)) return renderKanwil();
  if (!only(ONLY_KANTOR)) {
    renderTiles();
    renderKomposisi();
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
  const last = state.data.periode.length - 1;
  state.per = last;
  state.banding = Math.max(0, last - 1);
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
