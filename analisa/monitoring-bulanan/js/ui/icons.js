// Ikon dasbor utama dan warna pastel kartu (token yang sama).
import { iconSvg } from "../../../../js/ui/icons.js";

export const icon = (key, size = 22) => iconSvg(key, size);
export const PASTEL = {
  ungu: { aksen: "#8b74e8", latar: "#ece6ff" },
  pink: { aksen: "#ee6f92", latar: "#ffe3ea" },
  kuning: { aksen: "#eaa92a", latar: "#fff1cf" },
  biru: { aksen: "#5b8def", latar: "#e1ecff" },
  hijau: { aksen: "#3fb27a", latar: "#dcf5e6" },
  oranye: { aksen: "#f0874a", latar: "#ffe6d6" },
};

export function setAccent({ aksen, latar }) {
  document.documentElement.style.setProperty("--a", aksen);
  document.documentElement.style.setProperty("--t", latar);
}
