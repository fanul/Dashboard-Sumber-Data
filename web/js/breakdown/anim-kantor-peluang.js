// Dua bab terakhir animasi kantor: dari mana angka peluang (Monte Carlo diringkas jadi plot 20 titik kuantil,
// Kay dkk. 2016) dan peluang tercapai (garis target resmi dibandingkan dengan titik-titik itu). Angka dari
// /api/monte-carlo: alami_titik, alami_p10/p50/p90, target_p10/p90, sd, peluang.
import { A, T, label, paragraf, rapikan, titik } from "../ui/adegan.js";
import { full, nf, pct, val } from "../core/fmt.js";

const X0 = 110, LB = 740, AY = 392, KOLOM = 9;

function skala(m, r) {
  const v = [...m.alami_titik, r.target, m.target_p10, m.target_p90];
  const rr = rapikan(Math.min(...v) * 0.95, Math.max(...v) * 1.05, 5);
  return { ...rr, x: (q) => X0 + (LB * (q - rr.lo)) / (rr.hi - rr.lo) };
}

/** Kurva lonceng kecil: lebar sebanding simpangan sd, skala sama untuk kedua kocokan (maks = sd terbesar). */
function lonceng(l, cx, cy, sd, maks, pair) {
  const g = l.el("g"), pts = [];
  for (let k = -40; k <= 40; k++) {
    const u = (k / 40) * 3 * maks, h = Math.exp(-0.5 * (u / sd) ** 2);
    pts.push(`${(cx + (k / 40) * 90).toFixed(1)} ${(cy - 46 * h).toFixed(1)}`);
  }
  l.el("path", { d: `M${pts.join("L")}Z`, fill: T[pair], stroke: A[pair], "stroke-width": 2.5 }, "", g);
  l.el("path", { d: `M${cx - 92} ${cy}H${cx + 92}M${cx} ${cy - 50}V${cy + 4}`, stroke: A[pair], "stroke-width": 1.2, "stroke-opacity": 0.6 }, "", g);
  l.teks(cx, cy + 16, `±${pct(sd, 1)}`, { uk: 11, tebal: true, warna: A[pair], anchor: "middle" }, g);
  return g;
}

