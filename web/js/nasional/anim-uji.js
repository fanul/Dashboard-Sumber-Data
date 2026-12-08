// Animasi naskah nasional, dibagi per bab: data, cara rumus bekerja, uji mundur, banding tebakan malas, pemeriksaan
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
  naive: "Rumus paling sederhana: angka tahun depan dianggap sama dengan angka tahun ini. Tidak membaca tren sama sekali, jadi dipakai sebagai patokan pembanding.",
  drift: "Ambil kenaikan dari tahun pertama sampai tahun terakhir, bagi dengan jumlah tahun. Ramalan = angka terakhir ditambah rata-rata kenaikan itu.",
  linear: "Tarik satu garis lurus yang paling dekat ke semua titik (kuadrat terkecil). Kenaikan per tahun dianggap tetap dalam jumlah orang.",
  loglinear: "Garis lurus pada logaritma angka, artinya pertumbuhan dianggap tetap dalam persen per tahun, bukan dalam jumlah orang.",
  linear_covid: "Garis lurus seperti rumus linear, tetapi 2020 dan 2021 diberi penanda pandemi agar dua tahun itu tidak membengkokkan garis.",
  loglinear_covid: "Pertumbuhan persen tetap seperti log-linear, dengan penanda khusus untuk 2020 dan 2021 (pandemi).",
  holt: "Level dan arah tren diperbarui setiap tahun; data terbaru diberi bobot lebih besar daripada data lama.",
  holt_damped: "Seperti Holt, tetapi tren ke depan dibuat melandai pelan-pelan supaya ramalan jauh tidak terlalu tinggi.",
  arima110: "Perubahan tahunan = rata-rata kenaikan, ditambah sebagian dari perubahan tahun lalu (komponen AR).",
  arima011: "Perubahan tahunan = rata-rata kenaikan, ditambah sebagian kejutan tahun lalu yang belum terjelaskan (komponen MA).",
  arimax_covid: "Perubahan tahunan pada log = rata-rata pertumbuhan plus sebagian kejutan tahun lalu, dengan penanda pandemi 2020 dan 2021.",
  theta: "Posisi terkini dihaluskan (tahun terbaru diberi bobot lebih), lalu diteruskan dengan separuh kemiringan tren jangka panjang.",
  kombinasi: "Tiga model (Holt teredam, ARIMA(0,1,1), Theta) diramal terpisah, lalu hasilnya dirata-rata.",
  kombinasi_bobot: "Tiga model yang sama diramal terpisah, lalu dirata-rata dengan bobot: model yang paling jitu di tiga tahun terakhir mendapat suara terbesar.",
  gompertz: "Kurva S yang naik cepat lalu melandai mendekati plafon kolam potensi; titik beloknya lebih awal dari tengah.",
  logistik: "Kurva S simetris: pertumbuhan paling cepat tepat di separuh plafon kolam potensi, lalu melandai.",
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
  l.bab("Data");
  ket(`Bab 1 · Data: realisasi ${d.nama} posisi Desember ${th[0]} sampai ${th.at(-1)}.`);
  l.muncul(sumbuG, 500);
  const pts = th.map((t, k) => [px(t), py(y[k])]);
  const garis = l.el("g", {}, tube(jalur(pts), "pg", "ungu", { w: 4 }), wadah);
  const dots = pts.map(([x, yy]) => titik(l, x, yy, "ungu", 5.5, wadah));
  const t0 = l.t;
  l.gambar(garis, 1800);
  dots.forEach((t, k) => { l.t = t0 + (1800 * k) / dots.length; l.muncul(t, 250); });
  l.t = t0 + 1800;
  const cagr = (y.at(-1) / y[0]) ** (1 / (y.length - 1)) - 1;
  const info = [
    label(l, PANEL, 170, [`${th[0]}`, val(y[0], s)], "ungu"),
    label(l, PANEL, 240, [`${th.at(-1)} (terakhir)`, val(y.at(-1), s)], "ungu"),
    label(l, PANEL, 310, ["Rata-rata tumbuh", `${pct(cagr, 2)} per tahun (${th.length - 1} tahun)`], "violet"),
  ];
  info.forEach((e) => l.muncul(e, 450, 6).tunggu(900));
  l.tunggu(3000);
  c.realisasi = { garis, dots, pts };
  c.panel = info;
}

function babCocok(l, c) {
  const { d, px, py, ket, th, y, wadah } = c;
  l.bab("Cara rumus bekerja");
  ket(`Bab 2 · Cara kerja rumus ${d.model}.`);
  l.bersama(...c.panel.map((e) => (x) => x.hilang(e, 300)));
  const p = paragraf(l, PANEL, 170, CARA[d.model] || d.deskripsi, 240, 13);
  l.muncul(p.g, 600, 6).tunggu(2600);
  const ok = th.map((t, k) => [t, d.cocok[k], y[k]]).filter(([, v]) => v != null && Number.isFinite(v));
  if (ok.length < 2) { l.hilang(p.g, 300); return; }
  ket("Garis hijau: angka yang dihasilkan rumus untuk tahun-tahun yang sudah lewat (cocokan).");
  const cocok = l.el("g", {}, tube(jalur(ok.map(([t, v]) => [px(t), py(v)])), "pg", "hijau", { w: 3, dash: "6 5" }), wadah);
  l.muncul(cocok, 1200).tunggu(1500);
  ket("Garis pink: selisih realisasi dengan cocokan tiap tahun. Selisih ini disebut residual.");
  const res = l.el("g", {}, "", wadah);
  ok.forEach(([t, v, a]) => l.el("path", { d: `M${px(t)} ${py(v)}V${py(a)}`, stroke: A.pink, "stroke-width": 3.5, "stroke-linecap": "round" }, "", res));
  l.gambar(res, 1200);
  const rata = ok.reduce((sum, [, v, a]) => sum + Math.abs(a - v), 0) / ok.length;
  const kartu = label(l, PANEL, 150 + p.tinggi + 60, ["Residual rata-rata", `± ${val(rata, d.satuan)} per tahun`], "pink");
  l.muncul(kartu, 450, 6).tunggu(2200);
  ket("Residual kecil belum tentu bagus: rumus bisa hafal masa lalu tapi gagal meramal. Karena itu ada uji mundur.");
  l.tunggu(3000);
  l.bersama((x) => x.hilang(cocok, 300), (x) => x.hilang(res, 300), (x) => x.hilang(kartu, 300), (x) => x.hilang(p.g, 300));
}
