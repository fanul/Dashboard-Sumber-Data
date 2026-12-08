// Dua bab tambahan animasi kantor: uji mundur calon bobot gap (termasuk kolam potensi kabupaten/kota) dan
// simulasi Monte Carlo (rentang target dan peluang tercapai). Angka dari d.uji_lokal dan /api/monte-carlo.
import { A, label, paragraf } from "../ui/adegan.js";
import { nf, pct, val } from "../core/fmt.js";

const lengkap = (v, s) => (s === "rupiah" ? `Rp${nf(v)}` : nf(v));

/** Bab bobot gap: setiap calon bobot diuji mundur, batang deviasi-error WAPE, yang lolos hijau, terpilih dilingkari. */
export function babBobot(l, c) {
  const { r, d, s, ket } = c, u = d.uji_lokal;
  if (!u?.langkah?.length) return;
  l.bab("Bobot gap diuji");
  ket(`Bab 4 · Calon cara membagi gap diuji mundur pada ${u.asal.join(", ")}: bagi kenaikan nyata tiap tahun, ukur deviasi-error-nya (WAPE).`);
  l.tunggu(1500);
  const n = u.langkah.length, tinggi = Math.min(34, 300 / n), y0 = 140, X0 = 330, LB = 420;
  const maks = Math.max(...u.langkah.map((x) => x.wape || 0));
  const baris = u.langkah.map((x, i) => {
    const y = y0 + i * (tinggi + 6), w = Math.max((LB * (x.wape || 0)) / maks, 3), g = l.el("g");
    const pair = x.metode === u.terpilih ? "hijau" : x.diterima ? "biru" : x.alasan === "pembanding" ? "ungu" : "pink";
    l.teks(X0 - 12, y + tinggi / 2 + 5, x.metode, { uk: 13, tebal: true, anchor: "end" }, g);
    const b = l.el("rect", { x: X0, y, width: w, height: tinggi, rx: 8, fill: `url(#pgL-${pair})`, filter: "url(#pgsh)" });
    const t = l.teks(X0 + w + 10, y + tinggi / 2 + 5, x.wape == null ? "tidak bisa diuji" : `${pct(x.wape, 1)} · ${x.alasan}`, { uk: 12, warna: A[pair] });
    return { g, b, t, y, w, x };
  });
  baris.forEach(({ g, b, t, x }, i) => {
    if (i === 1) ket("Calon diterima hanya bila deviasi-error-nya turun dibanding calon terbaik sebelumnya, pada tahun uji yang sama.");
    if (x.metode.startsWith("kolam") && !baris.slice(0, i).some((q) => q.x.metode.startsWith("kolam"))) {
      ket("Calon kolam: sisa kolam potensi kabupaten/kota (potensi dikurangi realisasi kantor, tidak boleh negatif).", A.hijau);
    }
    l.muncul(g, 300).tumbuh(b, 600).muncul(t, 300).tunggu(i === 0 ? 1500 : 900);
  });
  const pilih = baris.find((q) => q.x.metode === u.terpilih) || baris[0];
  const cincin = l.el("rect", { x: X0 - 6, y: pilih.y - 5, width: pilih.w + 12, height: tinggi + 10, rx: 12, fill: "none", stroke: A.violet, "stroke-width": 3.5 });
  ket(`Terpilih ${u.terpilih}: ${u.label}. Deviasi-error ${pct(pilih.x.wape, 1)} dibanding porsi realisasi ${pct(u.langkah[0].wape, 1)}.`, A.hijau);
  l.muncul(cincin, 500).tunggu(3500);
  const yb = y0 + n * (tinggi + 6) + 30, isi = [cincin, ...baris.flatMap((q) => [q.g, q.b, q.t])];
  if (r.kolam) {
    const sisa = Math.max(r.kolam - r.realisasi, 0);
    const k = label(l, 120, yb, [`Kolam ${r.nama}: ${lengkap(r.kolam, s)}`, `realisasi ${lengkap(r.realisasi, s)}, cakupan ${pct(r.realisasi / r.kolam, 0)}, sisa ${lengkap(sisa, s)}`], sisa > 0 ? "hijau" : "kuning", "start", 14);
    l.muncul(k, 500, 6).tunggu(2500);
    isi.push(k);
    if (!sisa) {
      ket("Kantor ini sudah melampaui kolamnya: sisa kolam nol, jadi bagian gapnya hanya dari separuh porsi realisasi.", A.kuning);
      l.tunggu(3500);
    }
  }
  l.bersama(...isi.map((e) => (x) => x.hilang(e, 300)));
}

