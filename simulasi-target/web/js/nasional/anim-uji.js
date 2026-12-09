// Animasi naskah nasional, dibagi per bab: data, cara rumus bekerja, uji mundur, banding patokan naive, pemeriksaan
// kesalahan, keputusan greedy, dan proyeksi dengan rentang 80%. Angka dari /api/uji-mundur (fungsi backtest, uji
// residual, dan langkah greedy yang sama dengan tabel uji). Bab 3 sampai 7 ada di anim-uji-bt.js dan anim-uji-tes.js.
import { tube } from "../ui/clay.js";
import { A, jalur, kepala, label, paragraf, rapikan, sumbu, titik } from "../ui/adegan.js";
import { pct, tiny, val } from "../core/fmt.js";
import { babNaive, babUjiMundur } from "./anim-uji-bt.js";
import { babGreedy, babProyeksi, babResidual } from "./anim-uji-tes.js";

export const KOTAK = { x: 86, y: 150, w: 560, h: 320 };
export const PANEL = 690;

const CARA = {
  naive: "Rumus paling sederhana: angka tahun depan sama dengan angka tahun ini. Rumus ini tidak membaca tren, jadi dipakai sebagai patokan pembanding.",
  drift: "Hitung kenaikan rata-rata per tahun dari tahun pertama sampai tahun terakhir. Forecast tahun depan = angka terakhir ditambah kenaikan rata-rata itu.",
  linear: "Tarik satu garis lurus yang paling dekat ke semua titik. Artinya jumlah orang dianggap bertambah sama banyak setiap tahun.",
  loglinear: "Pertumbuhan dianggap sama dalam persen setiap tahun, misalnya selalu naik 5%. Makin besar angkanya, makin besar pula tambahannya.",
  linear_covid: "Garis lurus seperti rumus linear, tetapi tahun pandemi 2020 dan 2021 diberi tanda khusus agar tidak membelokkan garis.",
  loglinear_covid: "Pertumbuhan persen yang sama setiap tahun, dengan tanda khusus untuk tahun pandemi 2020 dan 2021.",
  holt: "Posisi dan arah naik-turun diperbarui setiap tahun. Data terbaru diberi bobot lebih besar daripada data lama.",
  holt_damped: "Seperti Holt, tetapi kenaikan ke depan dibuat makin landai supaya forecast untuk tahun yang jauh tidak berlebihan.",
  arima110: "Perubahan tiap tahun = kenaikan rata-rata, ditambah sebagian dari perubahan tahun sebelumnya.",
  arima011: "Perubahan tiap tahun = kenaikan rata-rata, ditambah sebagian selisih forecast tahun lalu yang belum terjelaskan.",
  arimax_covid: "Pertumbuhan tiap tahun = pertumbuhan rata-rata, ditambah sebagian selisih forecast tahun lalu, dengan tanda khusus untuk tahun pandemi 2020 dan 2021.",
  theta: "Posisi terkini dihaluskan (tahun terbaru diberi bobot lebih), lalu diteruskan dengan separuh kemiringan tren jangka panjang.",
  kombinasi: "Tiga rumus (Holt melandai, ARIMA, Theta) masing-masing melakukan forecasting, lalu hasilnya dirata-rata.",
  kombinasi_bobot: "Tiga rumus yang sama masing-masing melakukan forecasting, lalu dirata-rata. Rumus yang paling tepat dalam tiga tahun terakhir mendapat bobot terbesar.",
  gompertz: "Kurva berbentuk huruf S: naik cepat, lalu melandai saat mendekati batas potensi peserta.",
  logistik: "Kurva berbentuk huruf S yang simetris: paling cepat naik saat mencapai separuh batas potensi, lalu melandai.",
};

export function adeganUji(l, d) {
  const s = d.satuan, pr = d.proyeksi, th = d.tahun, y = d.nilai;
  const band = Array.isArray(pr.bawah) && pr.bawah.every((v) => v != null);
  const semua = [...y, ...pr.nilai, ...d.bt.map((b) => b.prediksi), ...d.cocok.filter((v) => v != null),
    ...(band ? [...pr.bawah, ...pr.atas] : [])];
  const pad = (Math.max(...semua) - Math.min(...semua)) * 0.06;
  const r = rapikan(Math.min(...semua) - pad, Math.max(...semua) + pad);
  const ket = kepala(l, `Bagaimana rumus ${d.model} diuji`, `${d.nama} · ${d.deskripsi}`);
  const wadah = l.el("g");
  const { px, py, g } = sumbu(l, KOTAK, th[0], Math.max(th.at(-1), ...pr.tahun), r.lo, r.hi, r.step, (v) => (s === "rupiah" ? val(v, s) : tiny(v)));
  wadah.append(g);
  const c = { d, s, px, py, ket, wadah, band, y, th, tersembunyi: false };
  c.sembunyikan = () => {
    if (c.tersembunyi) return;
    l.bersama((x) => x.hilang(wadah, 400), ...(c.papan ? [(x) => x.hilang(c.papan, 400)] : []));
    c.tersembunyi = true;
  };
  c.tampilkan = () => {
    if (!c.tersembunyi) return;
    l.muncul(wadah, 600);
    c.tersembunyi = false;
  };
  babData(l, c, g);
  babCocok(l, c);
  babUjiMundur(l, c);
  babNaive(l, c);
  babResidual(l, c);
  babGreedy(l, c);
  babProyeksi(l, c);
}

