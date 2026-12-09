// Bab 9 animasi kantor: simulasi Monte Carlo dijelaskan dengan bahasa sederhana (angka acak seperti dadu, tapi
// mengikuti kurva lonceng), lalu 2.000 hasil diringkas jadi plot 20 titik kuantil (Kay dkk. 2016) dan P10/P50/P90.
// Angka dari /api/monte-carlo: putaran, seed, sd_nasional, kantor[].sd, alami_titik, alami_p10/p50/p90.
import { A, T, label, rapikan, titik } from "../ui/adegan.js";
import { nf, pct, val } from "../core/fmt.js";

export const X0 = 110, LB = 740, AY = 392;
const KOLOM = 9;

export function skala(m, r) {
  const v = [...m.alami_titik, r.target, m.target_p10, m.target_p90];
  const rr = rapikan(Math.min(...v) * 0.95, Math.max(...v) * 1.05, 5);
  return { ...rr, x: (q) => X0 + (LB * (q - rr.lo)) / (rr.hi - rr.lo) };
}

/** Kurva lonceng: lebar sebanding simpangan sd (skala sama untuk semua lonceng: maks = sd terbesar). */
export function lonceng(l, cx, cy, sd, maks, pair, lebar = 90, tinggi = 46, tulis = true) {
  const g = l.el("g"), pts = [];
  for (let k = -40; k <= 40; k++) {
    const u = (k / 40) * 3 * maks, h = Math.exp(-0.5 * (u / sd) ** 2);
    pts.push(`${(cx + (k / 40) * lebar).toFixed(1)} ${(cy - tinggi * h).toFixed(1)}`);
  }
  l.el("path", { d: `M${pts.join("L")}Z`, fill: T[pair], stroke: A[pair], "stroke-width": 2.5 }, "", g);
  l.el("path", { d: `M${cx - lebar - 2} ${cy}H${cx + lebar + 2}`, stroke: A[pair], "stroke-width": 1.2, "stroke-opacity": 0.6 }, "", g);
  if (tulis) l.teks(cx, cy + 16, `±${pct(sd, 1)}`, { uk: 11, tebal: true, warna: A[pair], anchor: "middle" }, g);
  return g;
}

