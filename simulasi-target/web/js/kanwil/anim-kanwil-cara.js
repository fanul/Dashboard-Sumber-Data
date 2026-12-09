// Dua adegan tambahan bab pemeriksaan dari bawah: cara pemindahan kelebihan (contoh hitung satu kantor; aturan bobot, bukan
// undian) dan berapa gap yang selesai oleh metode versus yang perlu keputusan manual. Angka dari skenario_kanwil.pindah.
import { A, kartu, paragraf, pas } from "../ui/adegan.js";
import { nf, pct, val } from "../core/fmt.js";
import { grup, sembunyi, tampil } from "./anim-kanwil-alat.js";

const BX = 600, BL = 190;

/** Contoh hitung: kantor penuh di kiri, penerima di kanwil yang sama di kanan, tambahan = kelebihan x bobot. */
export function caraPindah(l, c) {
  const { sk, s, ket } = c, p = sk.pindah, x = p.contoh;
  if (!x) return;
  ket(`Bagaimana kelebihan dipindahkan? Bukan diundi: dibagi sebanding bobot gap kantor penerima. Contoh ${x.nama}, ${x.kanwil}.`);
  const kiri = l.el("g", { "data-pop": 1 });
  kartu(l, "pink", kiri, 14).ukur(60, 150, 300, 250);
  l.teks(80, 180, x.nama, { uk: 16, tebal: true, warna: A.pink }, kiri);
  [["Baseline", val(x.baseline, s)], ["Gap dibagikan", `+ ${val(x.gap_awal, s)}`], ["Target awal", val(x.baseline + x.gap_awal, s)], ["Potensi (batas)", val(x.batas, s)], ["Kelebihan", val(x.kelebihan, s)]].forEach(([a, b], i) => {
    const y = 214 + i * 38, tebal = i === 4;
    l.teks(80, y, a, { uk: 12.5, kelas: "mut", tebal }, kiri);
    pas(l.teks(340, y, b, { uk: 14, tebal: true, anchor: "end", warna: tebal ? A.pink : undefined }, kiri), 170);
  });
  l.bunyi("pop", 1).muncul(kiri, 500, 8).tunggu(2600);
  ket(`${x.nama} ditahan di potensinya. Kelebihan ${val(x.kelebihan, s)} dibagikan ke ${nf(x.n_penerima)} kantor lain di ${x.kanwil} yang belum penuh.`, A.pink);
  const maks = Math.max(...x.penerima.map((r) => r.bobot), 0.01), kanan = l.el("g", { "data-pop": 1 });
  kartu(l, "hijau", kanan, 14).ukur(390, 150, 510, 250);
  l.teks(410, 180, "Penerima: bobot dan tambahan", { uk: 14, tebal: true, warna: A.hijau }, kanan);
  const g = grup(l);
  x.penerima.forEach((r, i) => {
    const y = 212 + i * 36;
    pas(l.teks(410, y + 4, r.nama, { uk: 12, tebal: true }, g.gt), 150);
    l.el("rect", { x: BX - 20, y: y - 8, width: Math.max((r.bobot / maks) * BL, 3), height: 16, rx: 7, fill: "url(#pgV-hijau)" }, "", g.gb);
    l.teks(BX - 20 + BL + 10, y + 4, `${pct(r.bobot, 1)}  +${val(r.tambah, s)}`, { uk: 11, tebal: true, kelas: "mut" }, g.gt);
  });
  l.bunyi("pop", 2).muncul(kanan, 500, 8);
  tampil(l, g, 1400).tunggu(1600);
  ket("Rumusnya: tambahan kantor = kelebihan × bobot kantor ÷ jumlah bobot semua kantor yang belum penuh. Bobot memakai informasi yang sama dengan pembagian awal.");
  const f = l.el("g", { "data-pop": 1 });
  kartu(l, "violet", f, 14).ukur(60, 414, 840, 86);
  l.teks(80, 442, "Tanpa undian, tanpa tebakan", { uk: 14, tebal: true, warna: A.violet }, f);
  const t = paragraf(l, 80, 464, "Pemindahan ini deterministik: hitung ulang kapan pun hasilnya sama. Setelah dipindah, hasil dihitung ulang per segmen dan dibulatkan, lalu dicek lagi; diulang sampai tidak ada kantor yang melewati potensinya.", 800, 11.5, { kelas: "mut" });
  f.append(t.g);
  l.bunyi("lulus").muncul(f, 500, 8).tunggu(6000);
  sembunyi(l, kiri, kanan, g.gb, g.gt, f);
}