function babData(l, c, sumbuG) {
  const { d, s, px, py, ket, th, y, wadah } = c;
  l.bab("Data", true);
  ket(`Bab 1 · Data: jumlah ${d.nama} setiap akhir Desember, ${th[0]} sampai ${th.at(-1)}.`);
  l.muncul(sumbuG, 500);
  const pts = th.map((t, k) => [px(t), py(y[k])]);
  const garis = l.el("g", {}, tube(jalur(pts), "pg", "ungu", { w: 4 }), wadah);
  const dots = pts.map(([x, yy]) => titik(l, x, yy, "ungu", 5.5, wadah));
  const t0 = l.t;
  const lama = l._d(1800);
  l.gambar(garis, 1800);
  dots.forEach((t, k) => { l.t = t0 + (lama * k) / dots.length; l.muncul(t, 250); });
  l.t = t0 + lama;
  const cagr = (y.at(-1) / y[0]) ** (1 / (y.length - 1)) - 1;
  const info = [
    label(l, PANEL, 170, [`${th[0]}`, val(y[0], s)], "ungu"),
    label(l, PANEL, 240, [`${th.at(-1)} (terakhir)`, val(y.at(-1), s)], "ungu"),
    label(l, PANEL, 310, ["Rata-rata tumbuh", `${pct(cagr, 1)} per tahun selama ${th.length - 1} tahun`], "violet"),
  ];
  info.forEach((e) => l.muncul(e, 450, 6).tunggu(900));
  l.tunggu(3000);
  c.realisasi = { garis, dots, pts };
  c.panel = info;
}

function babCocok(l, c) {
  const { d, px, py, ket, th, y, wadah } = c;
  l.bab("Cara rumus bekerja");
  ket(`Bab 2 · Cara kerja rumus ${d.model}, rumus yang dipakai untuk melakukan forecasting.`);
  l.bersama(...c.panel.map((e) => (x) => x.hilang(e, 300)));
  const p = paragraf(l, PANEL, 170, CARA[d.model] || d.deskripsi, 240, 13);
  l.muncul(p.g, 600, 6).tunggu(2600);
  const ok = th.map((t, k) => [t, d.cocok[k], y[k]]).filter(([, v]) => v != null && Number.isFinite(v));
  if (ok.length < 2) { l.hilang(p.g, 300); return; }
  ket("Garis hijau putus-putus: angka menurut rumus untuk tahun-tahun yang sudah lewat.");
  const cocok = l.el("g", {}, tube(jalur(ok.map(([t, v]) => [px(t), py(v)])), "pg", "hijau", { w: 3, dash: "6 5" }), wadah);
  l.muncul(cocok, 1200).tunggu(1500);
  ket("Garis merah muda: jarak antara angka nyata dan angka rumus tiap tahun. Jarak ini disebut residual.");
  const res = l.el("g", {}, "", wadah);
  ok.forEach(([t, v, a]) => l.el("path", { d: `M${px(t)} ${py(v)}V${py(a)}`, stroke: A.pink, "stroke-width": 3.5, "stroke-linecap": "round" }, "", res));
  l.gambar(res, 1200);
  const rata = ok.reduce((sum, [, v, a]) => sum + Math.abs(a - v), 0) / ok.length;
  const kartu = label(l, PANEL, 150 + p.tinggi + 60, ["Rata-rata jarak (residual)", `± ${val(rata, d.satuan)} per tahun`], "pink");
  l.muncul(kartu, 450, 6).tunggu(2200);
  ket("Cocok dengan data lama belum menjamin tepat melakukan forecasting tahun depan. Karena itu rumus diuji lagi dengan uji mundur.");
  l.tunggu(3000);
  l.bersama((x) => x.hilang(cocok, 300), (x) => x.hilang(res, 300), (x) => x.hilang(kartu, 300), (x) => x.hilang(p.g, 300));
}
