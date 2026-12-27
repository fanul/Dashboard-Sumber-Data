// Titik masuk: muat data, bangun model, pasang komponen, lalu render ulang saat keadaan berubah.
import { loadAll } from "./data/repository.js";
import { buildModel } from "./data/model.js";
import { esc } from "./format.js";
import { state, update, subscribe, currentIndicator } from "./state.js";
import { $, setAccent } from "./ui/dom.js";
import { initDialog } from "./ui/dialog.js";
import { openValue, openPart } from "./ui/detail.js";
import { renderTiles, initTiles } from "./ui/tiles.js";
import { renderChart } from "./ui/chart.js";
import { renderDonut, initDonut } from "./ui/donut.js";
import { renderTable, highlightYear, initTable } from "./ui/table.js";
import { renderPicker, showYearLabel, initPicker } from "./ui/picker.js";
import { initSearch } from "./ui/search.js";
import { renderSidebar, initSidebar } from "./ui/sidebar.js";
import { initNotes } from "./ui/notes.js";
import { initExport } from "./ui/export.js";
import { showLoading, updateLoading, endLoading } from "./ui/loading.js";

function renderAll(_state, changed = ["cur", "dy"]) {
  setAccent(currentIndicator());
  renderTiles();
  renderChart();
  renderDonut();
  if (changed.includes("dy")) {
    showYearLabel();
    highlightYear();
  }
}

function renderStatic() {
  const { katalog, periode, terakhir } = state.model;
  document.title = katalog.judul;
  $("dh").textContent = katalog.judul;
  $("ds").textContent = `${katalog.subjudul} ${periode[0].label} sampai ${periode[terakhir].label}`;
  $("src").textContent = katalog.sumber;
  renderSidebar();
  renderTable();
  renderPicker();
}

function bindEvents() {
  initDialog(() => setAccent(currentIndicator()));
  initTiles();
  initDonut(openPart);
  initTable();
  initPicker();
  initSearch();
  initSidebar();
  initNotes();
  initExport();
  // Angka di kartu, batang grafik, dan sel tabel membuka pop up detail.
  document.addEventListener("click", (e) => {
    const b = e.target.closest(".num, .col, .cell");
    if (!b) return;
    update({ cur: Number(b.dataset.i) });
    openValue(Number(b.dataset.i), Number(b.dataset.j));
  });
}

function showError(err) {
  endLoading();
  const hint = location.protocol === "file:"
    ? " Halaman ini perlu dibuka lewat server http, misalnya python3 -m http.server, bukan langsung dari file."
    : "";
  $("ds").textContent = "Data gagal dimuat.";
  $("tiles").removeAttribute("aria-busy");
  $("tiles").innerHTML = `<div class="empty" style="grid-column:1/-1">${esc(err.message)}.${esc(hint)}</div>`;
}

async function start() {
  try {
    showLoading();
    const model = buildModel(await loadAll(updateLoading));
    endLoading();
    Object.assign(state, { model, cur: 0, dy: model.terakhir });
  } catch (err) {
    showError(err);
    return;
  }
  renderStatic();
  bindEvents();
  renderAll();
  subscribe(renderAll);
}

start();
