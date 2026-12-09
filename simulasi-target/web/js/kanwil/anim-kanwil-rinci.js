// Dua bab animasi kanwil sesudah pemeriksaan dari bawah: target tiap kanwil per segmen (PPU, PBPU, PMI) dan per skala usaha
// (besar sampai mikro). Angka dari skenario_kanwil.rinci (services/rinci_kanwil.py).
import { A, kartu, paragraf, pas } from "../ui/adegan.js";
import { nf, pct, val } from "../core/fmt.js";
import { X0, grup, sembunyi, tampil } from "./anim-kanwil-alat.js";

const SEG = { PPU: ["Penerima upah", "ungu"], PBPU: ["Bukan penerima upah", "oranye"], PMI: ["Pekerja migran", "pink"], Total: ["Total", "ungu"] };
const SK = { "PU-1": "ungu", "PU-2": "biru", "PU-3": "cyan", "PU-4": "hijau", "PU-5": "kuning", BPU: "oranye", TKI: "pink" };
const LEBAR = 560;

/** Satu batang 100% bersusun: tiap potongan sepanjang porsinya, tulisan persen di potongan yang cukup lebar. */
export function susun(l, { gb, gt }, y, nama, bagian, warna, total, tebal) {
  pas(l.teks(60, y + 4, nama, { uk: 12, tebal: true, anchor: "start" }, gt), 145);
  const jml = bagian.reduce((t, b) => t + b.target, 0) || 1;
  let x = X0;
  bagian.filter((b) => b.target > 0).forEach((b) => {
    const w = Math.max((b.target / jml) * LEBAR, 3);
    l.el("rect", { x: x + 1, y: y - 9, width: Math.max(w - 2, 2), height: 18, rx: 6, fill: `url(#pgV-${warna(b)})` }, "", gb);
    if (w > 44) l.teks(x + w / 2, y + 4, pct(b.target / jml, 0), { uk: 10.5, tebal: true, warna: "#ffffff", anchor: "middle" }, gt);
    x += w;
  });
  l.teks(X0 + LEBAR + 10, y + 4, total, { uk: 11, tebal: !!tebal, kelas: "mut" }, gt);
}

const legendaBawah = (l, items) => {
  const g = l.el("g");
  items.forEach(([p, t], i) => { l.el("rect", { x: 60 + i * 190, y: 496, width: 12, height: 12, rx: 3, fill: A[p] }, "", g); l.teks(78 + i * 190, 507, t, { uk: 11, kelas: "mut" }, g); });
  return g;
};

/** Bab segmen: komposisi target tiap kanwil per segmen, lalu kenaikan satu kanwil sebagai contoh. */
export function babSegmen(l, c, no) {
  const { sk, s, ket } = c, rows = sk.rinci || [];
  if (!rows.length) return;
  l.bab("Target per segmen", true);
  ket(`Bab ${no} · Dari target tiap kanwil ke segmen kepesertaan. Targetnya jumlah target segmen semua kantor di kanwil itu, sesudah pembagian per segmen dan pembulatan.`);
  const g = grup(l), kode = rows[0].segmen.map((x) => x.kode);
  rows.forEach((r, i) => susun(l, g, 150 + i * 31, r.kanwil, r.segmen, (b) => SEG[b.kode]?.[1] || "ungu", val(r.target, s), i === 0));
  const lg = legendaBawah(l, kode.map((k) => [SEG[k]?.[1] || "ungu", SEG[k]?.[0] || k]));
  l.muncul(lg, 300);
  tampil(l, g, 1500).tunggu(2200);
  const r = rows[0], k = l.el("g", { "data-pop": 1 });
  ket(`Contoh ${r.kanwil}: tiap segmen naik dengan laju sendiri karena target nasional per segmen berbeda. Tiap kantor dibagi per segmen dengan penyesuaian bergantian (RAS) sampai baris dan kolomnya cocok.`);
  sembunyi(l, g.gb, g.gt, lg);
  kartu(l, "ungu", k, 14).ukur(60, 150, 840, 60 + r.segmen.length * 44);
  ["Segmen", "Realisasi", "Baseline", "Target", "Naik"].forEach((h, i) => l.teks([80, 480, 610, 740, 890][i], 180, h, { uk: 12, tebal: true, kelas: "mut", anchor: i ? "end" : "start" }, k));
  r.segmen.forEach((x, j) => [SEG[x.kode]?.[0] || x.kode, val(x.realisasi, s), val(x.baseline, s), val(x.target, s), x.realisasi > 0 ? `${x.target >= x.realisasi ? "+" : "−"}${pct(Math.abs(x.target / x.realisasi - 1), 1)}` : "-"].forEach((t, i) =>
    l.teks([80, 480, 610, 740, 890][i], 214 + j * 44, t, { uk: 14, tebal: i === 0 || i === 3, anchor: i ? "end" : "start", warna: i === 3 ? A[SEG[x.kode]?.[1] || "ungu"] : undefined }, k)));
  l.bunyi("pop", 2).muncul(k, 500, 8).tunggu(4200);
  const p = paragraf(l, 64, 160 + 60 + r.segmen.length * 44, `Jumlah semua segmen = target ${r.kanwil} ${val(r.target, s)}.`, 800, 12, { kelas: "mut" });
  l.muncul(p.g, 400).tunggu(2800);
  sembunyi(l, k, p.g);
}

