// Bab 5 dan 6 animasi kanwil: pemeriksaan dari bawah (kantor yang melewati potensinya ditahan, kelebihan dipindah, dihitung
// ulang) dan ringkasan. Angka dari skenario_kanwil.iterasi dan skenario_kanwil.lewat.
import { A, kartu, paragraf, pas } from "../ui/adegan.js";
import { nf, val } from "../core/fmt.js";
import { X0, grup, batang, sembunyi, tampil } from "./anim-kanwil-alat.js";
import { caraPindah, porsiManual } from "./anim-kanwil-cara.js";

/** Bab 5: aturan batas, tiap putaran, lalu kantor yang baseline-nya sudah melewati potensi. */
export function babIterasi(l, c) {
  const { sk, s, ket } = c, it = sk.iterasi;
  l.bab("Pemeriksaan dari bawah", true);
  ket("Bab 6 · Setelah gap turun ke kantor, bagian kantor bisa melewati potensinya. Itu diperiksa dari bawah, lalu kelebihannya dipindahkan.");
  const aturan = l.el("g", { "data-pop": 1 });
  kartu(l, "oranye", aturan, 14).ukur(60, 150, 840, 78);
  l.teks(80, 180, "Aturan: target kantor tidak boleh melewati potensinya", { uk: 15, tebal: true, warna: A.oranye }, aturan);
  pas(l.teks(80, 208, "Kantor DKI dan Banten tidak dibatasi: pesertanya tercatat di alamat pemberi kerja, jadi potensi domisili bukan ukuran yang adil.", { uk: 11.5, kelas: "mut" }, aturan), 800);
  l.bunyi("pop", 1).muncul(aturan, 500, 8).tunggu(3000);
  sembunyi(l, aturan);
  caraPindah(l, c);
  const baris = it.slice(0, 5).map((x, i) => {
    const g = l.el("g", { "data-pop": 1 }), y = 246 + i * 50;
    kartu(l, x.dari_bawah ? "ungu" : "kuning", g, 12).ukur(60, y, 840, 42);
    l.teks(80, y + 26, `Putaran ${x.putaran}`, { uk: 13, tebal: true }, g);
    l.teks(180, y + 26, `${nf(x.penuh.length)} kantor melewati batas`, { uk: 13, tebal: true, warna: A.pink }, g);
    pas(l.teks(400, y + 26, `${x.dari_bawah ? "hitung ulang dari hasil sebenarnya" : "dari perkiraan awal"}`, { uk: 11.5, kelas: "mut" }, g), 220);
    pas(l.teks(890, y + 26, `${val(x.dalam_kanwil, s)} pindah dalam kanwil${x.antar_kanwil ? `, ${val(x.antar_kanwil, s)} antar kanwil` : ""}`, { uk: 12, tebal: true, warna: A.hijau, anchor: "end" }, g), 270);
    return g;
  });
  if (!it.length) ket("Tidak ada kantor yang melewati potensinya, jadi tidak perlu putaran.", A.hijau);
  else ket(`Putaran ${nf(1)} menahan ${nf(it[0].penuh.length)} kantor di batas potensi dan memindahkan ${val(it[0].dalam_kanwil + it[0].antar_kanwil, s)} ke kantor lain di kanwil yang sama dulu. Hasilnya dihitung ulang, dan diulang sampai tidak ada yang terlampaui.`);
  baris.forEach((g, i) => l.bunyi(i % 2 ? "ketuk" : "pop", i).muncul(g, 420, 8).tunggu(1500));
  l.tunggu(2500);
  sembunyi(l, baris);
  kanwilSesudah(l, c);
  porsiManual(l, c);
  lewat(l, c);
}

