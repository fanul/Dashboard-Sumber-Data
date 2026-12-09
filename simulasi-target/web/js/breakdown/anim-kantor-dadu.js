// Bab 9 bagian dadu: cara kerja Monte Carlo diperagakan dengan dua dadu sungguhan. Dadu dilempar dan jumlahnya
// dicatat di grafik batang, lalu diulang 2.000 kali (lemparan dihitung di sini dengan angka acak berbenih yang sama
// dengan simulasi, jadi bukan karangan). Jumlah yang paling sering keluar menjadi nilai tengah realisasi kantor,
// jumlah paling kecil dan paling besar menjadi tahun buruk dan tahun bagus, dengan lebar rentang dari uji mundur.
// Terakhir kurva lonceng ditarik di atas batang: komputer memakai versi halus dari dadu ini.
import { A, kartu } from "../ui/adegan.js";
import { nf, pct, val } from "../core/fmt.js";

const MUKA = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]],
  5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
const DX = 215, DY = 250, HX = 420, HW = 470, HY = 392, HT = 200, SD2 = Math.sqrt(35 / 6);
const kx = (jml) => HX + ((jml - 1.5) / 11) * HW;

/** Angka acak berbenih (mulberry32): urutannya selalu sama untuk benih yang sama. */
function acak(benih) {
  let a = benih >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function dadu(l, x, y, n, pair, s = 74) {
  const g = l.el("g");
  kartu(l, pair, g, 13).ukur(x - s / 2, y - s / 2, s, s);
  for (const [i, j] of MUKA[n]) {
    const c = l.el("circle", { cx: x + i * s * 0.25, cy: y + j * s * 0.25, r: s * 0.085 }, "", g);
    c.style.fill = `color-mix(in srgb, ${A[pair]} 70%, var(--ink))`;
  }
  return g;
}

/** Peragaan dadu; mengembalikan elemen yang masih tampil agar bisa disembunyikan pemanggil. */
export function peragaanDadu(l, c, m) {
  const { r, ket, mc, s } = c, rnd = acak(mc.seed ?? 2027), put = mc.putaran ?? 2000;
  const lempar = () => [1 + Math.floor(rnd() * 6), 1 + Math.floor(rnd() * 6)];
  const hasil = Array.from({ length: put }, lempar), hitung = (n) => {
    const h = Array(13).fill(0);
    hasil.slice(0, n).forEach(([a, b]) => h[a + b]++);
    return h;
  };
  const sumbu = l.el("g");
  l.el("path", { d: `M${HX} ${HY}H${HX + HW}`, class: "pg-ax" }, "", sumbu);
  for (let j = 2; j <= 12; j++) l.teks(kx(j), HY + 20, String(j), { uk: 12, tebal: true, anchor: "middle" }, sumbu);
  l.teks(HX - 14, HY + 20, "jumlah dadu:", { uk: 11, kelas: "mut", anchor: "end" }, sumbu);
  ket("Bayangkan melempar dua dadu. Setiap lemparan, jumlahnya kita catat di grafik.");
  l.muncul(sumbu, 400).tunggu(600);
  const tumpuk = Array(13).fill(0), token = [];
  let lama = [];
  hasil.slice(0, 8).forEach(([a, b], k) => {
    const f = k < 3 ? 1 : 0.5, d1 = dadu(l, DX - 46, DY, a, "biru"), d2 = dadu(l, DX + 46, DY, b, "pink");
    const jml = l.teks(DX, DY + 72, `${a} + ${b} = ${a + b}`, { uk: 17, tebal: true, anchor: "middle" });
    const ty = HY - 12 - tumpuk[a + b]++ * 22, tk = l.el("rect", { x: kx(a + b) - 9, y: ty - 9, width: 18, height: 18, rx: 5, fill: `url(#pgV-ungu)` });
    token.push(tk);
    const tua = lama;
    l.bersama(...tua.map((e) => (q) => q.hilang(e, 150)));
    l.bunyi("kocok").bersama(
      (q) => q.muncul(d1, 120), (q) => q.muncul(d2, 120),
      (q) => q.gerak(d1, 700 * f, "translate(-120px, -90px) rotate(-300deg)"),
      (q) => q.gerak(d2, 700 * f, "translate(-60px, -130px) rotate(240deg)"),
      (q) => q.tunggu(430 * f).bunyi("ketuk"));
    l.muncul(jml, 200 * f, 6).tunggu(k < 3 ? 500 : 120);
    l.bunyi("pop", a + b - 2).bersama((q) => q.muncul(tk, 100), (q) => q.gerak(tk, 550 * f, `translate(${DX - kx(a + b)}px, ${DY + 72 - ty}px)`, undefined, "cubic-bezier(.3,0,.3,1)"));
    if (k === 2) { ket("Ada jumlah yang sering muncul, ada yang jarang. Delapan lemparan belum cukup untuk tahu polanya."); l.tunggu(1800); }
    lama = [d1, d2, jml];
  });
  l.bersama(...lama.map((e) => (q) => q.hilang(e, 200)));
  // Diulang sampai 2.000 lemparan: batang tumbuh dari 100 lemparan lalu berubah bentuk menjadi hasil 2.000 lemparan.
  const h1 = hitung(100), h2 = hitung(put), m1 = Math.max(...h1), m2 = Math.max(...h2), batang = [], angka = l.el("g");
  for (let j = 2; j <= 12; j++) {
    const tinggi = Math.max(2, (h2[j] / m2) * HT), b = l.el("rect", { x: kx(j) - 16, y: HY - tinggi, width: 32, height: tinggi, rx: 6, fill: "url(#pgV-ungu)" });
    batang.push([b, (h1[j] / m1) * HT / tinggi]);
    l.teks(kx(j), HY - tinggi - 7, nf(h2[j]), { uk: 10, tebal: true, anchor: "middle" }, angka);
  }
  const label = (n) => l.teks(DX, DY, `${nf(n)}×`, { uk: 30, tebal: true, anchor: "middle", warna: A.ungu });
  const n1 = label(100), n2 = label(put), n2b = l.teks(DX, DY + 26, "lemparan", { uk: 13, kelas: "mut", anchor: "middle" });
  ket(`Komputer bisa melempar jauh lebih banyak: ${nf(put)} kali. Angka acaknya dimulai dari benih ${mc.seed ?? 2027}, jadi bila diulang hasilnya sama persis.`);
  l.bunyi("garis").bersama(...token.map((e) => (q) => q.hilang(e, 250)), (q) => q.muncul(n1, 250, 6), (q) => q.muncul(n2b, 250),
    ...batang.map(([b, r1]) => (q) => q.muncul(b, 150).gerak(b, 800, "scaleY(0)", `scaleY(${r1})`, "cubic-bezier(.45,0,.2,1)")));
  batang.forEach(([b]) => { b.style.transformOrigin = "center bottom"; });
  l.tunggu(900).bunyi("garis").bersama((q) => q.hilang(n1, 200), (q) => q.tunggu(150).muncul(n2, 300, 6),
    ...batang.map(([b, r1]) => (q) => q.gerak(b, 1000, `scaleY(${r1})`, "scaleY(1)")));
  l.muncul(angka, 400).tunggu(1500);
  // Jumlah yang paling sering keluar.
  const x = h2.indexOf(m2), sorot = l.el("rect", { x: kx(x) - 22, y: HY - HT - 26, width: 44, height: HT + 54, rx: 12, fill: "none", stroke: A.hijau, "stroke-width": 3 });
  ket(`Paling sering keluar: jumlah ${x}, sebanyak ${nf(m2)} kali. Jumlah 2 dan 12 paling jarang.`, A.hijau);
  l.bunyi("lulus").muncul(sorot, 400).tunggu(3500);
  // Diterjemahkan ke realisasi kantor: rentang meleset dari uji mundur.
  const sdg = Math.sqrt(mc.sd_nasional ** 2 + m.sd ** 2), y = (j) => m.alami_p50 * (1 + ((j - 7) / 5) * 2 * sdg);
  const terj = l.el("g");
  [[2, "pink", "tahun buruk"], [x, "hijau", "paling mungkin"], [12, "biru", "tahun bagus"]].forEach(([j, p, kata]) => {
    l.el("path", { d: `M${kx(j)} ${HY + 48}V${HY + 62}`, stroke: A[p], "stroke-width": 2.5, "stroke-linecap": "round" }, "", terj);
    l.teks(kx(j), HY + 82, val(y(j), s), { uk: 13, tebal: true, anchor: "middle", warna: A[p] }, terj);
    l.teks(kx(j), HY + 100, kata, { uk: 11, kelas: "mut", anchor: "middle" }, terj);
  });
  l.teks(HX - 14, HY + 82, `realisasi ${r.nama}:`, { uk: 11, kelas: "mut", anchor: "end" }, terj);
  ket(`Sekarang dadu diterjemahkan ke ${r.nama}: jumlah ${x} = nilai tengah, 2 dan 12 = meleset sekitar ±${pct(2 * sdg, 0)}, lebar yang diambil dari uji mundur.`);
  l.bunyi("pop", 4).muncul(terj, 500, 8).tunggu(5200);
  // Kurva lonceng: versi halus dari dadu.
  const pts = [];
  for (let k = 0; k <= 60; k++) { const j = 1.6 + (k / 60) * 10.8; pts.push(`${k ? "L" : "M"}${kx(j).toFixed(1)} ${(HY - HT * 1.02 * Math.exp(-0.5 * ((j - 7) / SD2) ** 2)).toFixed(1)}`); }
  const kurva = l.el("path", { d: pts.join(""), fill: "none", stroke: A.violet, "stroke-width": 4, "stroke-linecap": "round" });
  ket("Komputer memakai dadu versi halus: kurva lonceng. Hasil di tengah paling sering, hasil di ujung jarang.");
  l.bunyi("garis").bersama((q) => q.hilang(angka, 300), (q) => q.gambar(kurva, 1200)).tunggu(3600);
  return [sumbu, ...batang.map(([b]) => b), angka, n2, n2b, sorot, terj, kurva];
}
