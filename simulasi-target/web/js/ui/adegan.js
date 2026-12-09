// Bagian bersama adegan animasi: judul, keterangan yang berganti, sumbu dengan garis bantu, titik clay, kotak label,
// dan kartu uji p-value. Semua fungsi menerima lini (lini.js) dan menjadwalkan langkahnya di waktu lini saat itu.
import { W } from "./lini.js";
import { PASTEL } from "./icons.js";
import { mix } from "./clay.js";
import { nf } from "../core/fmt.js";

export const A = Object.fromEntries(Object.entries(PASTEL).map(([k, v]) => [k, v.aksen]));
export const T = Object.fromEntries(Object.entries(PASTEL).map(([k, v]) => [k, v.latar]));

/** Kecepatan per komponen: makin banyak komponen yang diulang, makin cepat tiap ulangan (paling cepat 0,35). */
export const dinamis = (n, dasar = 4) => Math.max(0.35, Math.min(1, dasar / Math.max(n, 1)));

/**
 * Teks yang dibungkus per kata menurut lebar terukur (bukan perkiraan jumlah huruf), paling banyak `maksBaris` baris;
 * bila tetap tidak muat, ukurannya diperkecil. Mengembalikan {g, tinggi, baris}.
 */
export function bungkus(l, x, y, teks, maks, opsi = {}, induk, maksBaris = 99) {
  const g = l.el("g", {}, "", induk), uk = opsi.uk ?? 13, jarak = opsi.jarak ?? 1.45;
  let ukuran = uk, baris = [];
  for (let coba = 0; coba < 4; coba++) {
    const ukur = l.teks(x, y, "", { ...opsi, uk: ukuran }, g);
    baris = [];
    for (const w of String(teks).split(" ")) {
      const calon = baris.length ? `${baris.at(-1)} ${w}` : w;
      ukur.textContent = calon;
      if (baris.length && ukur.getComputedTextLength() > maks) baris.push(w); else if (baris.length) baris[baris.length - 1] = calon; else baris.push(w);
    }
    ukur.remove();
    if (baris.length <= maksBaris) break;
    ukuran *= 0.9;
  }
  baris.forEach((b, k) => pas(l.teks(x, y + k * ukuran * 1.2 * jarak, b, { ...opsi, uk: ukuran }, g), maks));
  return { g, tinggi: baris.length * ukuran * 1.2 * jarak, baris: baris.length };
}

/** Teks tidak boleh lebih lebar dari maks piksel: perkecil ukurannya bila perlu. */
export function pas(t, maks) {
  const w = t.getComputedTextLength();
  if (w > maks) t.setAttribute("font-size", (Number(t.getAttribute("font-size")) * maks) / w);
  return t;
}

/** Judul dan subjudul; mengembalikan ket(teks, warna) yang mengganti keterangan di bawahnya pada waktu saat itu. */
export function kepala(l, atas, bawah) {
  const j = pas(l.teks(W / 2, 40, atas, { uk: 22, tebal: true, anchor: "middle" }), 900);
  const s = pas(l.teks(W / 2, 64, bawah, { uk: 13, kelas: "mut", anchor: "middle" }), 900);
  const g = l.el("path", { d: `M40 80H${W - 40}`, stroke: A.ungu, "stroke-width": 1.5, "stroke-opacity": 0.35 });
  l.bersama((x) => x.muncul(j, 500, 8), (x) => x.muncul(s, 500, 8), (x) => x.muncul(g, 500));
  let lama = null;
  // Keterangan paling banyak dua baris di antara garis judul (y 80) dan area gambar (y 140).
  return (teks, warna) => {
    const b = bungkus(l, W / 2, 98, teks, 880, { uk: 14, anchor: "middle", warna, tebal: !!warna, jarak: 1.25 }, undefined, 2), k = b.g;
    if (b.baris === 1) k.setAttribute("transform", "translate(0 8)");
    if (lama) {
      const o = lama;
      l.bersama((x) => x.hilang(o, 250), (x) => x.tunggu(150).muncul(k, 350, 6));
    } else l.muncul(k, 350, 6);
    lama = k;
  };
}

