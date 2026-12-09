// Bab 5 sampai 7 animasi nasional: tiga pemeriksaan selisih forecast (p-value terhadap alpha), pemilihan rumus paling akurat,
// dan proyeksi dengan rentang 80% conformal dari deviasi-error uji mundur, sama dengan rumus di simtarget/stats/greedy.py.
import { tube } from "../ui/clay.js";
import { A, dinamis, jalur, kartu, kartuUji, label, paragraf, pas, titik } from "../ui/adegan.js";
import { growth, nf, pct, val } from "../core/fmt.js";
import { PANEL } from "./anim-uji.js";

/** Alasan gagal pertama dalam bahasa sehari-hari, ditambah jumlah alasan lain. */
function sebab(alasan = []) {
  const a = alasan[0] || "", lain = alasan.length > 1 ? ` (+${alasan.length - 1})` : "";
  const teks = /tidak bisa diuji/.test(a) ? "data kurang untuk diuji" : /^MAPE/.test(a) ? "meleset di atas batas"
    : /naive/.test(a) ? "tidak lebih tepat dari patokan" : /berautokorelasi/.test(a) ? "selisihnya berpola"
      : /normal/.test(a) ? "sebaran selisih tidak wajar" : /bias/.test(a) ? "condong ke satu arah" : "belum lulus";
  return teks + lain;
}

export function babResidual(l, c) {
  const { d, ket } = c, u = d.uji || {}, els = [];
  l.bab("Pemeriksaan selisih");
  ket(`Bab 5 · Tiga pemeriksaan atas selisih forecast. Tiap pemeriksaan memberi angka p antara 0 dan 1; lulus bila p di atas batas α ${nf(d.alpha, 2)}.`);
  c.sembunyikan();
  l.tunggu(2200);
  const kartu = [
    ["Ljung-Box", "Apakah selisih tahun ini terulang tahun depan?", u.ljung_box_p,
      "Kalau selisihnya berpola, ada bagian yang sebenarnya bisa di-forecast tetapi belum ditangkap rumus."],
    ["Shapiro-Wilk", "Apakah selisihnya menyebar wajar (normal)?", u.shapiro_p,
      "Sebaran yang wajar membuat rentang forecast lebih bisa dipercaya."],
    ["Uji t bias", "Apakah forecast cenderung terlalu tinggi atau terlalu rendah?", u.bias_p,
      `Saat uji mundur, forecast rata-rata ${growth(d.metrik.mpe)} dari angka nyata (${d.metrik.mpe > 0 ? "cenderung terlalu tinggi" : "cenderung terlalu rendah"}).`],
  ];
  kartu.forEach(([j, tanya, p, arti], k) => {
    const x = 40 + k * 300, kk = kartuUji(l, x, 150, 280, j, tanya, p, d.alpha), par = paragraf(l, x + 4, 330, arti, 270, 12, { kelas: "mut" });
    ket(`${j}: ${tanya}`);
    l.muncul(kk.g, 500, 6).tunggu(600).muncul(kk.penanda, 700, -12).muncul(kk.putusan, 300).muncul(par.g, 400).tunggu(3000);
    els.push(kk.g, kk.penanda, kk.putusan, par.g);
  });
  const lulus = kartu.filter(([, , p]) => p != null && p > d.alpha).length;
  ket(`${lulus} dari 3 pemeriksaan lulus.${lulus === 3 ? "" : " Rumus baru dianggap lulus bila ketiganya lulus."}`, lulus === 3 ? A.hijau : A.pink);
  l.tunggu(3500);
  l.bersama(...els.map((e) => (x) => x.hilang(e, 300)));
}

export function babGreedy(l, c) {
  const { d, ket } = c, L = d.langkah || [];
  if (!L.length) return;
  l.bab("Pemilihan rumus");
  ket("Bab 6 · Semua rumus diuji dengan cara yang sama. Yang dipakai: yang paling tepat (MAPE terkecil) di antara yang lulus semua uji.");
  c.sembunyikan();
  l.tunggu(2500);
  const els = [], cepat = dinamis(L.length - 2, 5);
  L.forEach((x, k) => {
    const col = k % 4, row = Math.floor(k / 4), gx = 40 + col * 225, gy = 140 + row * 100;
    const pair = x.model === "naive" ? "kuning" : x.lolos ? "hijau" : "pink", g = l.el("g");
    kartu(l, pair, g, 14).ukur(gx, gy, 205, 76);
    if (x.dipilih) l.el("rect", { x: gx - 2, y: gy - 2, width: 209, height: 80, rx: 15, fill: "none", stroke: A.violet, "stroke-width": 3.5 }, "", g);
    l.teks(gx + 14, gy + 26, `${k + 1}. ${x.model}${x.model === d.model ? " ←" : ""}`, { uk: 14, tebal: true }, g);
    const sub = x.model === "naive" ? "patokan pembanding" : x.lolos ? "lulus semua uji" : sebab(x.alasan);
    pas(l.teks(gx + 14, gy + 48, sub, { uk: 11, warna: A[pair] }, g), 180);
    if (x.dipilih) l.teks(gx + 14, gy + 66, "dipakai", { uk: 11, tebal: true, warna: A.violet }, g);
    if (k === 1) ket("Hijau = lulus semua uji, merah muda = belum lulus, kuning = patokan pembanding.");
    l.muncul(g, k < 2 ? 500 : 500 * cepat, 8).tunggu(k < 2 ? 1800 : 900 * cepat);
    els.push(g);
  });
  const pilih = L.find((x) => x.dipilih);
  if (pilih) {
    ket(pilih.lolos ? `Dipakai ${pilih.model}: MAPE paling kecil di antara ${L.filter((x) => x.lolos).length} rumus yang lulus.`
      : `Tidak ada yang lulus semua uji, jadi dipakai ${pilih.model}, rumus dengan MAPE paling kecil.`, A.violet);
    l.tunggu(3500);
  }
  l.bersama(...els.map((e) => (x) => x.hilang(e, 300)));
}

