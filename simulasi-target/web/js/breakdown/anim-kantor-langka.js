// Bab animasi kantor: peluang bila ada kejadian di luar kebiasaan. Monte Carlo normal bagus untuk selisih yang simetris;
// durian runtuh (miring kanan) dan bencana (miring kiri) ditangani campuran rezim dengan lompatan acak (jump-diffusion).
// Angka dari mc.langka (simtarget/services/kejadian_langka.py): kejadian dibaca dari laju tumbuh nasional, bukan dikarang.
import { A, kartu, paragraf, pas } from "../ui/adegan.js";
import { nf, pct, val } from "../core/fmt.js";

const hapus = (l, ...e) => l.bersama(...e.flat().map((x) => (q) => q.hilang(x, 300)));
const koma = (v, n = 1) => v.toFixed(n).replace(".", ",");

/** Sebaran normal (isi) dan campuran (garis oranye) di atas tepi yang sama, dengan target dan dua ekor diberi nama. */
function sebaran(l, L, target, s) {
  const n = L.normal, c = L.campuran, tepi = n.tepi, lo = tepi[0], hi = tepi.at(-1), B = 380, T = 190;
  const max = Math.max(...n.histogram, ...c.histogram), x = (v) => 80 + ((v - lo) / (hi - lo)) * 800, bw = 800 / n.histogram.length;
  const a = l.el("g"), b = l.el("g"), t = l.el("g");
  n.histogram.forEach((h, i) => l.el("rect", { x: x(tepi[i]) + 2, y: B - (h / max) * (B - T), width: bw - 4, height: (h / max) * (B - T), rx: 5, fill: "url(#pgV-ungu)", "fill-opacity": 0.6 }, "", a));
  c.histogram.forEach((h, i) => l.el("rect", { x: x(tepi[i]) + 1, y: B - (h / max) * (B - T), width: bw - 2, height: (h / max) * (B - T), rx: 5, fill: "none", stroke: A.oranye, "stroke-width": 2.5 }, "", b));
  const xt = Math.min(Math.max(x(target), 80), 880);
  l.el("path", { d: `M${xt} ${T - 10}V${B}`, stroke: A.pink, "stroke-width": 3, "stroke-dasharray": "7 5" }, "", t);
  l.teks(xt + (xt > 700 ? -8 : 8), T - 14, `Target ${val(target, s)}`, { uk: 12, tebal: true, warna: A.pink, anchor: xt > 700 ? "end" : "start" }, t);
  const nm = l.el("g");
  l.teks(80, B + 24, `◀ ekor kiri (bencana): 5% terburuk rata-rata ${val(c.es5, s)}`, { uk: 11.5, tebal: true, warna: A.pink, anchor: "start" }, nm);
  l.teks(880, B + 24, "ekor kanan (durian runtuh) ▶", { uk: 11.5, tebal: true, warna: A.hijau, anchor: "end" }, nm);
  return { a, b, t, nm };
}

export function babLangka(l, c, no) {
  const { r, s, ket, mc } = c, L = mc?.langka;
  if (!L) return;
  const P = L.parameter, m = mc.kantor.find((x) => x.kode === r.kode);
  l.bab("Kejadian di luar kebiasaan", true);
  ket(`Bab ${no} · Bagaimana bila tahunnya tidak biasa? Lonceng normal memberi ekor tipis. Bila ada bencana (ke kiri) atau durian runtuh (ke kanan), sebaran yang sebenarnya miring.`);
  const g = sebaran(l, L, c.d.nasional.target, s);
  l.bunyi("garis").bersama((q) => q.tumbuh(g.a, 1100, "bawah"), (q) => q.tunggu(600).muncul(g.t, 500)).tunggu(900);
  ket("Isi ungu: Monte Carlo normal, simetris. Garis oranye: sebaran yang memperhitungkan tahun bencana dan durian runtuh. Ekornya lebih panjang di kedua sisi, dan miring ke arah kejadian yang lebih sering tercatat.");
  l.bunyi("garis").muncul(g.b, 900).muncul(g.nm, 500).tunggu(5200);
  hapus(l, g.a, g.b, g.t, g.nm);
  pilihAlgoritma(l, c);
  asalKejadian(l, c, P);
  hasil(l, c, L, m);
}

