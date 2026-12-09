// Gradasi dan bayangan clay untuk grafik SVG, sama dengan batang dan titik dasbor:
// gradasi linear terang ke aksen untuk garis dan batang, gradasi radial dengan kilap kiri atas untuk titik.
import { PASTEL } from "./icons.js";

const hex = (c) => c.match(/\w\w/g).map((x) => parseInt(x, 16));

/** Campuran dua warna hex: t = 0 memberi a, t = 1 memberi b. */
export function mix(a, b, t) {
  const [x, y] = [hex(a), hex(b)];
  return `#${x.map((v, k) => Math.round(v + (y[k] - v) * t).toString(16).padStart(2, "0")).join("")}`;
}

/**
 * Definisi SVG untuk semua pasangan aksen dengan awalan px:
 * url(#pxL-nama) garis mendatar, url(#pxV-nama) batang tegak, url(#pxR-nama) titik 3D, url(#pxK-nama) kartu clay,
 * url(#pxsh) bayangan.
 */
export function clayDefs(px) {
  const g = Object.entries(PASTEL).map(([n, { aksen, latar }]) =>
    `<linearGradient id="${px}L-${n}" x1="0" x2="1"><stop offset="0" stop-color="${mix(aksen, latar, 0.45)}"/><stop offset="1" stop-color="${aksen}"/></linearGradient>` +
    `<linearGradient id="${px}V-${n}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${mix(aksen, "#ffffff", 0.35)}"/><stop offset="1" stop-color="${aksen}"/></linearGradient>` +
    `<linearGradient id="${px}K-${n}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${mix(latar, "#ffffff", 0.6)}"/><stop offset="1" stop-color="${mix(latar, aksen, 0.12)}"/></linearGradient>` +
    `<radialGradient id="${px}R-${n}" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="${mix(aksen, "#ffffff", 0.62)}"/>` +
    `<stop offset=".55" stop-color="${mix(aksen, "#ffffff", 0.12)}"/><stop offset="1" stop-color="${mix(aksen, "#000000", 0.08)}"/></radialGradient>`).join("");
  return `<defs>${g}<filter id="${px}sh" x="-30%" y="-60%" width="160%" height="240%">` +
    `<feDropShadow dx="0" dy="3" stdDeviation="2.5" flood-color="#6e5abe" flood-opacity=".26"/></filter></defs>`;
}

/** Nama pasangan aksen dari warna aksen; dipakai untuk memilih gradasi yang cocok. */
export const pairOf = (aksen) => Object.keys(PASTEL).find((n) => PASTEL[n].aksen === aksen) || "ungu";

/** Garis "tabung" 3D: garis bergradasi dengan bayangan, ditambah kilap tipis putih di atasnya. */
export function tube(d, px, pair, { w = 4, dash = "", alpha = 1 } = {}) {
  const da = dash ? ` stroke-dasharray="${dash}"` : "";
  return `<path class="mark" d="${d}" fill="none" stroke="url(#${px}L-${pair})" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${da} opacity="${alpha}" filter="url(#${px}sh)"/>` +
    `<path d="${d}" fill="none" stroke="#fff" stroke-width="${Math.max(1, w / 3.5)}" stroke-linecap="round" stroke-linejoin="round"${da} opacity=".45" transform="translate(0,-${w / 4})" pointer-events="none"/>`;
}