/** Gap kanwil sebelum dan sesudah pemeriksaan: bila sama, kelebihan seluruhnya selesai di dalam kanwil. */
function kanwilSesudah(l, c) {
  const { sk, s, ket } = c, kw = [...sk.kanwil].sort((a, b) => b.gap_awal - a.gap_awal), maks = Math.max(...kw.map((r) => Math.max(r.gap_awal, r.gap_akhir)));
  const sama = kw.every((r) => Math.abs(r.gap_awal - r.gap_akhir) < 1);
  ket(sama ? "Gap tiap kanwil tidak berubah: semua kelebihan bisa dipindah ke kantor lain di kanwil yang sama."
    : "Kanwil yang seluruh kantornya penuh melepas gap, kanwil yang masih longgar menerimanya. Porsi kanwil berubah dari skenario awal.", A.hijau);
  const a = grup(l), b = grup(l), pindah = {};
  sk.iterasi.forEach((x) => x.penuh.forEach((p) => { pindah[p.kanwil] = (pindah[p.kanwil] || 0) + p.kelebihan; }));
  kw.forEach((r, i) => {
    const y = 150 + i * 31, beda = Math.abs(r.gap_awal - r.gap_akhir) >= 1, p = pindah[r.kanwil];
    batang(l, a, y - 6, r.kanwil, r.gap_awal, maks, "ungu", val(r.gap_awal, s), { tinggi: 10, pudar: true });
    batang(l, b, y + 7, "", r.gap_akhir, maks, beda ? "hijau" : "ungu", beda ? `${val(r.gap_akhir, s)}  ${r.gap_akhir > r.gap_awal ? "naik" : "turun"} ${val(Math.abs(r.gap_akhir - r.gap_awal), s)}`
      : `sama${p ? ` (${val(p, s)} antar kantor)` : ""}`, { tinggi: 10, tebal: beda, warnaTeks: beda ? A.hijau : undefined });
  });
  const lg = l.el("g");
  [["ungu", "gap menurut skenario", 60], ["ungu", "gap setelah pemeriksaan", 250]].forEach(([p, t, x], i) => {
    l.el("rect", { x, y: 496, width: 12, height: 12, rx: 3, fill: A[p], "fill-opacity": i ? 1 : 0.45 }, "", lg);
    l.teks(x + 18, 507, t, { uk: 11, kelas: "mut" }, lg);
  });
  l.muncul(lg, 300);
  tampil(l, a).tunggu(400);
  tampil(l, b).tunggu(3800);
  sembunyi(l, a.gb, a.gt, b.gb, b.gt, lg);
}

/** Kantor yang baseline-nya sendiri sudah di atas potensi: gap tidak menolong, perlu ditinjau manusia. */
function lewat(l, c) {
  const { sk, s, ket } = c, ls = [...sk.lewat].sort((a, b) => (b.baseline - b.batas) - (a.baseline - a.batas)).slice(0, 6);
  if (!ls.length) return;
  ket(`${nf(sk.lewat.length)} kantor sudah di atas potensinya sebelum gap dibagi. Gap tidak bisa menolong; potensinya perlu ditinjau ulang.`, A.pink);
  const g = l.el("g", { "data-pop": 1 });
  kartu(l, "pink", g, 14).ukur(60, 150, 840, 56 + ls.length * 30);
  ["Kantor", "Proyeksi", "Potensi", "Lebih"].forEach((t, i) => l.teks([80, 560, 700, 880][i], 180, t, { uk: 12, tebal: true, kelas: "mut", anchor: i ? "end" : "start" }, g));
  ls.forEach((x, j) => [x.nama, val(x.baseline, s), val(x.batas, s), val(x.baseline - x.batas, s)].forEach((t, i) =>
    pas(l.teks([80, 560, 700, 880][i], 210 + j * 30, t, { uk: 13, tebal: i === 0 || i === 3, warna: i === 3 ? A.pink : undefined, anchor: i ? "end" : "start" }, g), i ? 120 : 330)));
  l.bunyi("pop", 3).muncul(g, 500, 8).tunggu(5000);
  sembunyi(l, g);
}

/** Bab 6: ringkasan dalam empat langkah bernomor. */
export function babRingkas(l, c) {
  const { sk, s, ket } = c, langkah = [
    ["Pilih skenario", `${sk.label} (${sk.mode === "manual" ? "manual" : "terbaik menurut uji mundur"}).`, "ungu"],
    ["Bagi ke kanwil", `Gap ${val(sk.gap, s)} dibagi menurut porsi skenario itu.`, "biru"],
    ["Bagi ke kantor", "Di dalam kanwil, menurut porsi peserta kantor, lalu per segmen dan dibulatkan.", "hijau"],
    ["Periksa dari bawah", sk.iterasi.length ? `${nf(sk.iterasi.length)} putaran: kelebihan di atas potensi dipindah menurut bobot (bukan undian), lalu dihitung ulang.` : "Tidak ada kantor di atas potensinya.", "oranye"],
    ["Rinci per segmen dan skala", "Target kanwil = jumlah kantornya; per segmen dari jumlah segmen kantor, per skala usaha dari komposisi realisasi.", "pink"],
  ];
  l.bab("Ringkasan", true);
  ket("Bab 10 · Lima langkah dari gap nasional sampai target kantor. Skenario bisa diganti, hasilnya langsung dihitung ulang.");
  const gs = langkah.map(([j, k, p], i) => {
    const g = l.el("g", { "data-pop": 1 }), y = 150 + i * 70;
    kartu(l, p, g, 14).ukur(80, y, 800, 62);
    l.el("circle", { cx: 116, cy: y + 31, r: 16, fill: A[p] }, "", g);
    l.teks(116, y + 37, String(i + 1), { uk: 16, tebal: true, warna: "#ffffff", anchor: "middle" }, g);
    l.teks(150, y + 26, j, { uk: 15, tebal: true }, g);
    pas(l.teks(150, y + 48, k, { uk: 12, kelas: "mut" }, g), 700);
    return g;
  });
  gs.forEach((g, i) => l.bunyi("pop", i).muncul(g, 450, 8).tunggu(1800));
  l.tunggu(3500);
}