/** Empat calon algoritma dan alasan memilih atau tidak. */
function pilihAlgoritma(l, c) {
  const { ket } = c;
  ket("Algoritma mana yang pas? Ada empat calon. Syaratnya: bisa menghasilkan ekor yang tebal dan tidak simetris, tetapi tetap bisa dijelaskan dari data yang ada.");
  const kartuAlg = [
    ["ungu", "Monte Carlo normal", "Lonceng simetris. Bagus untuk selisih biasa; ekor tipis, jadi lemah bila ada tahun luar biasa.", "Dipakai di bab sebelumnya"],
    ["violet", "Bootstrap historis", "Selisih diambil dari yang pernah terjadi. Ekor mengikuti kenyataan, tetapi hanya yang sudah pernah ada, dari sampel kecil.", "Dipakai sebagai pembanding"],
    ["oranye", "Campuran dengan lompatan", "Tahun biasa (normal) ditambah tahun bencana dan durian runtuh yang diundi menurut peluang dan dampak tercatat. Mudah dijelaskan dan bisa diubah asumsinya.", "Dipilih untuk kejadian langka"],
    ["biru", "Skew-t dan teori nilai ekstrem", "Mengepas bentuk ekor secara matematis, tetapi butuh puluhan kejadian ekor. Seri nasional hanya belasan tahun.", "Tidak dipakai: data kurang"],
  ].map(([pair, judul, isi, tag], i) => {
    const q = l.el("g", { "data-pop": 1 }), x = 60 + (i % 2) * 425, y = 148 + Math.floor(i / 2) * 178;
    kartu(l, pair, q, 14).ukur(x, y, 415, 166);
    l.teks(x + 16, y + 30, judul, { uk: 15, tebal: true, warna: A[pair] }, q);
    q.append(paragraf(l, x + 16, y + 56, isi, 385, 12, { kelas: "mut" }).g);
    l.teks(x + 16, y + 152, tag, { uk: 12, tebal: true, warna: A[pair] }, q);
    return q;
  });
  kartuAlg.forEach((q, i) => l.bunyi("pop", i).muncul(q, 450, 8).tunggu(i === 2 ? 2600 : 1700));
  l.tunggu(2800);
  hapus(l, kartuAlg);
}

/** Dari mana tahun kejadian: laju tumbuh nasional per tahun dibanding median dan ambangnya. */
function asalKejadian(l, c, P) {
  const { ket } = c, lj = P.laju, maks = Math.max(...lj.map((x) => Math.abs(x.laju)), 0.05) * 1.1, y0 = 330, h = 120, bw = Math.min(54, 760 / lj.length);
  ket(`Tahun bencana dan durian runtuh tidak dikarang. Laju tumbuh nasional ${P.tahun_awal} sampai ${P.tahun_akhir} dibaca: yang menyimpang lebih dari ${koma(P.ambang)} simpangan robust dari median dihitung kejadian.`);
  const sb = l.el("g"), g = l.el("g"), lb = l.el("g"), x = (i) => 90 + i * (bw + 8);
  const py = (v) => y0 - (v / maks) * h, med = P.median, hi = med + P.ambang * P.sigma, lo = med - P.ambang * P.sigma;
  l.el("rect", { x: 80, y: py(hi), width: 800, height: py(lo) - py(hi), rx: 8, fill: A.ungu, "fill-opacity": 0.1 }, "", sb);
  l.el("path", { d: `M80 ${py(med)}H880`, stroke: A.ungu, "stroke-width": 1.5, "stroke-dasharray": "5 5" }, "", sb);
  l.teks(876, py(med) - 6, `median ${pct(med, 1)}`, { uk: 10.5, kelas: "mut", anchor: "end" }, sb);
  lj.forEach((d, i) => {
    const kiri = d.laju < lo, kanan = d.laju > hi, warna = kiri ? "pink" : kanan ? "hijau" : "ungu", y = Math.min(py(d.laju), py(0)), tinggi = Math.max(Math.abs(py(d.laju) - py(0)), 3);
    l.el("rect", { x: x(i), y, width: bw, height: tinggi, rx: 6, fill: `url(#pgV-${warna})`, "fill-opacity": kiri || kanan ? 1 : 0.5 }, "", g);
    l.teks(x(i) + bw / 2, y0 + 26, String(d.tahun), { uk: 10.5, kelas: "mut", anchor: "middle" }, lb);
    if (kiri || kanan) l.teks(x(i) + bw / 2, (d.laju >= 0 ? y - 8 : y0 - 8), pct(d.laju, 1), { uk: 11, tebal: true, warna: A[warna], anchor: "middle" }, lb);
  });
  l.muncul(sb, 400).bersama((q) => q.tumbuh(g, 1200, "bawah"), (q) => q.tunggu(500).muncul(lb, 500)).tunggu(2500);
  const ku = l.el("g", { "data-pop": 1 });
  kartu(l, "oranye", ku, 14).ukur(60, 440, 840, 66);
  const rb = P.bencana, rd = P.durian;
  pas(l.teks(80, 466, `Bencana: ${rb.tahun.length ? `${nf(rb.tahun.length)} tahun (${rb.tahun.join(", ")})` : "tidak ada"}, peluang ${pct(rb.peluang, 1)} per tahun.  Durian runtuh: ${rd.tahun.length ? `${nf(rd.tahun.length)} tahun (${rd.tahun.join(", ")})` : "tidak ada"}, peluang ${pct(rd.peluang, 1)}.`, { uk: 12.5, tebal: true }, ku), 790);
  pas(l.teks(80, 490, "Dampak tiap kejadian = laju kejadian dibanding laju median, jadi bukan angka karangan. Tiap putaran mengundi satu rezim; dampaknya mengenai tingkat nasional dan semua kantor ikut.", { uk: 11.5, kelas: "mut" }, ku), 790);
  l.bunyi("pop", 3).muncul(ku, 500, 8).tunggu(6000);
  hapus(l, sb, g, lb, ku);
}

