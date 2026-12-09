// Alat gambar animasi kanwil: batang mendatar (batang di satu grup agar bisa tumbuh dari kiri, tulisan di grup lain),
// kartu bernomor, dan teks ringkas. Dipakai anim-kanwil.js dan anim-kanwil-iter.js.
import { A, kartu, pas } from "../ui/adegan.js";

export const X0 = 215, LEBAR = 560;

/** Satu batang mendatar bernama: nama di kiri, batang dari X0, tulisan nilai di ujung batang. */
export function batang(l, { gb, gt }, y, nama, nilai, maks, pair, teks, o = {}) {
  const tinggi = o.tinggi ?? 14, w = Math.max((nilai / (maks || 1)) * LEBAR, 3);
  pas(l.teks(60, y + 4, nama, { uk: 12, tebal: true, warna: o.warnaNama, anchor: "start" }, gt), 145);
  l.el("rect", { x: X0, y: y - tinggi / 2, width: w, height: tinggi, rx: Math.min(tinggi / 2, 7), fill: `url(#pgV-${pair})`, "fill-opacity": o.pudar ? 0.45 : 1 }, "", gb);
  l.teks(X0 + w + 8, y + 4, teks, { uk: 11, tebal: !!o.tebal, warna: o.warnaTeks, kelas: o.warnaTeks ? "" : "mut" }, gt);
  return w;
}

/** Dua grup (batang, tulisan) yang dimunculkan bersama: batang tumbuh dari kiri, tulisan menyusul. */
export function grup(l) { return { gb: l.el("g"), gt: l.el("g") }; }
export const tampil = (l, g, dur = 900) => l.bunyi("garis").bersama((q) => q.tumbuh(g.gb, dur, "kiri"), (q) => q.tunggu(dur * 0.4).muncul(g.gt, 400, 4));
export const sembunyi = (l, ...e) => l.bersama(...e.flat().map((x) => (q) => q.hilang(x, 300)));

/** Kartu clay bernomor: lingkaran bernomor, judul tebal, keterangan satu baris. */
export function kartuNomor(l, x, y, w, nomor, judul, ket, pair) {
  const g = l.el("g", { "data-pop": 1 });
  kartu(l, pair, g, 14).ukur(x, y, w, 92);
  l.el("circle", { cx: x + 26, cy: y + 30, r: 14, fill: A[pair] }, "", g);
  l.teks(x + 26, y + 35, String(nomor), { uk: 14, tebal: true, warna: "#ffffff", anchor: "middle" }, g);
  pas(l.teks(x + 50, y + 35, judul, { uk: 14, tebal: true }, g), w - 62);
  pas(l.teks(x + 16, y + 68, ket, { uk: 11.5, kelas: "mut" }, g), w - 32);
  return g;
}