/** Bab skala: target segmen PU dibagi menurut komposisi skala tahun terakhir untuk kanwil terbesar, lalu semua kanwil. */
export function babSkala(l, c, no) {
  const { sk, s, ket } = c, rows = sk.rinci || [];
  if (!rows.length || !rows[0].skala.length) return;
  const r = rows[0], dariPU = r.skala_dari === "PU", total = r.skala.reduce((t, x) => t + x.target, 0), maks = Math.max(...r.skala.map((x) => Math.max(x.porsi, x.target / (total || 1))));
  l.bab("Target per skala usaha", true);
  ket(`Bab ${no} · Target ${dariPU ? "penerima upah (PPU)" : "kanwil"} dibagi ke skala usaha menurut komposisi realisasi tahun terakhir di kanwil itu. Contoh ${r.kanwil}: ${val(total, s)}.`);
  const g = grup(l), tahap = l.el("g", { "data-pop": 1 });
  kartu(l, "biru", tahap, 14).ukur(60, 150, 840, 70);
  l.teks(80, 178, `Target ${dariPU ? "PPU " : ""}${r.kanwil}`, { uk: 13, tebal: true }, tahap);
  l.teks(880, 190, val(total, s), { uk: 24, tebal: true, anchor: "end", warna: A.biru }, tahap);
  pas(l.teks(80, 204, "× porsi realisasi tiap skala di kanwil ini → target tiap skala, dibulatkan sisa terbesar", { uk: 11.5, kelas: "mut" }, tahap), 560);
  l.bunyi("pop", 1).muncul(tahap, 500, 8).tunggu(1800);
  r.skala.forEach((x, i) => {
    const y = 258 + i * 42, w = Math.max((x.porsi / maks) * 330, 3), warna = SK[x.kode] || "ungu";
    pas(l.teks(60, y + 4, x.nama, { uk: 12, tebal: true }, g.gt), 140);
    l.el("rect", { x: X0, y: y - 11, width: w, height: 22, rx: 8, fill: `url(#pgV-${warna})` }, "", g.gb);
    l.teks(X0 + w + 10, y + 4, `${pct(x.porsi, 1)} → ${val(x.target, s)}`, { uk: 12, tebal: true, warna: A[warna] }, g.gt);
  });
  tampil(l, g, 1500).tunggu(3200);
  sembunyi(l, tahap, g.gb, g.gt);
  ket("Semua kanwil dengan cara yang sama. Makin pekat warnanya, makin besar target skala itu di kanwil tersebut.");
  const kode = [...new Set(rows.flatMap((x) => x.skala.map((y) => y.kode)))].slice(0, 7), lebar = Math.min(110, 700 / kode.length), x0 = 215;
  const m = l.el("g"), th = l.el("g", { "data-pop": 1 });
  kode.forEach((k, j) => pas(l.teks(x0 + j * lebar + lebar / 2, 146, rows.flatMap((y) => y.skala).find((y) => y.kode === k)?.nama || k, { uk: 11, tebal: true, kelas: "mut", anchor: "middle" }, th), lebar - 6));
  rows.forEach((row, i) => {
    const y = 160 + i * 29;
    pas(l.teks(60, y + 18, row.kanwil, { uk: 12, tebal: true }, th), 145);
    kode.forEach((k, j) => {
      const x = row.skala.find((y2) => y2.kode === k), p = x ? x.porsi : 0, w = lebar - 4;
      l.el("rect", { x: x0 + j * lebar + 2, y, width: w, height: 25, rx: 8, fill: A[SK[k] || "ungu"], "fill-opacity": 0.12 + 0.8 * Math.min(p / 0.6, 1) }, "", m);
      if (x) l.teks(x0 + j * lebar + lebar / 2, y + 17, val(x.target, s), { uk: 10.5, tebal: true, anchor: "middle", warna: p > 0.3 ? "#ffffff" : undefined }, m);
    });
  });
  l.bunyi("pop", 2).muncul(th, 400).muncul(m, 700, 8).tunggu(6000);
  sembunyi(l, th, m);
}
