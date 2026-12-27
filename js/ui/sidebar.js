// Sidebar ungu berisi daftar dashboard: Sumber Data dan halaman analisa.
import { state } from "../state.js";
import { $ } from "./dom.js";

const HOME_ICON = '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">' +
  '<path d="M3 10.5L12 3l9 7.5V20a1 1 0 01-1 1h-5v-6h-6v6H4a1 1 0 01-1-1z"/></svg>';
const GRACE_ICON = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true">' +
  '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>';
const BAR_ICON = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true">' +
  '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>';

const TREND_ICON = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 17l6-6 4 4 7-8"/><path d="M15 7h5v5"/></svg>';

function setMenu(open) {
  $("side").classList.toggle("open", open);
  $("scrim").classList.toggle("open", open);
  $("side").setAttribute("aria-hidden", String(!open));
  $("ham").setAttribute("aria-expanded", String(open));
  if (open) $("side").querySelector("button[aria-pressed=true]")?.focus();
  else $("ham").focus();
}

export function renderSidebar() {
  const { katalog, periode, terakhir } = state.model;
  $("nav").innerHTML = `<li><button data-d="utama" aria-pressed="true">${HOME_ICON}Dashboard</button></li>` +
    `<li><a href="analisa/tk-grace/">${GRACE_ICON}Analisa TK Grace</a></li>` +
    `<li><a href="analisa/komposisi-tk/">${BAR_ICON}Komposisi TK Aktif</a></li>` +
    `<li><a href="analisa/monitoring-bulanan/">${TREND_ICON}Monitoring Bulanan</a></li>`;
  $("pb").textContent = `${katalog.jumlah_halaman_terindeks} halaman`;
  $("pp").textContent = `LPP ${periode[0].label} sampai ${periode[terakhir].label} sudah terindeks di bank_data.sqlite`;
}

export function initSidebar() {
  $("ham").addEventListener("click", () => setMenu(true));
  $("scrim").addEventListener("click", () => setMenu(false));
  $("xs").addEventListener("click", () => setMenu(false));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && $("side").classList.contains("open")) setMenu(false);
  });
  $("nav").addEventListener("click", (e) => {
    if (!e.target.closest("button")) return;
    setMenu(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
}
