// Animasi skenario kanwil, sebelas bab: kenapa satu skenario tidak cukup, skenario, proyeksi, uji mundur, gap per kanwil, pemeriksaan
// dari bawah (anim-kanwil-iter.js), target per segmen dan skala usaha (anim-kanwil-rinci.js), ringkasan. Angka dari payload /api/breakdown metode kanwil (skenario_kanwil).
import { A, kartu, kepala, paragraf } from "../ui/adegan.js";
import { nf, pct, val } from "../core/fmt.js";
import { X0, batang, grup, kartuNomor, sembunyi, tampil } from "./anim-kanwil-alat.js";
import { babIterasi, babRingkas } from "./anim-kanwil-iter.js";
import { babProyeksi } from "./anim-kanwil-proyeksi.js";
import { babSegmen, babSkala } from "./anim-kanwil-rinci.js";
import { babProgram } from "./anim-kanwil-program.js";
import { babLayer } from "./anim-kanwil-layer.js";

const CARA = {
  porsi: ["Ukuran sekarang", "Gap mengikuti porsi peserta tiap kanwil sekarang"],
  naik_lalu: ["Siapa yang tumbuh", "Gap mengikuti porsi kenaikan tahun lalu"],
  potensi: ["Sisa potensi", "Gap mengikuti potensi domisili yang belum terisi"],
  campuran: ["Separuh-separuh", "Rata-rata ukuran sekarang dan sisa potensi"],
  proyeksi: ["Proyeksi kanwil", "Porsi tiap kanwil dari proyeksi rumus yang diuji seperti cabang"],
  naik_proyeksi: ["Kenaikan proyeksi", "Gap mengikuti kenaikan yang diproyeksikan tiap kanwil"],
  campuran_proyeksi: ["Proyeksi dan potensi", "Rata-rata porsi proyeksi dan sisa potensi"],
  potensi_jabo: ["Potensi bersama", "Sisa potensi, Jabodetabek dihitung satu kesatuan"],
  campuran_jabo: ["Campuran bersama", "Rata-rata ukuran dan potensi Jabodetabek bersama"],
};
const PAIR = ["ungu", "biru", "hijau", "kuning", "pink", "oranye", "violet", "cyan", "ungu"];

export function adeganKanwil(l, d, prog, layer) {
  const sk = d.skenario_kanwil, s = d.indikator === "iuran" ? "rupiah" : "orang";
  const ket = kepala(l, "Dari gap nasional ke kanwil", `Target ${d.tahun}: gap ${val(sk.gap, s)} dibagi ke kanwil dulu, baru ke kantor cabang`);
  const c = { d, sk, s, prog, layer, ket, kw: [...sk.kanwil].sort((a, b) => b.realisasi - a.realisasi) };
  babMasalah(l, c);
  babEnam(l, c);
  babProyeksi(l, c, 3);
  babUji(l, c);
  babBagi(l, c);
  babIterasi(l, c);
  babSegmen(l, c, 7);
  babSkala(l, c, 8);
  babProgram(l, c, 9);
  babLayer(l, c, 10);
  babRingkas(l, c);
}

/** Bab 1: porsi ukuran sekarang berhadapan dengan porsi potensi, kanwil demi kanwil. */
function babMasalah(l, c) {
  const { sk, kw, ket } = c, total = kw.reduce((t, r) => t + r.realisasi, 0), lain = sk.skenario.potensi ? "potensi" : "naik_lalu";
  const nmLain = lain === "potensi" ? "sisa potensi" : "kenaikan tahun lalu";
  l.bab("Satu skenario tidak cukup", true);
  ket(`Bab 1 · Siapa yang berhak atas gap? Menurut ukuran sekarang, DKI Jakarta terbesar. Menurut ${nmLain}, urutannya berubah.`);
  const a = grup(l), b = grup(l), maks = Math.max(...kw.flatMap((r) => [r.realisasi / total, r.porsi[lain] ?? 0]));
  kw.forEach((r, i) => {
    const y = 150 + i * 31, sorot = r.kanwil === "DKI Jakarta" || r.kanwil === "Jawa Barat";
    batang(l, a, y - 6, r.kanwil, r.realisasi / total, maks, "ungu", pct(r.realisasi / total, 1), { tinggi: 10, warnaNama: sorot ? A.pink : undefined, tebal: sorot });
    batang(l, b, y + 7, "", r.porsi[lain] ?? 0, maks, "oranye", pct(r.porsi[lain] ?? 0, 1), { tinggi: 10 });
  });
  const lg = l.el("g");
  [["ungu", "porsi peserta sekarang", 60], ["oranye", `porsi ${nmLain}`, 250]].forEach(([p, t, x]) => {
    l.el("rect", { x, y: 496, width: 12, height: 12, rx: 3, fill: A[p] }, "", lg);
    l.teks(x + 18, 507, t, { uk: 11, kelas: "mut" }, lg);
  });
  l.muncul(lg, 300);
  tampil(l, a).tunggu(500);
  tampil(l, b).tunggu(1800);
  const dki = kw.find((r) => r.kanwil === "DKI Jakarta"), jb = kw.find((r) => r.kanwil === "Jawa Barat");
  const k = l.el("g", { "data-pop": 1 });
  if (dki && jb && lain === "potensi") {
    kartu(l, "pink", k, 14).ukur(500, 416, 420, 106);
    l.teks(516, 440, "Mana yang benar?", { uk: 14, tebal: true, warna: A.pink }, k);
    const p = paragraf(l, 516, 460, `Potensi menurut tempat tinggal, peserta menurut alamat pemberi kerja. Potensi Jawa Barat tampak besar ` +
      `(${pct(jb.porsi.potensi, 0)}), padahal sebagian bekerja di Jakarta.`, 390, 11, { kelas: "mut" });
    k.append(p.g);
    l.bunyi("pop", 2).muncul(k, 500, 8);
    ket("Kanwil seperti DKI Jakarta tercatat peserta jauh melebihi potensinya, sedangkan Jawa Barat tampak punya banyak sisa potensi. Karena itu satu skenario saja berisiko.", A.pink);
  }
  l.tunggu(5200);
  sembunyi(l, a.gb, a.gt, b.gb, b.gt, lg, k);
}

