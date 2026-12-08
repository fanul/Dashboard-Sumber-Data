// Tombol "Putar animasi" di pop up naskah. Animasi dimainkan langsung di browser sebagai SVG (lini.js + pemutar.js),
// memakai angka yang sama dengan halaman. Setiap halaman mendaftarkan adegannya: daftarAdegan(jenis, siapkan), dengan
// siapkan(params) mengembalikan fungsi adegan (lini) => {...} yang membangun garis waktu.
import { Pemutar } from "./pemutar.js";
import { icon } from "./icons.js";
import { esc } from "../core/fmt.js";

const ADEGAN = {};
let aktif = null;
let terpasang = false;

export const daftarAdegan = (jenis, siapkan) => { ADEGAN[jenis] = siapkan; };

export const blokAnimasi = (jenis, params, ket) =>
  `<div class="nk-anim" data-jenis="${esc(jenis)}" data-q="${esc(JSON.stringify(params))}">` +
  `<button type="button" class="nk-play">${icon("play", 18)}<span>Putar animasi</span></button><p>${esc(ket)}</p></div>`;

export function initAnimasi() {
  if (terpasang) return;
  terpasang = true;
  document.addEventListener("click", async (e) => {
    const b = e.target.closest(".nk-play");
    if (!b || b.disabled) return;
    const box = b.closest(".nk-anim"), ket = box.querySelector("p"), siapkan = ADEGAN[box.dataset.jenis];
    if (!siapkan) return;
    b.disabled = true;
    box.classList.add("memuat");
    try {
      const adegan = await siapkan(JSON.parse(box.dataset.q));
      aktif?.berhenti();
      box.classList.remove("memuat");
      box.classList.add("main");
      aktif = new Pemutar(box, ket.textContent, adegan);
    } catch (err) {
      ket.textContent = `Animasi tidak bisa dimuat: ${err.message}`;
      b.disabled = false;
      box.classList.remove("memuat");
    }
  });
  document.getElementById("dlg")?.addEventListener("close", () => { aktif?.berhenti?.(); aktif = null; });
}