/** Layar penjelasan: apa itu Monte Carlo, angka acak, dan dua sumber ketidakpastian. */
function caraKerja(l, c, m) {
  const { r, ket, mc } = c, put = nf(mc.putaran), th = c.d.tahun;
  l.bab("Simulasi Monte Carlo");
  ket(`Bab 9 · Komputer mengulang tahun ${th} sebanyak ${put} kali, setiap kali dengan angka acak, lalu mencatat hasil ${r.nama}.`);
  l.tunggu(1800);
  const k0 = label(l, X0, 165, ["Angka acak, seperti melempar dadu", `Deret angka acaknya dimulai dari kode awal (benih) ${mc.seed ?? 2027}.`,
    "Deretnya tampak acak, tetapi bila diulang hasilnya sama persis, jadi angka di halaman tidak berubah-ubah."], "biru", "start", 14);
  l.bunyi("pop", 0).muncul(k0, 450, 8).tunggu(4500);
  ket("Bedanya dengan dadu: angka acaknya mengikuti kurva lonceng (distribusi normal).");
  const big = lonceng(l, 480, 420, 1, 1, "violet", 300, 130, false), tulis = l.el("g");
  [[-2, "jarang"], [-1, ""], [0, "sering"], [1, ""], [2, "jarang"]].forEach(([z, t]) => {
    l.teks(480 + z * 100, 440, z > 0 ? `+${z}` : String(z), { uk: 12, tebal: true, anchor: "middle" }, tulis);
    if (t) l.teks(480 + z * 100, z ? 400 : 275, `keluar ${t}`, { uk: 12, tebal: true, warna: z ? A.pink : A.hijau, anchor: "middle" }, tulis);
  });
  l.bunyi("garis").gambar(big, 900).muncul(tulis, 400);
  const kocok = l.el("g");
  [0.1, -0.6, 0.4, 1.3, -0.2, -1.1, 0.7, 0, -1.8, 0.3, 2.1, -0.4].forEach((z, i) => titik(l, 480 + z * 100, 468 + (i % 2) * 14, "ungu", 6, kocok));
  l.teks(160, 472, "12 angka acak:", { uk: 11, kelas: "mut", anchor: "end" }, kocok);
  l.muncul(kocok, 600, -40).tunggu(1200);
  ket("Angka dekat 0 paling sering keluar; angka jauh seperti +2 atau −2 jarang. Begitu juga kenyataannya: ramalan yang meleset jauh itu jarang.");
  l.tunggu(4500);
  l.bersama(...[k0, big, tulis, kocok].map((e) => (q) => q.hilang(e, 300)));
  const batas = r.mape != null && Math.abs(m.sd - r.mape * Math.sqrt(Math.PI / 2)) > 0.001 ? ", dibatasi 2% sampai 60%" : "";
  ket("Setiap ulangan mengambil dua angka acak, satu untuk nasional dan satu untuk kantor ini.");
  const k1 = label(l, X0, 165, ["Angka acak 1: proyeksi nasional", `boleh meleset sekitar ±${pct(mc.sd_nasional, 1)}, dari rentang 80% model nasional`], "ungu");
  const k2 = label(l, X0, 235, [`Angka acak 2: ramalan ${r.nama}`, `boleh meleset sekitar ±${pct(m.sd, 1)}, dari rata-rata meleset kantor saat uji mundur (MAPE ${pct(r.mape, 1)} × 1,25${batas})`], "pink");
  const mx = Math.max(mc.sd_nasional, m.sd), c1 = lonceng(l, 800, 188, mc.sd_nasional, mx, "ungu"), c2 = lonceng(l, 800, 266, m.sd, mx, "pink");
  l.bunyi("pop", 0).muncul(k1, 450, 8).gambar(c1, 700).tunggu(2800).bunyi("pop", 2).muncul(k2, 450, 8).gambar(c2, 700).tunggu(3200);
  const z1 = 0.5, z2 = -1, contoh = m.alami_p50 * (1 + z1 * mc.sd_nasional) * (1 + z2 * m.sd);
  const k3 = label(l, X0, 310, ["Contoh satu ulangan", `angka acak +0,5 dan −1,0: nasional naik ${pct(z1 * mc.sd_nasional, 1)}, ramalan kantor turun ${pct(-z2 * m.sd, 1)}`,
    `realisasi ${r.nama} ≈ nilai tengah ${val(m.alami_p50, c.s)} × ${nf(1 + z1 * mc.sd_nasional, 3)} × ${nf(1 + z2 * m.sd, 3)} ≈ ${val(contoh, c.s)}`], "biru");
  ket("Hasil satu ulangan = satu kemungkinan realisasi kantor di akhir tahun. Lalu diulang lagi dengan angka acak baru.");
  l.bunyi("pop", 4).muncul(k3, 450, 8).tunggu(5500);
  l.bersama(...[k1, k2, k3, c1, c2].map((e) => (q) => q.hilang(e, 300)));
}

