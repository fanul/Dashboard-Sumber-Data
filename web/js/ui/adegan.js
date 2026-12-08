// Bagian bersama adegan animasi: judul dua baris, baris keterangan yang bisa diganti, sumbu dengan garis bantu,
// dan titik clay. Dipakai adegan uji mundur (nasional) dan hitungan kantor (breakdown).
import { W } from "./panggung.js";
import { PASTEL } from "./icons.js";

export const A = Object.fromEntries(Object.entries(PASTEL).map(([k, v]) => [k, v.aksen]));
export const T = Object.fromEntries(Object.entries(PASTEL).map(([k, v]) => [k, v.latar]));

/** Judul dan subjudul di atas, lalu fungsi ket(teks, warna) untuk mengganti keterangan di bawahnya. */
export async function kepala(pg, atas, bawah) {
  const j = pg.teks(W / 2, 40, atas, { uk: 26, tebal: true, anchor: "middle" });
  const s = pg.teks(W / 2, 66, bawah, { uk: 15, kelas: "mut", anchor: "middle" });
  const g = pg.el("path", { d: `M40 82H${W - 40}`, stroke: A.ungu, "stroke-width": 1.5, "stroke-opacity": 0.35 });
  await Promise.all([pg.muncul(j, 500, 8), pg.muncul(s, 500, 8), pg.muncul(g, 500)]);
  const k = pg.teks(W / 2, 110, "", { uk: 16, anchor: "middle" });
  return async (teks, warna) => {
    if (warna) k.setAttribute("fill", warna); else k.removeAttribute("fill");
    if (!k.textContent) {
      k.textContent = teks;
      await pg.muncul(k, 350, 6);
    } else await pg.ganti(k, teks, 300);
  };
}

/** Batas sumbu dan jarak garis bantu yang bulat. */
export function rapikan(lo, hi, n = 5) {
  const raw = Math.max((hi - lo) / n, 1e-9), mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((v) => v >= raw);
  return { lo: Math.floor(lo / step) * step, hi: Math.ceil(hi / step) * step, step };
}

/**
 * Sumbu tahun mendatar dan nilai tegak dalam kotak {x, y, w, h}. Mengembalikan fungsi px(tahun) dan py(nilai) serta
 * grup SVG sumbu (belum dianimasikan). label(v) menulis angka sumbu tegak.
 */
export function sumbu(pg, kotak, x0, x1, lo, hi, step, label) {
  const px = (t) => kotak.x + ((t - x0 + 0.5) / (x1 - x0 + 1)) * kotak.w;
  const py = (v) => kotak.y + kotak.h - ((v - lo) / (hi - lo)) * kotak.h;
  const g = pg.el("g", { class: "pg-sumbu" });
  for (let v = lo; v <= hi + step / 2; v += step) {
    pg.el("path", { d: `M${kotak.x} ${py(v)}H${kotak.x + kotak.w}`, class: "pg-grid" }, "", g);
    pg.teks(kotak.x - 8, py(v) + 4, label(v), { uk: 12, kelas: "mut", anchor: "end" }, g);
  }
  const jarak = x1 - x0 > 12 ? 2 : 1;
  for (let t = x0; t <= x1; t += jarak) pg.teks(px(t), kotak.y + kotak.h + 18, String(t), { uk: 12, kelas: "mut", anchor: "middle" }, g);
  pg.el("path", { d: `M${kotak.x} ${kotak.y}V${kotak.y + kotak.h}H${kotak.x + kotak.w}`, class: "pg-ax" }, "", g);
  return { px, py, g };
}

/** Titik clay 3D (gradasi radial dari clay.js). */
export const titik = (pg, x, y, pair, r = 5.5, induk) =>
  pg.el("circle", { cx: x, cy: y, r, fill: `url(#pgR-${pair})`, filter: "url(#pgsh)" }, "", induk);

/** Kotak label dengan latar pasangan aksen; teks baris pertama tebal. */
export function label(pg, x, y, baris, pair, anchor = "start") {
  const g = pg.el("g");
  const r = pg.el("rect", { rx: 10, fill: T[pair], stroke: A[pair], "stroke-width": 1.5 }, "", g);
  baris.forEach((s, k) => pg.teks(x, y + k * 20, s, { uk: k ? 13 : 15, tebal: !k, anchor }, g));
  const b = g.getBBox();
  Object.entries({ x: b.x - 10, y: b.y - 6, width: b.width + 20, height: b.height + 12 }).forEach(([k, v]) => r.setAttribute(k, v));
  return g;
}
