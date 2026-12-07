// Sidebar ungu berisi daftar dashboard. Saat ini satu dashboard: Sumber Data.
import { state } from "../state.js";
import { $ } from "./dom.js";

const HOME_ICON = '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">' +
  '<path d="M3 10.5L12 3l9 7.5V20a1 1 0 01-1 1h-5v-6h-6v6H4a1 1 0 01-1-1z"/></svg>';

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
  $("nav").innerHTML = `<li><button data-d="utama" aria-pressed="true">${HOME_ICON}Dashboard</button></li>`;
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
