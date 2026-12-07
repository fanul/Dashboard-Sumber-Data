// Bantuan DOM kecil yang dipakai semua komponen.

export const $ = (id) => document.getElementById(id);

export const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Warna aksen halaman mengikuti indikator (atau warna netral). */
export function setAccent({ aksen, latar }) {
  const root = document.documentElement;
  root.style.setProperty("--a", aksen);
  root.style.setProperty("--t", latar);
}

/** Jalankan ulang animasi kilat pada elemen. */
export function flash(el) {
  if (!el) return;
  el.classList.remove("flash");
  void el.offsetWidth;
  el.classList.add("flash");
}
