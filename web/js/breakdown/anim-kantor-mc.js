// Bab tambahan animasi kantor: uji mundur calon bobot gap (termasuk potensi kabupaten/kota). Angka dari
// d.uji_lokal. Bab peluang ada di anim-kantor-peluang.js.
import { A, label, pas } from "../ui/adegan.js";
import { nf, pct } from "../core/fmt.js";

const lengkap = (v, s) => (s === "rupiah" ? `Rp${nf(v)}` : nf(v));
/** Nama pendek calon bobot untuk dibaca orang awam (kode metode tetap dipakai di data). */
const NAMA = {
  proporsional: "Porsi realisasi", potensi: "Potensi BPS provinsi", pdrb: "Porsi × laju PDRB", campuran: "Porsi + potensi BPS",
  kolam: "Sisa potensi kab/kota", kolam_kanwil: "Sisa potensi per kanwil", kolam_campuran: "Porsi + sisa potensi",
  kolam_jabo: "Porsi + sisa potensi, Jabodetabek gabung",
};
const nama = (m) => NAMA[m] || m;

/** Bab bobot gap: setiap calon bobot diuji mundur, batang deviasi-error WAPE, yang lolos hijau, terpilih dilingkari. */
export function babBobot(l, c) {
  const { r, d, s, ket } = c, u = d.uji_lokal;
  if (!u?.langkah?.length) return;
  l.bab("Bobot gap diuji");
  ket(`Bab 4 · Calon cara membagi gap diuji mundur pada ${u.asal.join(", ")}: bagi kenaikan nyata tiap tahun, ukur deviasi-error-nya (WAPE).`);
  l.tunggu(1500);
  const n = u.langkah.length, tinggi = Math.min(34, 300 / n), y0 = 140, X0 = 330, LB = 360;
  const maks = Math.max(...u.langkah.map((x) => x.wape || 0));
  const baris = u.langkah.map((x, i) => {
    const y = y0 + i * (tinggi + 6), w = Math.max((LB * (x.wape || 0)) / maks, 3), g = l.el("g");
    const pair = x.metode === u.terpilih ? "hijau" : x.diterima ? "biru" : x.alasan === "pembanding" ? "ungu" : "pink";
    pas(l.teks(X0 - 12, y + tinggi / 2 + 5, nama(x.metode), { uk: 13, tebal: true, anchor: "end" }, g), X0 - 24);
    const b = l.el("rect", { x: X0, y, width: w, height: tinggi, rx: 8, fill: `url(#pgL-${pair})`, filter: "url(#pgsh)" });
    const t = pas(l.teks(X0 + w + 10, y + tinggi / 2 + 5, x.wape == null ? "tidak bisa diuji" : `${pct(x.wape, 1)} · ${x.alasan}`, { uk: 12, warna: A[pair] }), 940 - X0 - w - 10);
    return { g, b, t, y, w, x };
  });
  baris.forEach(({ g, b, t, x }, i) => {
    if (i === 1) ket("Calon diterima hanya bila deviasi-error-nya turun dibanding calon terbaik sebelumnya, pada tahun uji yang sama.");
    if (x.metode.startsWith("kolam") && !baris.slice(0, i).some((q) => q.x.metode.startsWith("kolam"))) {
      ket("Calon potensi: sisa potensi kabupaten/kota (potensi dikurangi realisasi kantor, tidak boleh negatif).", A.hijau);
    }
    l.bunyi("pop", i).muncul(g, 300).tumbuh(b, 600).muncul(t, 300).tunggu(i === 0 ? 1500 : 900);
  });
  const pilih = baris.find((q) => q.x.metode === u.terpilih) || baris[0];
  const cincin = l.el("rect", { x: X0 - 6, y: pilih.y - 5, width: pilih.w + 12, height: tinggi + 10, rx: 12, fill: "none", stroke: A.violet, "stroke-width": 3.5 });
  ket(`Terpilih: ${nama(u.terpilih)}. Deviasi-error ${pct(pilih.x.wape, 1)} dibanding porsi realisasi ${pct(u.langkah[0].wape, 1)}.`, A.hijau);
  l.bunyi("lulus").muncul(cincin, 500).tunggu(3500);
  const yb = y0 + n * (tinggi + 6) + 30, isi = [cincin, ...baris.flatMap((q) => [q.g, q.b, q.t])];
  if (r.kolam) {
    const sisa = Math.max(r.kolam - r.realisasi, 0);
    const k = label(l, 120, yb, [`Potensi ${r.nama}: ${lengkap(r.kolam, s)}`, `realisasi ${lengkap(r.realisasi, s)}, cakupan ${pct(r.realisasi / r.kolam, 0)}, sisa ${lengkap(sisa, s)}`], sisa > 0 ? "hijau" : "kuning", "start", 14);
    l.muncul(k, 500, 6).tunggu(2500);
    isi.push(k);
    if (!sisa) {
      ket("Kantor ini sudah melampaui potensinya: sisa potensi nol, jadi bagian gapnya hanya dari separuh porsi realisasi.", A.kuning);
      l.tunggu(3500);
    }
  }
  l.bersama(...isi.map((e) => (x) => x.hilang(e, 300)));
}
