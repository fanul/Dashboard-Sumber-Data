// Ikon: memakai ikon dasbor utama, ditambah ikon jam untuk TK grace.
import { iconSvg } from "../../../../js/ui/icons.js";

const CLOCK = '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>';

export const icon = (key, size = 22) => (key === "clock"
  ? `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${CLOCK}</svg>`
  : iconSvg(key, size));

/** Warna pastel yang sama dengan kartu indikator di dasbor utama. */
export const PASTEL = {
  ungu: { aksen: "#8b74e8", latar: "#ece6ff" },
  pink: { aksen: "#ee6f92", latar: "#ffe3ea" },
  kuning: { aksen: "#eaa92a", latar: "#fff1cf" },
  biru: { aksen: "#5b8def", latar: "#e1ecff" },
  hijau: { aksen: "#3fb27a", latar: "#dcf5e6" },
  oranye: { aksen: "#f0874a", latar: "#ffe6d6" },
  cyan: { aksen: "#2fb0d6", latar: "#dbf3fb" },
  violet: { aksen: "#b56ee0", latar: "#f5e3ff" },
};

/** Ubah warna aksen halaman (kepala dialog, garis bawah angka). */
export function setAccent({ aksen, latar }) {
  const root = document.documentElement;
  root.style.setProperty("--a", aksen);
  root.style.setProperty("--t", latar);
}