/** Bab 2: skenario sebagai kartu bernomor. */
function babEnam(l, c) {
  const { sk, ket } = c, ks = Object.keys(sk.skenario);
  l.bab("Skenario kanwil", true);
  ket(`Bab 2 · Maka disiapkan ${nf(ks.length)} skenario cara membagi gap ke kanwil: dari ukuran, kenaikan, dan potensi, sampai proyeksi. Setiap skenario menghasilkan porsi kanwil yang berbeda.`);
  const kartu6 = ks.map((k, i) => kartuNomor(l, 60 + (i % 3) * 290, 150 + Math.floor(i / 3) * 108, 270, i + 1, CARA[k][0], CARA[k][1], PAIR[i % 6]));
  kartu6.forEach((g, i) => l.bunyi("pop", i).muncul(g, 420, 8).tunggu(900));
  l.tunggu(2800);
  sembunyi(l, kartu6);
}

/** Bab 3: uji mundur, WAPE tiap skenario, yang terkecil terpilih. */
function babUji(l, c) {
  const { sk, ket } = c, ada = sk.uji.langkah.filter((x) => x.wape != null).sort((a, b) => a.wape - b.wape), maks = Math.max(...ada.map((x) => x.wape));
  l.bab("Uji mundur", true);
  ket(`Bab 4 · Skenario mana yang paling cocok? Setiap skenario membagi kenaikan nasional tahun lalu ke kanwil, lalu dibandingkan dengan kenaikan nyata.`);
  const g = grup(l);
  ada.forEach((x, i) => batang(l, g, 160 + i * 36, CARA[x.skenario][0], x.wape, maks, x.terbaik ? "hijau" : "ungu", `${pct(x.wape, 1)}${x.terbaik ? "  terbaik" : ""}`,
    { tinggi: 18, tebal: x.terbaik, warnaTeks: x.terbaik ? A.hijau : undefined, pudar: !x.terbaik }));
  tampil(l, g, 1400).tunggu(1500);
  ket(`Yang selisihnya (WAPE) paling kecil menang: ${sk.uji.langkah.find((x) => x.skenario === sk.uji.terbaik)?.label}. Makin pendek batang, makin dekat dengan kenyataan.`, A.hijau);
  const k = l.el("g", { "data-pop": 1 });
  kartu(l, sk.mode === "manual" ? "kuning" : "hijau", k, 14).ukur(60, 160 + ada.length * 36 + 6, 840, 52);
  const dipakai = sk.uji.langkah.find((x) => x.skenario === sk.dipakai);
  l.teks(80, 160 + ada.length * 36 + 38, sk.mode === "manual" ? `Dipilih manual: ${dipakai.label}. Terbaik menurut uji: ${sk.uji.langkah.find((x) => x.skenario === sk.uji.terbaik).label}.`
    : `Dipakai: ${dipakai.label}, otomatis dari uji mundur. Bisa diganti manual di halaman Kanwil.`, { uk: 13, tebal: true }, k);
  l.bunyi("lulus").muncul(k, 500, 8).tunggu(4200);
  sembunyi(l, g.gb, g.gt, k);
}

/** Bab 4: gap tiap kanwil menurut skenario terpilih. */
function babBagi(l, c) {
  const { sk, s, ket } = c, kw = [...sk.kanwil].sort((a, b) => b.gap_awal - a.gap_awal), maks = kw[0].gap_awal;
  l.bab("Gap per kanwil", true);
  ket(`Bab 5 · Skenario terpilih membagi gap ${val(sk.gap, s)}. Porsi kanwil dikali gap, jadi tiap kanwil tahu bagiannya.`);
  const g = grup(l);
  kw.forEach((r, i) => batang(l, g, 160 + i * 31, r.kanwil, r.gap_awal, maks, PAIR[i % 6], `${val(r.gap_awal, s)}  (${pct(r.gap_awal / (sk.gap || 1), 1)})`, { tinggi: 16 }));
  tampil(l, g, 1400).tunggu(1800);
  const p = paragraf(l, X0, 160 + kw.length * 31 + 16, "Di dalam kanwil, gap dibagi ke kantor menurut porsi peserta kantor itu di kanwilnya.", 640, 12, { kelas: "mut" });
  l.muncul(p.g, 450).tunggu(3800);
  sembunyi(l, g.gb, g.gt, p.g);
}
