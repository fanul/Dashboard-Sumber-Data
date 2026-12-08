// Tombol "Putar animasi" di pop up naskah. Server merender video Manim dari angka yang sama dengan halaman, sekali saja,
// lalu menyimpannya; klik berikutnya langsung diputar. Parameter permintaan disimpan di data-q sebagai JSON.
import { animasi } from "../core/api.js";
import { icon } from "./icons.js";
import { esc } from "../core/fmt.js";

export const blokAnimasi = (jenis, params, ket) =>
  `<div class="nk-anim" data-jenis="${esc(jenis)}" data-q="${esc(JSON.stringify(params))}">` +
  `<button type="button" class="nk-play">${icon("play", 18)}<span>Putar animasi</span></button><p>${esc(ket)}</p></div>`;

let terpasang = false;

export function initAnimasi() {
  if (terpasang) return;
  terpasang = true;
  document.addEventListener("click", async (e) => {
    const b = e.target.closest(".nk-play");
    if (!b || b.disabled) return;
    const box = b.closest(".nk-anim"), ket = box.querySelector("p");
    b.disabled = true;
    box.classList.add("memuat");
    ket.textContent = "Sedang membuat animasi. Pertama kali butuh sekitar setengah menit; setelah itu langsung diputar.";
    try {
      const url = await animasi(box.dataset.jenis, JSON.parse(box.dataset.q));
      box.innerHTML = `<video controls autoplay playsinline src="${url}"></video>`;
      box.querySelector("video").addEventListener("emptied", () => URL.revokeObjectURL(url), { once: true });
    } catch (err) {
      ket.textContent = err.message;
      b.disabled = false;
      box.classList.remove("memuat");
    }
  });
}