/** Bab 9: dua sumber acak, 2.000 putaran, diringkas jadi 20 titik, lalu arti P10, P50, P90. */
export function babAsalPeluang(l, c) {
  const { r, s, ket, mc } = c, m = mc?.kantor?.find((x) => x.kode === r.kode);
  if (!m?.alami_titik) return null;
  const sk = skala(m, r), x = sk.x, put = nf(mc.putaran);
  l.bab("Dari mana angka peluang");
  ket(`Bab 9 · Masa depan tidak pasti. Jadi kita bermain "bagaimana kalau" sebanyak ${put} kali.`);
  l.tunggu(1800);
  const batas = r.mape != null && Math.abs(m.sd - r.mape * Math.sqrt(Math.PI / 2)) > 0.001 ? ", dibatasi 2% sampai 60%" : "";
  const k1 = label(l, X0, 165, ["Kocokan 1: proyeksi nasional", `bisa meleset sekitar ±${pct(mc.sd_nasional, 1)}, dari rentang 80% model nasional`], "ungu");
  const k2 = label(l, X0, 235, [`Kocokan 2: ramalan ${r.nama}`, `bisa meleset sekitar ±${pct(m.sd, 1)}, dari deviasi-error uji mundur kantor (MAPE ${pct(r.mape, 1)} × 1,25${batas})`], "pink");
  const k3 = label(l, X0, 305, ["Satu putaran", "hasil kantor = proyeksi nasional hasil kocokan × porsi ramalan kantor hasil kocokan"], "biru");
  const mx = Math.max(mc.sd_nasional, m.sd), c1 = lonceng(l, 800, 188, mc.sd_nasional, mx, "ungu"), c2 = lonceng(l, 800, 266, m.sd, mx, "pink");
  l.bunyi("pop", 0).muncul(k1, 450, 8).gambar(c1, 700).tunggu(2400).bunyi("pop", 2).muncul(k2, 450, 8).gambar(c2, 700).tunggu(3000);
  ket("Setiap putaran mengocok dua angka itu, lalu mencatat hasil kantor di akhir tahun.");
  l.bunyi("pop", 4).muncul(k3, 450, 8).tunggu(3500);
  l.bersama(...[k1, k2, k3, c1, c2].map((e) => (q) => q.hilang(e, 300)));
  const ax = l.el("g");
  l.el("path", { d: `M${X0} ${AY}H${X0 + LB}`, class: "pg-ax" }, "", ax);
  for (let v = sk.lo; v <= sk.hi + sk.step / 2; v += sk.step) {
    l.el("path", { d: `M${x(v)} ${AY}v6`, class: "pg-ax" }, "", ax);
    l.teks(x(v), AY + 22, val(v, s), { uk: 11, kelas: "mut", anchor: "middle" }, ax);
  }
  l.muncul(ax, 400);
  ket(`Hasil ${put} putaran kita ringkas jadi 20 titik. Satu titik mewakili ${nf(mc.putaran / 20)} putaran (5%).`);
  l.tunggu(1500);
  // Plot titik kuantil: 20 titik dikelompokkan ke 9 kolom sepanjang rentangnya supaya bentuk sebarannya terlihat.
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
  ket("Titik di kiri adalah putaran yang hasilnya kecil, di kanan yang besar. Paling banyak menumpuk di tengah.");
  l.tunggu(3500);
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
  ket("P10: 10% putaran (2 titik paling kiri) hasilnya di bawah angka ini. Ini gambaran kalau tahunnya sedang buruk.", A.pink);
  l.bunyi("tik").muncul(kiri, 400).muncul(t10, 500).tunggu(4200);
  ket("P50: nilai tengah. Separuh putaran di bawahnya, separuh di atasnya. Inilah perkiraan yang paling mungkin.", A.violet);
  l.bunyi("tik").hilang(kiri, 300).muncul(t50, 500).tunggu(4200);
  ket("P90: hanya 10% putaran (2 titik paling kanan) yang lebih tinggi. Ini gambaran kalau tahunnya sedang bagus.", A.hijau);
  l.bunyi("tik").muncul(kanan, 400).muncul(t90, 500).tunggu(4200);
  ket(`Pita ungu dari P10 sampai P90 memuat 80% putaran: rentang wajar hasil ${r.nama} kalau hanya mengikuti tren.`);
  l.bunyi("garis").hilang(kanan, 300).tumbuh(pita, 900).tunggu(4500);
  return { m, sk, dots, sisa: [ax, pita], tanda: [t10, t50, t90] };
}

