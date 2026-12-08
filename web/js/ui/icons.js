// Ikon dasbor utama ditambah ikon target dan jam; warna pastel sama dengan kartu dasbor.
import { iconSvg } from "./iconset.js";

const EXTRA = {
  play: '<path d="M8 5.5v13l10.5-6.5z"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1"/>',
  split: '<path d="M12 3v6M12 9l-7 6M12 9l7 6M5 15v6M19 15v6M12 9v12"/>',
};

export const icon = (key, size = 22) => (EXTRA[key]
  ? `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${EXTRA[key]}</svg>`
  : iconSvg(key, size));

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

/** Warna per indikator, tetap di semua halaman. */
export const WARNA = { total: "pink", tk_jkk: "ungu", jakon: "cyan", tk_jht: "biru", tk_jp: "hijau", iuran: "kuning" };
export const IKON = { total: "target", tk_jkk: "users", jakon: "bld", tk_jht: "act", tk_jp: "clip", iuran: "wal" };

export function setAccent({ aksen, latar }) {
  const root = document.documentElement;
  root.style.setProperty("--a", aksen);
  root.style.setProperty("--t", latar);
}