/** Bab 9: cara kerja, lalu 2.000 hasil diringkas jadi 20 titik, lalu arti P10, P50, P90. */
export function babAsalPeluang(l, c) {
  const { r, s, ket, mc } = c, m = mc?.kantor?.find((x) => x.kode === r.kode);
  if (!m?.alami_titik) return null;
  const sk = skala(m, r), x = sk.x, put = nf(mc.putaran), per = nf(mc.putaran / 20);
  caraKerja(l, c, m);
  const ax = l.el("g");
  l.el("path", { d: `M${X0} ${AY}H${X0 + LB}`, class: "pg-ax" }, "", ax);
  for (let v = sk.lo; v <= sk.hi + sk.step / 2; v += sk.step) {
    l.el("path", { d: `M${x(v)} ${AY}v6`, class: "pg-ax" }, "", ax);
    l.teks(x(v), AY + 22, val(v, s), { uk: 11, kelas: "mut", anchor: "middle" }, ax);
  }
  l.muncul(ax, 400);
  ket(`${put} kemungkinan realisasi diurutkan lalu dibagi 20 kelompok. Setiap titik = ${per} hasil simulasi Monte Carlo.`);
  l.tunggu(2000);
  const v0 = m.alami_titik[0], lebar = (m.alami_titik.at(-1) - v0) / KOLOM || 1;
  const D = Math.min(30, (x(v0 + lebar) - x(v0)) * 0.92), R = D / 2, tumpuk = {};
  const dots = m.alami_titik.map((v, i) => {
    const kol = Math.min(KOLOM - 1, Math.floor((v - v0) / lebar)), n = (tumpuk[kol] = (tumpuk[kol] ?? -1) + 1);
    const cx = x(v0 + (kol + 0.5) * lebar), cy = AY - R - 3 - n * D, g = l.el("g");
    titik(l, cx, cy, "ungu", R - 1, g);
    return { g, v, i, cx, cy, R };
  });
  const acak = dots.map((d, i) => [((i * 7) % 20) + i / 100, d]).sort((a, b) => a[0] - b[0]).map(([, d]) => d);
  acak.forEach((d, k) => l.bunyi("pop", d.i % 8).muncul(d.g, 260, -60).tunggu(k < 4 ? 420 : 140));
  ket(`Titik di kiri: ulangan yang angka acaknya buruk, realisasi kecil. Di kanan: angka acaknya baik. Paling banyak menumpuk di tengah.`);
  l.tunggu(4000);
  const pita = l.el("rect", { x: x(m.alami_p10), y: 150, width: x(m.alami_p90) - x(m.alami_p10), height: AY - 150, rx: 10, fill: T.violet, "fill-opacity": 0.95 });
  l.svg.insertBefore(pita, ax);
  const tanda = (v, nama, baris, pair) => {
    const g = l.el("g");
    l.el("path", { d: `M${x(v)} ${AY - 4}V${AY + 30 + baris * 22}`, stroke: A[pair], "stroke-width": 2.5, "stroke-dasharray": "4 4" }, "", g);
    l.teks(x(v), AY + 44 + baris * 22, `${nama} ${val(v, s)}`, { uk: 12, tebal: true, warna: A[pair], anchor: "middle" }, g);
    return g;
  };
  const jauh = x(m.alami_p90) - x(m.alami_p10) > 170;
  const cincin = (ds) => { const g = l.el("g"); ds.forEach((d) => l.el("circle", { cx: d.cx, cy: d.cy, r: d.R + 2, fill: "none", stroke: A.violet, "stroke-width": 2.5 }, "", g)); return g; };
  const kiri = cincin(dots.slice(0, 2)), kanan = cincin(dots.slice(-2)), t10 = tanda(m.alami_p10, "P10", 0, "pink"),
    t50 = tanda(m.alami_p50, "P50", 1, "violet"), t90 = tanda(m.alami_p90, "P90", jauh ? 0 : 2, "hijau");
  ket("P10: 10% ulangan (2 titik paling kiri) hasilnya di bawah angka ini. Gambaran tahun yang sedang buruk.", A.pink);
  l.bunyi("tik").muncul(kiri, 400).muncul(t10, 500).tunggu(4200);
  ket("P50: nilai tengah. Separuh ulangan di bawahnya, separuh di atasnya. Perkiraan yang paling mungkin.", A.violet);
  l.bunyi("tik").hilang(kiri, 300).muncul(t50, 500).tunggu(4200);
  ket("P90: hanya 10% ulangan (2 titik paling kanan) yang lebih tinggi. Gambaran tahun yang sedang bagus.", A.hijau);
  l.bunyi("tik").muncul(kanan, 400).muncul(t90, 500).tunggu(4200);
  ket(`Pita ungu dari P10 sampai P90 memuat 80% ulangan: rentang wajar realisasi ${r.nama} kalau hanya mengikuti tren.`);
  l.bunyi("garis").hilang(kanan, 300).tumbuh(pita, 900).tunggu(4500);
  return { m, sk, dots, sisa: [ax, pita], tanda: [t10, t50, t90] };
}
