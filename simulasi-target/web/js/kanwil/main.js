// Titik masuk halaman Kanwil: gap nasional dibagi ke kanwil menurut satu dari sembilan skenario (otomatis menurut uji mundur
// atau pilihan manual), lalu pemeriksaan dari bawah. Pilihan skenario dibagi dengan halaman Breakdown lewat localStorage.
import { state, subscribe, update } from "../core/state.js";
import { breakdown, kanwilProgram, analisaLayer, tahunAktif, setTahun, skenarioKw, setSkenarioKw } from "../core/api.js";
import { esc } from "../core/fmt.js";
import { wheelPick } from "../ui/wheelpick.js";
import { initSidebar } from "../ui/sidebar.js";
import { initAnimasi, blokAnimasi } from "../ui/animasi.js";
import { ICON_TAHUN, opsiTahun } from "../ui/tahun.js";
import { NAMA } from "../breakdown/filters.js";
import { renderTiles, renderUji, renderMatriks, renderProyeksi } from "./panel.js";
import { renderIter } from "./panel-bawah.js";
import { renderRinci } from "./panel-rinci.js";
import { renderProgram } from "./panel-program.js";
import { renderLayer } from "./panel-layer.js";
import "./adegan.js";

const $ = (id) => document.getElementById(id);
const pickers = [];
let nomor = 0;

async function ambil() {
  const ini = ++nomor;
  try {
    const d = await breakdown(state.ind, "kanwil", "teknikal", "uji", state.tahun, "", "");
    if (ini === nomor) update({ data: d });
  } catch (err) {
    $("subjudul").textContent = "Data gagal dimuat.";
    $("tiles").innerHTML = `<div class="empty" style="grid-column:1/-1">${esc(err.message)}. Jalankan aplikasi dengan start.sh atau start.bat.</div>`;
  }
}

function gambar() {
  const d = state.data, sk = d.skenario_kanwil;
  pickers.forEach((p) => p.render());
  $("subjudul").textContent = `Target ${NAMA[d.indikator]} ${d.tahun}: gap nasional dibagi ke kanwil menurut skenario, lalu ke kantor di dalam kanwil. ` +
    `Skenario dipakai: ${sk.label} (${sk.mode === "manual" ? "dipilih manual" : "terbaik menurut uji mundur"}).`;
  $("scope").textContent = "Pilihan skenario di sini ikut dipakai halaman Breakdown Target bila metodenya Per kanwil dulu.";
  renderTiles();
  renderUji();
  renderProyeksi();
  renderMatriks();
  renderIter();
  renderRinci();
  renderProgram(null);
  const ini = nomor;
  kanwilProgram(state.ind, state.tahun).then((p) => ini === nomor && renderProgram(p)).catch(() => ini === nomor && ($("program").innerHTML = `<p class="sub">Target semua program gagal dimuat.</p>`));
  renderLayer(null);
  analisaLayer().then((a) => ini === nomor && renderLayer(a)).catch(() => ini === nomor && ($("layer").innerHTML = `<p class="sub">Analisa lima lapis gagal dimuat.</p>`));
  $("anim").innerHTML = blokAnimasi("kanwil", { indikator: state.ind, tahun: state.tahun },
    "Animasi sebelas bab: kenapa satu skenario tidak cukup, skenario porsi dan proyeksi, uji statistik, uji mundur, gap per kanwil, pemeriksaan dari bawah (cara pemindahan dan porsi manual), target per segmen, target per skala usaha, target per program, analisa lima lapis cabang, ringkasan.");
}

async function start() {
  const I = (p) => `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
  Object.assign(state, { tahun: tahunAktif(), ind: "tk_jkk", data: null });
  await ambil();
  if (!state.data) return;
  initSidebar();
  initAnimasi();
  const mk = (id, cfg) => pickers.push(wheelPick($(id), cfg));
  mk("pk-th", { label: "Tahun target", icon: ICON_TAHUN, placeholder: "Ketik tahun", options: () => opsiTahun(state.data.tahun_pilihan),
    get: () => state.tahun, set: (v) => { setTahun(v); update({ tahun: v }); }, isDefault: (v) => v === state.data.tahun_pilihan[0] });
  mk("pk-ind", { label: "Indikator", icon: I('<path d="M3 20h18M6 16v-3M11 16V9M16 16v-6"/>'), options: () => Object.entries(NAMA).map(([value, label]) => ({ value, label })),
    get: () => state.ind, set: (v) => update({ ind: v }) });
  mk("pk-skw", { label: "Skenario kanwil", icon: I('<path d="M12 21s-7-6.2-7-11.5A7 7 0 0119 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>'),
    placeholder: "Ketik nama skenario", options: () => [{ value: "", label: "Otomatis: paling cocok menurut uji" },
      ...Object.entries(state.data.skenario_kanwil.skenario).map(([value, label]) => ({ value, label }))],
    get: () => skenarioKw(), set: (v) => { setSkenarioKw(v); ambil(); }, isDefault: (v) => !v });
  document.addEventListener("skenario-kw", ambil);
  subscribe((_s, ch) => ch.includes("data") ? gambar() : ch.some((k) => ["ind", "tahun"].includes(k)) && ambil());
  gambar();
}

start();