/** Bab peluang: rentang hasil alami dan rentang target dari Monte Carlo, garis target resmi, lalu peluangnya. */
export function babPeluang(l, c) {
  const { r, s, ket, mc } = c, m = mc?.kantor?.find((x) => x.kode === r.kode);
  if (!m) return;
  l.bab("Peluang tercapai");
  ket(`Bab 9 · ${nf(mc.putaran)} putaran acak: proyeksi nasional dan ramalan kantor diacak sesuai deviasi-error uji mundurnya.`);
  l.tunggu(1500);
  const lo = Math.min(m.alami_p10, m.target_p10, r.target) * 0.97, hi = Math.max(m.alami_p90, m.target_p90, r.target) * 1.03;
  const X0 = 150, LB = 660, x = (v) => X0 + (LB * (v - lo)) / (hi - lo);
  const jalur = (y, a, b, p50, pair, nama) => {
    const g = l.el("g");
    l.teks(X0, y - 18, nama, { uk: 13, tebal: true }, g);
    const b0 = l.el("rect", { x: x(a), y, width: Math.max(x(b) - x(a), 3), height: 30, rx: 15, fill: `url(#pgL-${pair})`, filter: "url(#pgsh)" });
    const t = l.el("g");
    l.el("circle", { cx: x(p50), cy: y + 15, r: 7, fill: "#ffffff", stroke: A[pair], "stroke-width": 3 }, "", t);
    l.teks(x(a), y + 50, `P10 ${val(a, s)}`, { uk: 11, kelas: "mut", anchor: "middle" }, t);
    l.teks(x(p50), y + 50, `P50 ${val(p50, s)}`, { uk: 11, tebal: true, anchor: "middle" }, t);
    l.teks(x(b), y + 50, `P90 ${val(b, s)}`, { uk: 11, kelas: "mut", anchor: "middle" }, t);
    l.muncul(g, 300).tumbuh(b0, 800).muncul(t, 400);
    return [g, b0, t];
  };
  const a = jalur(195, m.alami_p10, m.alami_p90, m.alami_p50, "ungu", "Hasil alami: tren berjalan tanpa usaha tambahan");
  ket("Batang ungu: 80% putaran berakhir di rentang ini bila kantor hanya mengikuti trennya.");
  l.tunggu(3000);
  const b = jalur(305, m.target_p10, m.target_p90, m.target_p50, "pink", "Target yang akan keluar bila proyeksi meleset");
  ket("Batang pink: target kantor ikut bergeser bila proyeksi nasional dan porsi tren meleset.");
  l.tunggu(3000);
  const gr = l.el("g");
  l.el("path", { d: `M${x(r.target)} 150V370`, stroke: A.hijau, "stroke-width": 3, "stroke-dasharray": "7 5" }, "", gr);
  l.teks(x(r.target), 142, `Target resmi ${val(r.target, s)}`, { uk: 13, tebal: true, warna: A.hijau, anchor: "middle" }, gr);
  l.muncul(gr, 500).tunggu(2000);
  const pair = m.peluang >= 0.5 ? "hijau" : m.peluang >= 0.25 ? "kuning" : "pink";
  const k = label(l, 150, 420, [`Peluang menyentuh target dengan tren saja: ${pct(m.peluang, 0)}`, `bagian putaran yang hasil alaminya ≥ ${lengkap(r.target, s)}`], pair, "start", 16);
  const p = paragraf(l, 152, 490, `Nasional: ${pct(mc.nasional.peluang, 1)}. Sisanya adalah dorongan yang harus dicari kantor di luar trennya.`, 640, 12, { kelas: "mut" });
  l.muncul(k, 500, 6).tunggu(1500).muncul(p.g, 500).tunggu(4500);
  l.bersama(...[...a, ...b, gr, k, p.g].map((e) => (q) => q.hilang(e, 300)));
}