/** Bagian gap yang selesai oleh metode dan yang perlu keputusan manual, dengan tiga alasannya. */
export function porsiManual(l, c) {
  const { sk, s, ket } = c, p = sk.pindah, man = p.di_atas_potensi;
  if (!p.gap) return;
  ket(`Berapa yang harus manual? Dari gap ${val(p.gap, s)}, ${pct(p.persen_metode, 1)} selesai oleh metode statistik; sisanya perlu keputusan orang.`, man.n ? A.pink : A.hijau);
  const g = l.el("g", { "data-pop": 1 }), lb = 780, hijau = Math.max(lb * p.persen_metode, 3);
  kartu(l, "biru", g, 14).ukur(60, 150, 840, 96);
  l.teks(80, 178, `Gap ${val(p.gap, s)}`, { uk: 14, tebal: true }, g);
  l.el("rect", { x: 90, y: 192, width: lb - 60, height: 30, rx: 12, fill: "#ffffff", "fill-opacity": 0.6 }, "", g);
  const b1 = l.el("rect", { x: 90, y: 192, width: hijau * (lb - 60) / lb, height: 30, rx: 12, fill: "url(#pgV-hijau)" }, "", g);
  if (man.n) l.el("rect", { x: 90 + hijau * (lb - 60) / lb, y: 192, width: Math.max((lb - 60) * (1 - p.persen_metode), 3), height: 30, rx: 8, fill: "url(#pgV-pink)" }, "", g);
  l.teks(100, 213, `Metode ${pct(p.persen_metode, 1)}`, { uk: 12, tebal: true, warna: "#ffffff" }, g);
  l.bunyi("pop", 1).muncul(g, 500, 8).tumbuh(b1, 900, "kiri").tunggu(1800);
  const alasan = [
    ["pink", "Di atas potensi", `${nf(man.n)} kantor`, man.n ? `${val(man.kelebihan, s)} melewati potensi; baseline-nya sendiri sudah di atas, jadi tidak ada gap yang bisa dipindah. Perlu ditinjau orang.` : "Tidak ada.", "Manual"],
    ["biru", "Tanpa batas", `${nf(p.tanpa_batas.n)} kantor`, "Potensi tidak ada atau sudah di bawah realisasi (DKI, Banten). Tidak diperiksa, tetap memakai pembagian bobot.", "Tidak diperiksa"],
    ["kuning", "Dikunci pengguna", `${nf(p.terkunci)} kantor`, "Targetnya ditetapkan pengguna; nilainya tetap dan tidak ikut bergeser.", "Manual oleh pengguna"],
  ].map(([pair, judul, n, ket2, tag], i) => {
    const q = l.el("g", { "data-pop": 1 }), x = 60 + i * 285;
    kartu(l, pair, q, 14).ukur(x, 266, 270, 220);
    l.teks(x + 16, 294, judul, { uk: 14, tebal: true, warna: A[pair] }, q);
    l.teks(x + 16, 326, n, { uk: 20, tebal: true }, q);
    q.append(paragraf(l, x + 16, 352, ket2, 240, 11, { kelas: "mut" }).g);
    l.teks(x + 16, 470, tag, { uk: 11.5, tebal: true, warna: A[pair] }, q);
    return q;
  });
  alasan.forEach((q, i) => l.bunyi("pop", i + 2).muncul(q, 450, 8).tunggu(1400));
  l.tunggu(4200);
  sembunyi(l, g, alasan);
}