/** Batas sumbu dan jarak garis bantu yang bulat. */
export function rapikan(lo, hi, n = 5) {
  const raw = Math.max((hi - lo) / n, 1e-9), mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((v) => v >= raw);
  return { lo: Math.floor(lo / step) * step, hi: Math.ceil(hi / step) * step, step };
}

/** Sumbu tahun mendatar dan nilai tegak dalam kotak {x, y, w, h}; px(tahun), py(nilai), grup sumbu (belum tampil). */
export function sumbu(l, kotak, x0, x1, lo, hi, step, label) {
  const px = (t) => kotak.x + ((t - x0 + 0.5) / (x1 - x0 + 1)) * kotak.w;
  const py = (v) => kotak.y + kotak.h - ((v - lo) / (hi - lo)) * kotak.h;
  const g = l.el("g", { class: "pg-sumbu" });
  for (let v = lo; v <= hi + step / 2; v += step) {
    l.el("path", { d: `M${kotak.x} ${py(v)}H${kotak.x + kotak.w}`, class: "pg-grid" }, "", g);
    l.teks(kotak.x - 8, py(v) + 4, label(v), { uk: 11, kelas: "mut", anchor: "end" }, g);
  }
  const jarak = x1 - x0 > 12 ? 2 : 1;
  for (let t = x0; t <= x1; t += jarak) l.teks(px(t), kotak.y + kotak.h + 18, String(t), { uk: 11, kelas: "mut", anchor: "middle" }, g);
  l.el("path", { d: `M${kotak.x} ${kotak.y}V${kotak.y + kotak.h}H${kotak.x + kotak.w}`, class: "pg-ax" }, "", g);
  return { px, py, g };
}

