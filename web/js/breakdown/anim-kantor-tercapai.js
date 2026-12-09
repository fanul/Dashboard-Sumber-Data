// Bab 10 animasi kantor: garis target resmi ditarik di atas plot 20 titik, titik di kanannya dihitung, lalu layar
// penjelasan yang menghubungkan "target x% di atas P50" dengan "peluang y%" lewat lebar sebaran (P10 sampai P90).
import { A, dinamis, label, paragraf, titik } from "../ui/adegan.js";
import { full, nf, pct, val } from "../core/fmt.js";
import { AY, LB, X0, lonceng } from "./anim-kantor-peluang.js";

const Z80 = 1.2816;
/** Peluang ekor kanan normal baku, 1 − Φ(z) (Abramowitz-Stegun 7.1.26). */
export function ekor(z) {
  const t = 1 / (1 + 0.3275911 * Math.abs(z) / Math.SQRT2), e = Math.exp(-(z * z) / 2);
  const erf = 1 - t * (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429)))) * e;
  return z >= 0 ? (1 - erf) / 2 : (1 + erf) / 2;
}

export function babPeluangTercapai(l, c, a) {
  if (!a) return;
  const { r, s, ket } = c, { m, sk, dots, sisa, tanda } = a, x = sk.x(r.target), hijau = [];
  l.bab("Peluang tercapai");
  l.bersama(...tanda.map((e) => (q) => q.hilang(e, 300)));
  ket(`Bab 10 · Garis target resmi ${r.nama} dari bab 7 ditarik di atas 20 titik tadi.`);
  l.tunggu(1500);
  const gr = l.el("g"), kanan = x > X0 + LB / 2;
  l.el("path", { d: `M${x} 148V${AY + 6}`, stroke: A.hijau, "stroke-width": 3.5, "stroke-dasharray": "8 6" }, "", gr);
  l.teks(kanan ? x - 10 : x + 10, 144, `Target resmi ${full(r.target, s)}`, { uk: 13, tebal: true, warna: A.hijau, anchor: kanan ? "end" : "start" }, gr);
  l.bunyi("garis").gambar(gr, 1100).tunggu(1500);
  const capai = dots.filter((d) => d.cx >= x), gagal = dots.filter((d) => d.cx < x);
  ket("Titik di kanan garis adalah ulangan yang realisasinya sampai target hanya dengan mengikuti tren. Mari dihitung satu per satu.");
  const redup = l.el("g");
  gagal.forEach((d) => l.el("circle", { cx: d.cx, cy: d.cy, r: d.R, fill: "#ffffff", "fill-opacity": 0.7 }, "", redup));
  l.muncul(redup, 600).tunggu(800);
  capai.forEach((d, k) => {
    const g = l.el("g");
    titik(l, d.cx, d.cy, "hijau", d.R - 1, g);
    l.teks(d.cx, d.cy + 4, String(k + 1), { uk: 10, tebal: true, anchor: "middle" }, g);
    hijau.push(g);
    l.bunyi("pop", 3 + k).muncul(g, 250).tunggu(450 * dinamis(capai.length, 5));
  });
  ket(capai.length ? `${capai.length} dari 20 titik ada di kanan garis, kira-kira ${pct(capai.length / 20, 0)} ulangan.`
    : "Tidak ada satu titik pun di kanan garis: hampir tidak ada ulangan yang sampai ke target.", capai.length ? A.hijau : A.pink);
  l.tunggu(2500);
  const xm = sk.x(m.alami_p50), jarak = l.el("g"), sel = r.target - m.alami_p50, ya = 178;
  l.el("path", { d: `M${xm} ${ya}H${x}`, stroke: A.oranye, "stroke-width": 3, "stroke-linecap": "round" }, "", jarak);
  l.el("path", { d: `M${x + (x > xm ? -8 : 8)} ${ya - 6}L${x} ${ya}L${x + (x > xm ? -8 : 8)} ${ya + 6}`, stroke: A.oranye, "stroke-width": 3, fill: "none" }, "", jarak);
  l.el("path", { d: `M${xm} ${ya - 8}V${AY}`, stroke: A.violet, "stroke-width": 2, "stroke-dasharray": "4 4" }, "", jarak);
  const tx = Math.min(Math.max((xm + x) / 2, X0 + 140), X0 + LB - 140);
  l.teks(tx, ya - 12, `P50 ke target: ${sel >= 0 ? "+" : "−"}${pct(Math.abs(sel) / m.alami_p50, 0)}`, { uk: 12, tebal: true, warna: A.oranye, anchor: "middle" }, jarak);
  ket("Makin jauh target di kanan P50, makin sedikit titik yang sampai.");
  l.bunyi("garis").gambar(jarak, 800).tunggu(3500);
  l.bersama(...[...sisa, ...dots.map((d) => d.g), ...hijau, gr, jarak, redup].map((e) => (q) => q.hilang(e, 300)));
  hubung(l, c, m, sel);
}

