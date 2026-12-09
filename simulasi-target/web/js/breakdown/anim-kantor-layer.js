// Bab animasi kantor: tuas lima lapis khusus kantor ini. Peluang menyentuh target resmi tanpa tuas, dengan separuh tuas utama,
// tuas utama, dan semua tuas ke median segmen (Monte Carlo dengan hasil alami ditambah tuas), lalu lapis terikat per segmen dan
// tindakan khusus kantor ini. Angka dari /api/analisa-layer (services/analisa_layer.py, analisa_kantor.py).
import { label, paragraf } from "../ui/adegan.js";
import { pct, short } from "../core/fmt.js";
import { batang, grup, sembunyi, tampil } from "../kanwil/anim-kanwil-alat.js";

const SEG = { PU: "PPU", BPU: "PBPU" };

export function babLayerKantor(l, c) {
  const { r, layer: d, ket } = c, a = d?.ringkas?.[r.kode];
  if (!a) return;
  l.bab("Tuas peluang", true);
  const no = l.babs.length;
  ket(`Bab ${no} · Seberapa besar peluang ${r.nama} naik bila lapis yang mengikatnya digarap? Tuas = churn dan peserta baru kantor ini dinaikkan ke median segmennya.`);
  l.tunggu(1200);
  const g = grup(l), maks = Math.max(a.peluang_semua, a.peluang_kini, 0.05) * 1.05;
  [["Tanpa tuas", a.peluang_kini, "ungu"], ["Separuh tuas utama", a.peluang_separuh, "cyan"], ["Tuas utama penuh", a.peluang_utama, "biru"], ["Semua tuas", a.peluang_semua, "hijau"]]
    .forEach(([n, v, p], i) => batang(l, g, 175 + i * 44, n, v, maks, p, pct(v, 0), { tinggi: 20, tebal: i === 0 }));
  tampil(l, g, 1600).tunggu(1800);
  const p1 = paragraf(l, 215, 175 + 4 * 44 + 16, `Peluang menyentuh target resmi ${short(a.target)} bila tren berjalan: ${pct(a.peluang_kini, 0)}. Hasil alami sekitar ${short(a.alami_p50)}, ${a.kekurangan > 0 ? `kurang ${short(a.kekurangan)}` : `sudah lebih ${short(-a.kekurangan)}`}. Tuas adalah skenario, bukan jaminan.`, 660, 12.5, { tebal: true });
  l.muncul(p1.g, 450).tunggu(6000);
  sembunyi(l, g.gb, g.gt, p1.g);

  const rows = d.kantor.filter((x) => x.kode === r.kode), kartu = [];
  ket(`Bab ${no} · Lapis terikat tiap segmen ${r.nama}, dan tindakan yang paling besar pengaruhnya.`);
  rows.forEach((x, i) => {
    const k = label(l, 80, 160 + i * 66, [`${SEG[x.segmen]}: ${d.lapis[x.lapis]}`, `cakupan ${pct(x.cakupan, 0)} · churn ${pct(x.churn, 0)} · peserta baru ${pct(x.akuisisi, 1)} dari kolam`], x.lapis === "L5" ? "oranye" : x.lapis === "L34" ? "biru" : x.lapis === "L1" ? "pink" : x.lapis === "DATA" ? "kuning" : "hijau", "start", 14);
    kartu.push(k);
    l.bunyi("pop", i * 2).muncul(k, 450, 8).tunggu(2600);
  });
  const tindakan = a.rekomendasi.slice(0, 2).join(" ") || "Tidak ada tuas yang bisa dihitung; kolam kantor ini perlu dikoreksi dulu.";
  const p2 = paragraf(l, 82, 160 + rows.length * 66 + 20, tindakan, 800, 13, { tebal: true });
  ket("Tindakan di atas dihitung dari angka kantor ini sendiri, bukan template wilayah.");
  l.bunyi("hasil").muncul(p2.g, 500).tunggu(8000);
  l.bersama(...[...kartu, p2.g].map((e) => (q) => q.hilang(e, 300)));
}
