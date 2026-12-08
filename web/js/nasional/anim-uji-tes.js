// Bab 5 sampai 7 animasi nasional: tiga pemeriksaan kesalahan (p-value terhadap alpha), jalannya pencarian greedy,
// dan proyeksi dengan rentang 80% yang dihitung dari RMSPE uji mundur, sama dengan rumus di simtarget/stats/greedy.py.
import { tube } from "../ui/clay.js";
import { A, jalur, kartu, kartuUji, label, paragraf, pas, titik } from "../ui/adegan.js";
import { growth, nf, pct, val } from "../core/fmt.js";
import { PANEL } from "./anim-uji.js";

export function babResidual(l, c) {
  const { d, ket } = c, u = d.uji || {}, els = [];
  l.bab("Pemeriksaan kesalahan");
  ket("Bab 5 · Tiga pemeriksaan kesalahan. Tiap uji memberi p-value; lulus bila p lebih besar dari α.");
  c.sembunyikan();
  l.tunggu(2200);
  const kartu = [
    ["Ljung-Box", "Apakah kesalahan tahun ini terulang tahun depan?", u.ljung_box_p,
      "Kalau kesalahan berpola, berarti ada bagian yang sebenarnya bisa ditebak tapi dilewatkan rumus."],
    ["Shapiro-Wilk", "Apakah sebaran kesalahan wajar (normal)?", u.shapiro_p,
      "Rentang 80% di bab terakhir hanya bisa dipercaya bila sebaran kesalahannya wajar."],
    ["Uji t bias", "Apakah ramalan condong terlalu tinggi atau rendah?", u.bias_p,
      `Rata-rata deviasi-error bertanda saat uji mundur ${growth(d.metrik.mpe)} (${d.metrik.mpe > 0 ? "cenderung terlalu tinggi" : "cenderung terlalu rendah"}).`],
  ];
  kartu.forEach(([j, tanya, p, arti], k) => {
    const x = 40 + k * 300, kk = kartuUji(l, x, 150, 280, j, tanya, p, d.alpha), par = paragraf(l, x + 4, 330, arti, 270, 12, { kelas: "mut" });
    ket(`${j}: ${tanya}`);
    l.muncul(kk.g, 500, 6).tunggu(600).muncul(kk.penanda, 700, -12).muncul(kk.putusan, 300).muncul(par.g, 400).tunggu(3000);
    els.push(kk.g, kk.penanda, kk.putusan, par.g);
  });
  const lulus = kartu.filter(([, , p]) => p != null && p > d.alpha).length;
  ket(`${lulus} dari 3 pemeriksaan lulus.${lulus === 3 ? "" : " Satu saja tidak lulus, rumus dianggap belum layak."}`, lulus === 3 ? A.hijau : A.pink);
  l.tunggu(3500);
  l.bersama(...els.map((e) => (x) => x.hilang(e, 300)));
}

export function babGreedy(l, c) {
  const { d, ket } = c, L = d.langkah || [];
  if (!L.length) return;
  l.bab("Keputusan greedy");
  ket("Bab 6 · Pencarian greedy: rumus dicoba dari yang paling sederhana, berhenti di rumus pertama yang lulus semua uji.");
  c.sembunyikan();
  l.tunggu(2500);
  const els = [];
  L.forEach((x, k) => {
    const col = k % 4, row = Math.floor(k / 4), gx = 40 + col * 225, gy = 140 + row * 100;
    const pair = x.model === "naive" ? "kuning" : x.lolos ? "hijau" : "pink", g = l.el("g");
    kartu(l, pair, g, 14).ukur(gx, gy, 205, 76);
    if (x.dipilih) l.el("rect", { x: gx - 2, y: gy - 2, width: 209, height: 80, rx: 15, fill: "none", stroke: A.violet, "stroke-width": 3.5 }, "", g);
    l.teks(gx + 14, gy + 26, `${k + 1}. ${x.model}${x.model === d.model ? " ←" : ""}`, { uk: 14, tebal: true }, g);
    const sub = x.model === "naive" ? "patokan pembanding" : x.lolos ? "lulus semua uji" : x.alasan[0] || "tidak lulus";
    pas(l.teks(gx + 14, gy + 48, sub, { uk: 10, warna: A[pair] }, g), 180);
    if (x.dipilih) l.teks(gx + 14, gy + 66, "dipakai", { uk: 11, tebal: true, warna: A.violet }, g);
    if (k === 1) ket("Tidak lulus? Lanjut ke rumus berikutnya yang sedikit lebih rumit.");
    l.muncul(g, 500, 8).tunggu(k < 2 ? 1800 : 900);
    els.push(g);
  });
  const pilih = L.find((x) => x.dipilih);
  if (pilih) {
    ket(pilih.lolos ? `Berhenti di ${pilih.model}: rumus pertama yang lulus semua uji, dipakai untuk proyeksi.`
      : `Tidak ada yang lulus semua uji, jadi dipakai ${pilih.model}, rumus dengan MAPE paling kecil.`, A.violet);
    l.tunggu(3500);
  }
  if (!L.some((x) => x.model === d.model)) {
    ket(`Rumus ${d.model} tidak sempat dicoba di halaman karena pencarian sudah berhenti; ujiannya di atas dihitung khusus untuk naskah ini.`);
    l.tunggu(4000);
  }
  l.bersama(...els.map((e) => (x) => x.hilang(e, 300)));
}