export function babProyeksi(l, c) {
  const { d, s, px, py, ket, th, y, wadah, band } = c, pr = d.proyeksi;
  if (!pr.tahun.length) return;
  const n = pr.tahun.length, akhir = pr.tahun.at(-1), yhat = pr.nilai.at(-1);
  l.bab("Proyeksi dan rentang 80%");
  ket(`Bab 7 · Forecast ${akhir} memakai semua data ${th[0]}–${th.at(-1)}.`);
  c.tampilkan();
  const awal = [px(th.at(-1)), py(y.at(-1))], pts = pr.tahun.map((t, k) => [px(t), py(pr.nilai[k])]);
  const garis = l.el("g", {}, tube(jalur([awal, ...pts]), "pg", "biru", { w: 4, dash: "8 6" }), wadah);
  const ujung = titik(l, ...pts.at(-1), "biru", 7, wadah);
  l.bersama((x) => x.muncul(garis, 1000), (x) => x.tunggu(600).muncul(ujung, 400));
  const info = [label(l, PANEL, 170, [`Forecast ${akhir}`, val(yhat, s)], "biru")];
  l.muncul(info[0], 500, 6).tunggu(2000);
  if (band) {
    const hs = Array.from({ length: Math.min(n, 2) }, (_, j) => d.metrik[`conformal_h${j + 1}`]).filter((v) => v != null);
    const e = Math.max(...hs), lebar = e * Math.sqrt(Math.max(n, 2) / 2);
    ket("Seberapa yakin? Selisih forecast saat uji mundur diurutkan dari kecil ke besar; selisih di urutan ke-80 dari 100 dipakai sebagai lebar pita.");
    info.push(label(l, PANEL, 240, ["Selisih urutan ke-80 dari 100", `${pct(e, 1)} (uji mundur ${Math.min(n, 2)} tahun ke depan)`], "ungu"));
    l.muncul(info[1], 500, 6).tunggu(2200);
    info.push(label(l, PANEL, 310, ["Lebar pita", `${pct(e, 1)}${n > 2 ? ` × √(${n}/2)` : ""} = ± ${pct(lebar, 1)}`], "violet"));
    l.muncul(info[2], 500, 6).tunggu(2600);
    const atas = [awal, ...pr.tahun.map((t, k) => [px(t), py(pr.atas[k])])];
    const bawah = pr.tahun.map((t, k) => [px(t), py(pr.bawah[k])]).reverse();
    const pita = l.el("path", { d: `${jalur([...atas, ...bawah])}Z`, fill: A.biru, "fill-opacity": 0.22 });
    wadah.insertBefore(pita, wadah.children[1]);
    info.push(label(l, PANEL, 380, ["Rentang 80%", `${val(pr.bawah.at(-1), s)} sampai ${val(pr.atas.at(-1), s)}`], "biru"));
    ket(`Pita biru: dari 10 kemungkinan angka nyata, sekitar 8 jatuh di dalam pita. Saat diuji ulang, ${pct(d.metrik.cakupan80 ?? 0, 0)} titik uji mundur memang masuk pita.`);
    l.bersama((x) => x.muncul(pita, 1000), (x) => x.tunggu(500).muncul(info[3], 500, 6));
    l.tunggu(4000);
  } else {
    const pakai = (d.langkah || []).find((x) => x.dipilih)?.model;
    ket(`Pita 80% hanya dihitung untuk rumus yang dipakai${pakai ? ` (${pakai})` : ""}; untuk ${d.model} hanya ditampilkan garis forecast-nya.`);
    l.tunggu(4000);
  }
  ket(`Intinya: rumus ${d.model} ${d.lolos ? "lulus semua uji" : "belum lulus semua uji"}, dan forecast ${akhir} sekitar ${val(yhat, s)}.`, A.ungu);
  l.tunggu(3500);
}