/** Bab 10: garis target resmi ditarik, titik di kanannya dihitung, lalu peluang dan pergeseran target. */
export function babPeluangTercapai(l, c, a) {
  if (!a) return;
  const { r, s, ket, mc } = c, { m, sk, dots, sisa, tanda } = a, x = sk.x(r.target), hijau = [];
  l.bab("Peluang tercapai");
  l.bersama(...tanda.map((e) => (q) => q.hilang(e, 300)));
  ket(`Bab 10 · Sekarang kita tarik garis target resmi ${r.nama} dari bab 7, lalu bandingkan dengan 20 titik tadi.`);
  l.tunggu(1500);
  const gr = l.el("g");
  l.el("path", { d: `M${x} 128V${AY + 6}`, stroke: A.hijau, "stroke-width": 3.5, "stroke-dasharray": "8 6" }, "", gr);
  const kanan = x > X0 + LB / 2;
  l.teks(kanan ? x - 10 : x + 10, 142, `Target resmi ${full(r.target, s)}`, { uk: 13, tebal: true, warna: A.hijau, anchor: kanan ? "end" : "start" }, gr);
  l.bunyi("garis").gambar(gr, 1100).tunggu(1500);
  const capai = dots.filter((d) => d.cx >= x), gagal = dots.filter((d) => d.cx < x);
  ket("Titik di kanan garis adalah putaran yang sampai ke target hanya dengan tren. Kita hitung satu per satu.");
  const redup = l.el("g");
  gagal.forEach((d) => l.el("circle", { cx: d.cx, cy: d.cy, r: d.R, fill: "#ffffff", "fill-opacity": 0.7 }, "", redup));
  l.muncul(redup, 600).tunggu(800);
  capai.forEach((d, k) => {
    const g = l.el("g");
    titik(l, d.cx, d.cy, "hijau", d.R - 1, g);
    l.teks(d.cx, d.cy + 4, String(k + 1), { uk: 10, tebal: true, anchor: "middle" }, g);
    hijau.push(g);
    l.bunyi("pop", 3 + k).muncul(g, 250).tunggu(450);
  });
  ket(capai.length ? `${capai.length} dari 20 titik ada di kanan garis, kira-kira ${pct(capai.length / 20, 0)} putaran.`
    : "Tidak ada satu titik pun di kanan garis: hampir tidak ada putaran yang sampai ke target.", capai.length ? A.hijau : A.pink);
  l.tunggu(2500);
  const xm = sk.x(m.alami_p50), jarak = l.el("g"), sel = r.target - m.alami_p50, ya = 176;
  l.el("path", { d: `M${xm} ${ya}H${x}`, stroke: A.oranye, "stroke-width": 3, "stroke-linecap": "round" }, "", jarak);
  l.el("path", { d: `M${x + (x > xm ? -8 : 8)} ${ya - 6}L${x} ${ya}L${x + (x > xm ? -8 : 8)} ${ya + 6}`, stroke: A.oranye, "stroke-width": 3, fill: "none" }, "", jarak);
  l.teks((xm + x) / 2, ya - 9, `target ${sel >= 0 ? "di atas" : "di bawah"} P50 sebesar ${val(Math.abs(sel), s)} (${pct(Math.abs(sel) / m.alami_p50, 0)})`,
    { uk: 11, tebal: true, warna: A.oranye, anchor: "middle" }, jarak);
  ket(`Jarak dari perkiraan tengah (P50) ke target menentukan peluangnya: makin jauh di kanan, makin kecil peluangnya.`);
  l.bunyi("garis").gambar(jarak, 800).tunggu(3500);
  const pair = m.peluang >= 0.5 ? "hijau" : m.peluang >= 0.25 ? "kuning" : "pink";
  const k = label(l, X0, 452, [`Peluang tercapai dengan tren saja: ${pct(m.peluang, 0)}`,
    `${nf(Math.round(m.peluang * mc.putaran))} dari ${nf(mc.putaran)} putaran mencapai ${val(r.target, s)} (dihitung dari semua putaran, bukan 20 titik)`], pair, "start", 16);
  l.bunyi(m.peluang >= 0.25 ? "lulus" : "gagal").muncul(k, 500, 6).tunggu(1500);
  ket(m.peluang >= 0.5 ? "Lebih dari separuh kemungkinan tercapai: target ini realistis dengan tren yang ada."
    : m.peluang >= 0.25 ? "Target ini menantang: kantor perlu dorongan di atas trennya." : "Target ini jauh di atas tren: tanpa usaha tambahan, jarang tercapai.", A[pair]);
  l.tunggu(4000);
  const p = paragraf(l, X0 + 2, 506, `Target kantor sendiri bisa bergeser bila proyeksi nasional meleset: P10 ${val(m.target_p10, s)} sampai P90 ${val(m.target_p90, s)}. Peluang nasional ${pct(mc.nasional.peluang, 1)}.`, LB, 11, { kelas: "mut" });
  l.muncul(p.g, 500).tunggu(5500);
  l.bersama(...[...sisa, ...dots.map((d) => d.g), ...hijau, gr, jarak, redup, k, p.g].map((e) => (q) => q.hilang(e, 300)));
}