export function babProyeksi(l, c) {
  const { d, s, px, py, ket, th, y, wadah, band } = c, pr = d.proyeksi;
  if (!pr.tahun.length) return;
  const n = pr.tahun.length, akhir = pr.tahun.at(-1), yhat = pr.nilai.at(-1);
  l.bab("Proyeksi dan rentang 80%");
  ket(`Bab 7 · Ramalan ${akhir} memakai semua data ${th[0]}–${th.at(-1)}.`);
  c.tampilkan();
  const awal = [px(th.at(-1)), py(y.at(-1))], pts = pr.tahun.map((t, k) => [px(t), py(pr.nilai[k])]);
  const garis = l.el("g", {}, tube(jalur([awal, ...pts]), "pg", "biru", { w: 4, dash: "8 6" }), wadah);
  const ujung = titik(l, ...pts.at(-1), "biru", 7, wadah);
  l.bersama((x) => x.muncul(garis, 1000), (x) => x.tunggu(600).muncul(ujung, 400));
  const info = [label(l, PANEL, 170, [`Ramalan ${akhir}`, val(yhat, s)], "biru")];
  l.muncul(info[0], 500, 6).tunggu(2000);
  if (band) {
    const e = d.metrik[`rmspe_h${Math.min(n, 2)}`] ?? d.metrik.rmspe, lebar = d.z80 * e * Math.sqrt(Math.max(n, 2) / 2);
    ket(`Seberapa yakin? Lebar rentang diambil dari besar meleset saat uji mundur ${Math.min(n, 2)} tahun ke depan.`);
    info.push(label(l, PANEL, 240, [`Meleset uji mundur (RMSPE h${Math.min(n, 2)})`, pct(e, 2)], "ungu"));
    l.muncul(info[1], 500, 6).tunggu(2200);
    info.push(label(l, PANEL, 310, ["Lebar 80%", `${nf(d.z80, 4)} × ${pct(e, 2)}${n > 2 ? ` × √(${n}/2)` : ""} = ± ${pct(lebar, 2)}`], "violet"));
    l.muncul(info[2], 500, 6).tunggu(2600);
    const atas = [awal, ...pr.tahun.map((t, k) => [px(t), py(pr.atas[k])])];
    const bawah = pr.tahun.map((t, k) => [px(t), py(pr.bawah[k])]).reverse();
    const pita = l.el("path", { d: `${jalur([...atas, ...bawah])}Z`, fill: A.biru, "fill-opacity": 0.22 });
    wadah.insertBefore(pita, wadah.children[1]);
    info.push(label(l, PANEL, 380, ["Rentang 80%", `${val(pr.bawah.at(-1), s)} sampai ${val(pr.atas.at(-1), s)}`], "biru"));
    ket("Pita biru: 8 dari 10 kemungkinan realisasi diperkirakan jatuh di dalam pita ini.");
    l.bersama((x) => x.muncul(pita, 1000), (x) => x.tunggu(500).muncul(info[3], 500, 6));
    l.tunggu(4000);
  } else {
    const pakai = (d.langkah || []).find((x) => x.dipilih)?.model;
    ket(`Rentang 80% hanya dihitung untuk rumus yang dipakai${pakai ? ` (${pakai})` : ""}; ${d.model} hanya diberi garis ramalannya.`);
    l.tunggu(4000);
  }
  ket(`Ringkasnya: ${d.model} ${d.lolos ? "lulus semua uji" : "tidak lulus semua uji"}, ramalan ${akhir} ${val(yhat, s)}.`, A.ungu);
  l.tunggu(3500);
}