/** Layar penghubung: target x% di atas P50, sebaran ±sd%, jadi target z langkah di kanan, jadi peluang y%. */
function hubung(l, c, m, sel) {
  const { r, s, ket, mc } = c, naik = sel / m.alami_p50, sd = (m.alami_p90 - m.alami_p10) / (2 * Z80) / m.alami_p50, z = naik / sd;
  ket("Dua angka tadi saling terkait: seberapa jauh target, dibanding seberapa lebar sebarannya.");
  const k1 = label(l, X0, 160, [`1. Target ${naik >= 0 ? "di atas" : "di bawah"} P50 sebesar ${pct(Math.abs(naik), 1)}`, `${val(r.target, s)} dibanding ${val(m.alami_p50, s)}`], "oranye", "start", 14);
  const k2 = label(l, X0, 225, [`2. Satu langkah sebaran ≈ ${pct(sd, 1)}`, `dari pita P10 sampai P90 (${val(m.alami_p10, s)} sampai ${val(m.alami_p90, s)}) dibagi 2 × 1,28`], "violet", "start", 14);
  const k3 = label(l, X0, 290, [`3. Jadi target ${nf(Math.abs(z), 2)} langkah ${z >= 0 ? "di kanan" : "di kiri"} tengah`, `${pct(Math.abs(naik), 1)} ÷ ${pct(sd, 1)} = ${nf(Math.abs(z), 2)}`], "biru", "start", 14);
  [k1, k2, k3].forEach((k, i) => l.bunyi("pop", i * 2).muncul(k, 450, 8).tunggu(3200));
  const bel = lonceng(l, 730, 330, 1, 1, "violet", 150, 110, false), cx = 730 + Math.max(Math.min(z, 3), -3) * 50, isi = l.el("g");
  const pts = [];
  for (let u = Math.max(Math.min(z, 3), -3); u <= 3; u += 0.05) pts.push(`${(730 + u * 50).toFixed(1)} ${(330 - 110 * Math.exp(-0.5 * u * u)).toFixed(1)}`);
  l.el("path", { d: `M${cx} 330L${pts.join("L")}L880 330Z`, fill: A.hijau, "fill-opacity": 0.75 }, "", isi);
  l.el("path", { d: `M${cx} 210V340`, stroke: A.hijau, "stroke-width": 3, "stroke-dasharray": "6 5" }, "", isi);
  l.teks(730, 356, "P50", { uk: 11, tebal: true, warna: A.violet, anchor: "middle" }, isi);
  l.teks(Math.min(cx, 860), 202, "target", { uk: 11, tebal: true, warna: A.hijau, anchor: "middle" }, isi);
  ket(`Di kurva lonceng, bagian yang lebih jauh dari ${nf(Math.abs(z), 2)} langkah ke kanan luasnya kira-kira ${pct(ekor(z), 0)}.`);
  l.bunyi("garis").gambar(bel, 700).muncul(isi, 500).tunggu(4000);
  const pair = m.peluang >= 0.5 ? "hijau" : m.peluang >= 0.25 ? "kuning" : "pink";
  const k4 = label(l, X0, 390, [`4. Peluang tercapai dengan tren saja: ${pct(m.peluang, 0)}`,
    `hitungan langsung: ${nf(Math.round(m.peluang * mc.putaran))} dari ${nf(mc.putaran)} ulangan realisasinya ≥ ${val(r.target, s)}`,
    `perkiraan lonceng ${pct(ekor(z), 0)} hampir sama; beda kecil karena sebaran tidak persis simetris`], pair, "start", 15);
  l.bunyi(m.peluang >= 0.25 ? "lulus" : "gagal").muncul(k4, 500, 6).tunggu(2000);
  ket(m.peluang >= 0.5 ? "Lebih dari separuh kemungkinan tercapai: target ini realistis dengan tren yang ada."
    : m.peluang >= 0.25 ? "Target ini menantang: kantor perlu dorongan di atas trennya." : "Target ini jauh di atas tren: tanpa usaha tambahan, jarang tercapai.", A[pair]);
  l.tunggu(4000);
  const p = paragraf(l, X0 + 2, 488, `Target kantor sendiri ikut bergeser bila proyeksi nasional meleset: P10 ${val(m.target_p10, s)} sampai P90 ${val(m.target_p90, s)}. Peluang nasional ${pct(mc.nasional.peluang, 1)}.`, LB, 11, { kelas: "mut" });
  l.muncul(p.g, 500).tunggu(5000);
  l.bersama(...[k1, k2, k3, bel, isi, k4, p.g].map((e) => (q) => q.hilang(e, 300)));
}