export const jalur = (pts) => pts.map(([x, y], k) => `${k ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join("");

/** Titik clay 3D (gradasi radial dari clay.js). */
export const titik = (l, x, y, pair, r = 5.5, induk) =>
  l.el("circle", { cx: x, cy: y, r, fill: `url(#pgR-${pair})`, filter: "url(#pgsh)" }, "", induk);

/**
 * Kartu gaya film penjelas: muka terang tanpa garis tepi, pita bayangan padat berwarna sama yang lebih gelap di bawah,
 * dan kilap putih pendek di kiri atas. Atur x, y, width, height lewat ukur().
 */
export function kartu(l, pair, induk, rx = 12) {
  const g = l.el("g", {}, "", induk), p = PASTEL[pair];
  const bayang = l.el("rect", { rx, fill: mix(p.aksen, p.latar, 0.45) }, "", g);
  const r = l.el("rect", { rx, fill: `url(#pgK-${pair})`, stroke: mix(p.aksen, p.latar, 0.6), "stroke-width": 1 }, "", g);
  const kilap = l.el("path", { stroke: "#ffffff", "stroke-width": 2.5, "stroke-linecap": "round", "stroke-opacity": 0.85, fill: "none" }, "", g);
  const ukur = (x, y, w, h) => {
    const set = (e, o) => Object.entries(o).forEach(([a, v]) => e.setAttribute(a, v));
    set(bayang, { x, y: y + 5, width: w, height: h });
    set(r, { x, y, width: w, height: h });
    set(kilap, { d: `M${x + rx} ${y + 4}H${x + Math.max(rx + 8, Math.min(w * 0.4, w - rx))}` });
  };
  return { g, ukur };
}

/**
 * Kotak label kartu clay; baris pertama tebal. Setiap baris dibungkus agar kotak tidak keluar layar: lebar paling
 * besar `maks` (bawaan: sisa layar dari x ke tepi). Bantalan kotak tipis supaya kotak tidak terlalu besar.
 */
export function label(l, x, y, baris, pair, anchor = "start", uk = 14, maks) {
  const g = l.el("g", { "data-pop": 1 }), kt = kartu(l, pair, g, 10), sorot = l.el("rect", { rx: 3, fill: A[pair], "fill-opacity": 0.28, "data-sorot": 1 }, "", g);
  const lebar = maks ?? (anchor === "start" ? W - x - 26 : anchor === "end" ? x - 26 : 2 * Math.min(x, W - x) - 52);
  let yy = y, judul = null;
  baris.forEach((s, k) => {
    const u = k ? uk - 2 : uk, b = bungkus(l, x, yy, s, lebar, { uk: u, tebal: !k, anchor, jarak: 1.25 }, g, 3);
    judul ??= b.g;
    yy += b.tinggi + (k ? 2 : 4);
  });
  // Stabilo di belakang baris judul: disapukan dari kiri setelah kartu mendarat (lini.muncul, data-sorot).
  const j = judul.getBBox();
  Object.entries({ x: j.x - 3, y: j.y + j.height * 0.5, width: j.width + 6, height: j.height * 0.45 }).forEach(([a, v]) => sorot.setAttribute(a, v));
  const b = g.getBBox(), kiri = anchor === "start" ? 8 : 0;
  kt.ukur(b.x - 10 - kiri, b.y - 6, b.width + 20 + kiri, b.height + 12);
  if (kiri) l.el("rect", { x: b.x - 12, y: b.y - 1, width: 4, height: b.height + 2, rx: 2, fill: A[pair] }, "", g);
  return g;
}

/**
 * Kartu uji p-value: judul, pertanyaan, garis 0 sampai 1 dengan batas alpha, penanda p, dan putusan.
 * Mengembalikan {g, penanda, putusan} agar adegan bisa memunculkannya bertahap.
 */
export function kartuUji(l, x, y, w, judul, tanya, p, alpha) {
  const g = l.el("g", { "data-pop": 1 }), lulus = p != null && p > alpha, pair = p == null ? "kuning" : lulus ? "hijau" : "pink";
  kartu(l, pair, g, 14).ukur(x, y, w, 150);
  l.teks(x + 14, y + 26, judul, { uk: 14, tebal: true }, g);
  pas(l.teks(x + 14, y + 48, tanya, { uk: 11, kelas: "mut" }, g), w - 28);
  const gx = x + 14, gw = w - 28, gy = y + 86, sx = (v) => gx + gw * Math.sqrt(Math.max(0, Math.min(1, v)));
  l.el("rect", { x: gx, y: gy - 5, width: gw, height: 10, rx: 5, fill: "#ffffff", stroke: A[pair], "stroke-opacity": 0.4 }, "", g);
  l.el("rect", { x: gx, y: gy - 5, width: sx(alpha) - gx, height: 10, rx: 5, fill: A.pink, "fill-opacity": 0.35 }, "", g);
  l.teks(sx(alpha), gy + 22, `α ${nf(alpha, 2)}`, { uk: 10, kelas: "mut", anchor: "middle" }, g);
  const penanda = l.el("g");
  if (p != null) {
    titik(l, sx(p), gy, pair, 8, penanda);
    l.teks(sx(p), gy - 14, `p = ${nf(p, 3)}`, { uk: 11, tebal: true, anchor: "middle" }, penanda);
  }
  const putusan = l.teks(x + 14, y + 136, p == null ? "tidak bisa diuji" : lulus ? "lulus: p di atas α" : "tidak lulus: p di bawah α",
    { uk: 12, tebal: true, warna: A[pair] });
  return { g, penanda, putusan };
}

/** Paragraf beberapa baris mulai (x, y) dengan lebar kira-kira; mengembalikan grup dan tinggi yang terpakai. */
export function paragraf(l, x, y, teks, lebar, uk = 13, opsi = {}) {
  const b = bungkus(l, x, y, teks, Math.min(lebar, W - x - 20), { uk, ...opsi, jarak: 1.25 });
  return { g: b.g, tinggi: b.tinggi };
}