/** Hasil: peluang kantor ini dengan dan tanpa kejadian langka, dan ekor nasional. */
function hasil(l, c, L, m) {
  const { r, s, ket } = c, n = L.normal, k = L.campuran;
  const a = m?.peluang, b = m?.peluang_langka;
  ket(a != null && b != null ? `Hasilnya untuk ${r.nama}: peluang tercapai ${pct(a, 0)} bila normal, ${pct(b, 0)} bila kejadian langka ikut diundi.` : "Hasilnya untuk sebaran nasional.");
  const bar = l.el("g", { "data-pop": 1 });
  kartu(l, "biru", bar, 14).ukur(60, 150, 840, 130);
  [["Normal", a, "ungu"], ["Campuran kejadian langka", b, "oranye"]].forEach(([t, p, pair], i) => {
    const y = 192 + i * 46;
    l.teks(80, y + 5, t, { uk: 13, tebal: true }, bar);
    l.el("rect", { x: 330, y: y - 11, width: 400, height: 22, rx: 8, fill: "#ffffff", "fill-opacity": 0.65 }, "", bar);
    l.el("rect", { x: 330, y: y - 11, width: Math.max(400 * (p ?? 0), 3), height: 22, rx: 8, fill: `url(#pgV-${pair})` }, "", bar);
    l.teks(742, y + 6, p == null ? "-" : pct(p, 0), { uk: 17, tebal: true, warna: A[pair] }, bar);
  });
  l.bunyi("pop", 1).muncul(bar, 500, 8).tunggu(3200);
  ket(`Di tingkat nasional: 5% hasil terburuk rata-rata ${val(k.es5, s)} (normal ${val(n.es5, s)}); kemiringan ${koma(k.miring, 2)} (normal ${koma(n.miring, 2)}). Kemiringan positif berarti ekor kanan lebih panjang.`);
  const f = l.el("g", { "data-pop": 1 });
  kartu(l, "violet", f, 14).ukur(60, 296, 840, 160);
  l.teks(80, 326, "Cara membaca dan batasnya", { uk: 14, tebal: true, warna: A.violet }, f);
  f.append(paragraf(l, 80, 352, `Peluang tercapai hanya bergeser sedikit bila kejadian langka jarang, tetapi ekornya melebar: hasil terburuk jadi lebih buruk, dan hasil terbaik lebih baik. ` +
    `Kejadian tercatat hanya ${nf(L.parameter.bencana.tahun.length)} bencana dan ${nf(L.parameter.durian.tahun.length)} durian runtuh dalam ${nf(L.parameter.n_tahun)} tahun, jadi peluang dan dampaknya kasar: pakai sebagai uji ketahanan, bukan forecast pasti. ` +
    `Bila ada pengetahuan lain, misalnya risiko bencana khusus wilayah, peluang dan dampaknya bisa diubah tanpa mengganti algoritma.`, 790, 12.5, { kelas: "mut" }).g);
  l.bunyi("lulus").muncul(f, 500, 8).tunggu(9000);
  hapus(l, bar, f);
}
