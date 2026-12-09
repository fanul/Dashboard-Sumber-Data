// Bab tambahan animasi kantor: uji mundur calon bobot gap (termasuk potensi kabupaten/kota). Angka dari
// d.uji_lokal. Bab peluang ada di anim-kantor-peluang.js.
import { A, dinamis, label, paragraf, pas } from "../ui/adegan.js";
import { nf, pct, val } from "../core/fmt.js";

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
  ket(`Bab 4 · Gap dibagi ke kantor menurut bobot. Ada ${u.langkah.length} calon bobot, masing-masing diuji mundur pada tahun ${u.asal.join(", ")}.`);
  l.tunggu(1500);
  contoh(l, c);
  const n = u.langkah.length, tinggi = Math.min(34, 300 / n), y0 = 140, X0 = 330, LB = 360;
  const maks = Math.max(...u.langkah.map((x) => x.wape || 0));
  const cepat = dinamis(n - 1, 4), baris = u.langkah.map((x, i) => {
    const y = y0 + i * (tinggi + 6), w = Math.max((LB * (x.wape || 0)) / maks, 3), g = l.el("g");
    const pair = x.metode === u.terpilih ? "hijau" : x.diterima ? "biru" : x.alasan === "pembanding" ? "ungu" : "pink";
    pas(l.teks(X0 - 12, y + tinggi / 2 + 5, nama(x.metode), { uk: 13, tebal: true, anchor: "end" }, g), X0 - 24);
    const b = l.el("rect", { x: X0, y, width: w, height: tinggi, rx: 8, fill: `url(#pgL-${pair})`, filter: "url(#pgsh)" });
    const t = pas(l.teks(X0 + w + 10, y + tinggi / 2 + 5, x.wape == null ? "tidak bisa diuji" : `${pct(x.wape, 1)} · ${String(x.alasan).replace("deviasi-error", "selisih")}`, { uk: 12, warna: A[pair] }), 940 - X0 - w - 10);
    return { g, b, t, y, w, x };
  });
  baris.forEach(({ g, b, t, x }, i) => {
    if (i === 1) ket("Calon diterima hanya bila selisihnya lebih kecil daripada calon terbaik sebelumnya, pada tahun uji yang sama.");
    if (x.metode.startsWith("kolam") && !baris.slice(0, i).some((q) => q.x.metode.startsWith("kolam"))) {
      ket("Calon potensi: sisa potensi kabupaten/kota (potensi dikurangi realisasi kantor, tidak boleh negatif).", A.hijau);
    }
    l.bunyi("pop", i).muncul(g, 300).tumbuh(b, 600 * (i ? cepat : 1)).muncul(t, 300).tunggu(i === 0 ? 1500 : 900 * cepat);
  });
  const pilih = baris.find((q) => q.x.metode === u.terpilih) || baris[0];
  const cincin = l.el("rect", { x: X0 - 6, y: pilih.y - 5, width: pilih.w + 12, height: tinggi + 10, rx: 12, fill: "none", stroke: A.violet, "stroke-width": 3.5 });
  ket(`Intinya: terpilih ${nama(u.terpilih)}. Rata-rata selisihnya ${pct(pilih.x.wape, 1)}, dibanding ${pct(u.langkah[0].wape, 1)} bila hanya memakai porsi realisasi.`, A.hijau);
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

/** Contoh hitungan deviasi-error bobot gap dengan kantor yang diklik, tahun uji terakhir (services/ilustrasi.py bobot). */
function contoh(l, c) {
  const { r, s, ket, d } = c, x = c.u?.bobot, u = d.uji_lokal;
  if (!x) return;
  const pilih = [...new Set(["proporsional", u.terpilih])].filter((m) => x.cara[m]), X0 = 330, LB = 400;
  const maks = Math.max(Math.abs(x.naik), ...pilih.map((m) => Math.abs(x.cara[m].bagian))) * 1.05, px = (v) => X0 + (LB * Math.max(v, 0)) / maks;
  ket(`Cara menguji: kenaikan nasional ${x.uji} yang benar terjadi (${val(x.naik_total, s)}) dibagi ke kantor memakai tiap bobot, lalu dicocokkan dengan kenaikan nyata tiap kantor.`);
  const garis = l.el("g"), isi = [garis];
  l.el("path", { d: `M${px(x.naik)} 148V${170 + pilih.length * 80}`, stroke: A.hijau, "stroke-width": 3, "stroke-dasharray": "7 5" }, "", garis);
  l.teks(px(x.naik), 142, `kenaikan nyata ${r.nama} ${x.uji}: ${nf(x.naik)}`, { uk: 12, tebal: true, warna: A.hijau, anchor: "middle" }, garis);
  l.bunyi("garis").gambar(garis, 700).tunggu(1500);
  pilih.forEach((m, i) => {
    const v = x.cara[m], y = 165 + i * 80, g = l.el("g");
    pas(l.teks(X0 - 14, y + 18, nama(m), { uk: 13, tebal: true, anchor: "end" }, g), X0 - 30);
    l.teks(X0 - 14, y + 36, `bobot ${pct(v.bobot, 3)}`, { uk: 10, kelas: "mut", anchor: "end" }, g);
    const b = l.el("rect", { x: X0, y, width: Math.max(px(v.bagian) - X0, 3), height: 26, rx: 9, fill: `url(#pgL-${m === u.terpilih ? "hijau" : "ungu"})`, filter: "url(#pgsh)" });
    const e = l.el("g");
    l.el("path", { d: `M${px(v.bagian)} ${y + 34}H${px(x.naik)}`, stroke: A.pink, "stroke-width": 4, "stroke-linecap": "round" }, "", e);
    l.teks(Math.max(px(v.bagian), px(x.naik)) + 10, y + 18, `bagian ${nf(v.bagian)}`, { uk: 11, tebal: true }, e);
    l.teks(Math.max(px(v.bagian), px(x.naik)) + 10, y + 36, `selisih ${nf(v.selisih)}`, { uk: 11, tebal: true, warna: A.pink }, e);
    ket(`${nama(m)}: ${pct(v.bobot, 3)} × ${val(x.naik_total, s)} = ${nf(v.bagian)}, meleset ${nf(v.selisih)} dari kenaikan nyata.`);
    l.bunyi("pop", i * 3).muncul(g, 300).tumbuh(b, 700).gambar(e, 500).tunggu(3800);
    isi.push(g, b, e);
  });
  const w = x.cara[pilih[0]], yb = 185 + pilih.length * 80;
  const p = paragraf(l, 62, yb, `Selisih semua kantor dijumlah lalu dibagi jumlah kenaikan nyata (WAPE). Contoh ${nama(pilih[0]).toLowerCase()} di ${x.uji}: ` +
    `${val(w.jumlah_selisih, s)} ÷ ${val(x.naik_mutlak, s)} = ${pct(w.wape, 1)}. Angkanya besar karena naik-turun per kantor jauh lebih beragam daripada jumlahnya; yang dicari adalah calon dengan angka paling kecil.`, 820, 12);
  ket("Dari selisih satu kantor ke selisih semua kantor.");
  l.muncul(p.g, 500).tunggu(6500);
  l.bersama(...[...isi, p.g].map((e) => (q) => q.hilang(e, 300)));
  ket(`Rata-rata selisih semua tahun uji untuk ${u.langkah.length} calon. Calon diterima bila lebih kecil dari calon terbaik sebelumnya.`);
}
