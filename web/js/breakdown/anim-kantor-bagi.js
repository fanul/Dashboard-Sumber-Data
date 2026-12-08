// Bab 3 dan 5 sampai 7 animasi kantor: ramalan statistik kantor disetarakan ke proyeksi nasional (baseline), bagian gap
// nasional menurut metode yang dipilih, pembulatan sisa terbesar, lalu target dibanding realisasi dan ramalan kantor.
import { A, label, paragraf } from "../ui/adegan.js";
import { nf, pct, val } from "../core/fmt.js";

const lengkap = (v, s) => (s === "rupiah" ? `Rp${nf(v)}` : nf(v));
const X0 = 300, LEBAR = 520;
const jumlah = (d) => d.kantor.filter((k) => k.target > 0).length;

/** Dua batang mendatar untuk membandingkan dua angka; mengembalikan elemen yang perlu dimunculkan. */
function batang(l, baris, maks, s) {
  return baris.map(([yy, v, nama, pair]) => {
    const t = l.teks(X0 - 14, yy + 25, nama, { uk: 13, tebal: true, anchor: "end" });
    const r = l.el("rect", { x: X0, y: yy, width: Math.max((LEBAR * Math.abs(v)) / maks, 3), height: 38, rx: 10, fill: `url(#pgL-${pair})`, filter: "url(#pgsh)" });
    const n = l.teks(X0 + (LEBAR * Math.abs(v)) / maks - 10, yy + 25, val(v, s), { uk: 13, tebal: true, anchor: "end", warna: "#ffffff" });
    return [t, r, n];
  });
}

const tampil = (l, els, jeda = 500) => els.forEach(([t, r, n], i) => l.bunyi("pop", i).muncul(t, 300).tumbuh(r, 900).muncul(n, 300).tunggu(jeda));
const hapus = (l, els) => l.bersama(...els.flat().map((e) => (x) => x.hilang(e, 300)));

export function babBaseline(l, c) {
  const { r, d, s, ket } = c, n = d.nasional;
  l.bab("Ramalan ke baseline");
  pilihDasar(l, c);
  if (d.dasar === "mint") {
    ket("Bab 3 · Rekonsiliasi MinT: ramalan nasional, kanwil, dan kantor digabung dengan bobot ketepatan masing-masing.");
    l.tunggu(1500);
    const a = label(l, 180, 175, [`Ramalan ${r.nama} sendiri`, lengkap(r.proyeksi_kantor || 0, s)], "violet", "start", 15);
    const p = paragraf(l, 182, 245, "Ramalan yang deviasi-error uji mundurnya besar diberi bobot kecil, yang jitu diberi bobot besar. Hasilnya ramalan kantor yang jumlahnya cocok dengan kanwil dan nasional sekaligus.", 600, 12, { kelas: "mut" });
    const b = label(l, 180, 245 + p.tinggi + 30, ["Porsi MinT", pct(r.porsi_dasar, 3)], "biru", "start", 15);
    const g = label(l, 180, 245 + p.tinggi + 100, [`Baseline ${r.nama}`, `${val(n.baseline, s)} × ${pct(r.porsi_dasar, 3)} ≈ ${lengkap(r.baseline, s)}`], "hijau", "start", 15);
    l.muncul(a, 500, 6).tunggu(2000).muncul(p.g, 500).tunggu(3500).muncul(b, 500, 6).tunggu(2000).muncul(g, 500, 6).tunggu(3500);
    return l.bersama(...[a, p.g, b, g].map((e) => (x) => x.hilang(e, 300)));
  }
  if (d.dasar === "tren") {
    const sigma = d.kantor.reduce((t, k) => t + (k.proyeksi_kantor || 0), 0), f = n.baseline / sigma;
    ket(`Bab 3 · Ramalan ${jumlah(d)} kantor dijumlahkan, lalu disetarakan dengan proyeksi nasional (rekonsiliasi).`);
    l.tunggu(1500);
    const els = batang(l, [[160, sigma, `Jumlah ramalan ${jumlah(d)} kantor`, "ungu"], [215, n.baseline, `Proyeksi nasional ${d.tahun}`, "biru"]],
      Math.max(sigma, n.baseline), s);
    tampil(l, els, 900);
    ket("Proyeksi nasional diuji dengan 13 tahun data, jadi dipakai sebagai patokan jumlah. Ramalan kantor dipakai untuk membaginya.");
    l.tunggu(3500);
    const a = label(l, 180, 310, ["Faktor penyetara", `${val(n.baseline, s)} ÷ ${val(sigma, s)} = ${nf(f, 4)}`], "violet", "start", 15);
    const b = label(l, 180, 380, [`Baseline ${r.nama}`, `ramalan kantor ${lengkap(r.proyeksi_kantor, s)} × ${nf(f, 4)} ≈ ${lengkap(r.baseline, s)}`], "hijau", "start", 15);
    const p = paragraf(l, 182, 445, `Sama artinya dengan porsi tren ${pct(r.porsi_dasar, 3)} dikali proyeksi nasional. Kantor yang ramalan statistiknya tumbuh cepat mendapat porsi lebih besar.`, 600, 12, { kelas: "mut" });
    l.muncul(a, 500, 6).tunggu(2500).muncul(b, 500, 6).tunggu(2500).muncul(p.g, 500).tunggu(4000);
    hapus(l, [...els, [a, b, p.g]]);
  } else {
    const sumR = d.kantor.reduce((t, k) => t + (k.realisasi || 0), 0);
    ket(d.dasar_pilihan === "uji" ? "Bab 3 · Porsi realisasi terakhir paling jitu, jadi baseline = proyeksi nasional × bagian kantor dari realisasi semua kantor."
      : "Bab 3 · Baseline dari porsi realisasi terakhir. Pilihan ini tidak memakai ramalan statistik kantor.", d.dasar_pilihan === "uji" ? null : A.pink);
    l.tunggu(1500);
    const els = batang(l, [[170, n.baseline, `Proyeksi nasional ${d.tahun}`, "biru"]], n.baseline, s);
    tampil(l, els);
    const a = label(l, 180, 290, ["Porsi realisasi", `${lengkap(r.realisasi, s)} ÷ ${lengkap(sumR, s)} = ${pct(r.porsi_dasar, 3)}`], "violet", "start", 15);
    const b = label(l, 180, 360, [`Baseline ${r.nama}`, `${val(n.baseline, s)} × ${pct(r.porsi_dasar, 3)} ≈ ${lengkap(r.baseline, s)}`], "hijau", "start", 15);
    l.bunyi("pop", 2).muncul(a, 500, 6).tunggu(2500).bunyi("hasil").muncul(b, 500, 6).tunggu(3500);
    hapus(l, [...els, [a, b]]);
  }
}

/** Bila dasar dipilih uji mundur: tiga cara dan deviasi-error pembagiannya, yang terkecil dipakai. */
function pilihDasar(l, c) {
  const { d, ket } = c, u = d.uji_dasar;
  if (d.dasar_pilihan !== "uji" || !u?.asal?.length) return;
  ket(`Bab 3 · Tiga cara membagi baseline diuji mundur pada ${u.asal.join(" dan ")}; yang deviasi-error-nya terkecil dipakai.`);
  const nama = { porsi: "Porsi realisasi", tren: "Porsi tren per kantor", mint: "Rekonsiliasi MinT" };
  const els = Object.keys(nama).map((m, i) => label(l, 180, 180 + i * 70, [nama[m], `deviasi-error pembagian ${pct(u.wape[m], 1)}${m === u.terbaik ? " · dipakai" : ""}`],
    m === u.terbaik ? "hijau" : "kuning", "start", 15));
  els.forEach((e, i) => l.bunyi("pop", i).muncul(e, 400, 6).tunggu(900));
  l.bunyi("lulus").tunggu(3000).bersama(...els.map((e) => (x) => x.hilang(e, 300)));
}

export function babGap(l, c) {
  const { r, d, s, ket } = c, n = d.nasional;
  l.bab("Bagian gap");
  const nt = d.jakon ? `Target non-Jakon ${d.tahun}` : `Target nasional ${d.tahun}`;
  ket(`Bab 5 · Gap = ${d.jakon ? "target non-Jakon (jumlah segmen PPU, PBPU, PMI)" : "target nasional"} − proyeksi. Gap dibagi ke kantor dengan metode ${d.metode.replace("_", " ")}.${d.jakon ? " Jakon menyusul di bab 8." : ""}`);
  l.tunggu(1500);
  const els = batang(l, [[160, n.target, nt, "pink"], [215, n.baseline, "Proyeksi nasional", "biru"]], Math.max(n.target, n.baseline), s);
  tampil(l, els, 700);
  const mx = Math.max(n.target, n.baseline), xa = X0 + (LEBAR * Math.min(n.target, n.baseline)) / mx, xb = X0 + (LEBAR * mx) / mx;
  const kurung = l.el("g");
  l.el("path", { d: `M${xa} 262V272H${xb}V262M${(xa + xb) / 2} 272V280`, stroke: A.oranye, "stroke-width": 3, fill: "none", "stroke-linecap": "round" }, "", kurung);
  l.el("path", { d: `M${xa} ${n.target > n.baseline ? 255 : 200}V262M${xb} ${n.target > n.baseline ? 200 : 255}V262`, stroke: A.oranye, "stroke-width": 1.5, "stroke-dasharray": "4 4" }, "", kurung);
  l.teks((xa + xb) / 2, 296, `gap ${val(n.gap, s)}`, { uk: 13, tebal: true, warna: A.oranye, anchor: "middle" }, kurung);
  l.bunyi("garis").gambar(kurung, 800).tunggu(1200);
  const gap = label(l, 180, 330, ["Gap nasional", `${val(n.target, s)} − ${val(n.baseline, s)} = ${val(n.gap, s)}`], n.gap < 0 ? "kuning" : "pink", "start", 15);
  l.muncul(gap, 500, 6).tunggu(2500);
  const sumR = d.kantor.reduce((t, k) => t + (k.realisasi || 0), 0);
  const bl = d.uji_lokal?.label ? `bobot terpilih di bab 4 (${d.uji_lokal.label.toLowerCase()})` : d.metode_label;
  const kol = r.kolam ? `; potensi ${r.nama} ${lengkap(r.kolam, s)}, sisa ${lengkap(Math.max(r.kolam - r.realisasi, 0), s)}` : "";
  const cara = d.metode === "proporsional" ? `bobot = realisasi kantor ÷ realisasi semua kantor = ${lengkap(r.realisasi, s)} ÷ ${lengkap(sumR, s)}` : bl + kol;
  const w = paragraf(l, 182, 392, `Metode ${d.metode.replace("_", " ")}: ${cara}.`, 600, 12, { kelas: "mut" });
  const b = label(l, 180, 392 + w.tinggi + 26, [`Bagian gap ${r.nama}`, `${val(n.gap, s)} × ${pct(r.bobot_gap, 3)} ≈ ${lengkap(r.alokasi_gap, s)}`], "pink", "start", 15);
  l.muncul(w.g, 500).tunggu(2500).bunyi("hasil").muncul(b, 500, 6).tunggu(3500);
  if (n.gap < 0) {
    ket("Gap negatif: target nasional di bawah proyeksi, jadi bagian gap mengurangi baseline.", A.pink);
    l.tunggu(3000);
  }
  hapus(l, [...els, [kurung, gap, w.g, b]]);
}

export function babPembulatan(l, c) {
  const { r, d, s, ket } = c, n = d.nasional;
  if (s === "rupiah") return;
  const mentah = n.baseline * r.porsi_dasar + n.gap * r.bobot_gap;
  const total = d.kantor.reduce((t, k) => t + k.target, 0);
  l.bab("Pembulatan");
  ket("Bab 6 · Target berupa orang utuh tanpa pecahan, dan jumlah semua kantor harus tepat sama dengan target nasional.");
  l.tunggu(1500);
  const a = label(l, 180, 175, ["Baseline + bagian gap sebelum dibulatkan", nf(mentah, 2)], "kuning", "start", 15);
  const p = paragraf(l, 182, 245, "Metode sisa terbesar: semua kantor dibulatkan ke bawah dulu. Sisa orang yang belum terbagi diberikan satu per satu ke kantor dengan pecahan paling besar.", 600, 12, { kelas: "mut" });
  const b = label(l, 180, 245 + p.tinggi + 30, ["Target setelah dibulatkan", lengkap(r.target, s)], "hijau", "start", 15);
  const k = label(l, 180, 245 + p.tinggi + 100, [`Jumlah target ${jumlah(d)} kantor`, `${lengkap(total, s)} = target nasional ${lengkap(Math.round(n.target), s)}`], "violet", "start", 15);
  l.muncul(a, 500, 6).tunggu(2000).muncul(p.g, 500).tunggu(3500).muncul(b, 500, 6).tunggu(2000).muncul(k, 500, 6).tunggu(3500);
  l.bersama(...[a, p.g, b, k].map((e) => (x) => x.hilang(e, 300)));
}

export function babTarget(l, c) {
  const { r, d, s, ket } = c, alok = r.alokasi_gap;
  l.bab("Target dan artinya");
  ket(`Bab 7 · Target = baseline + bagian gap, dibanding realisasi ${d.tahun_realisasi} dan ramalan kantor sendiri.`);
  const maks = Math.max(r.realisasi || 0, r.baseline, r.target, r.proyeksi_kantor || 0), k = 250 / maks, dy = 470, xr = 250, xt = 520;
  const bar = (x, v, pair, bawah = 0, alpha = 1) => l.el("rect", { x, y: dy - (bawah + v) * k, width: 120, height: Math.max(v * k, 2),
    rx: 8, fill: `url(#pgV-${pair})`, "fill-opacity": alpha, filter: "url(#pgsh)" });
  const real = bar(xr, r.realisasi || 0, "ungu"), lr = l.el("g");
  l.teks(xr + 60, dy + 22, `Realisasi ${d.tahun_realisasi}`, { uk: 12, kelas: "mut", anchor: "middle" }, lr);
  l.teks(xr + 60, dy + 44, lengkap(r.realisasi || 0, s), { uk: 16, tebal: true, anchor: "middle" }, lr);
  l.bunyi("pop", 0).tumbuh(real, 800, "bawah").muncul(lr, 400);
  const b = bar(xt, alok < 0 ? r.target : r.baseline, "hijau");
  const lb = label(l, xt + 140, dy - (r.baseline * k) / 2 + 5, [`Baseline: ${lengkap(r.baseline, s)}`], "hijau");
  l.bunyi("pop", 2).tumbuh(b, 800, "bawah").muncul(lb, 400);
  const g = bar(xt, Math.abs(alok), "pink", Math.min(r.baseline, r.target), alok < 0 ? 0.35 : 1);
  const lg = label(l, xt + 140, dy - Math.max(r.baseline, r.target) * k + 12, [`Bagian gap: ${alok < 0 ? "−" : "+"}${lengkap(Math.abs(alok), s)}`], "pink");
  l.bunyi("pop", 4).tumbuh(g, 700, "bawah").muncul(lg, 400);
  const lt = l.el("g"), top = dy - Math.max(r.target, r.baseline) * k;
  l.teks(xt + 60, top - 30, `Target ${d.tahun}`, { uk: 12, kelas: "mut", anchor: "middle" }, lt);
  l.teks(xt + 60, top - 10, lengkap(r.target, s), { uk: 19, tebal: true, anchor: "middle" }, lt);
  l.bunyi("hasil").muncul(lt, 400, 6).tunggu(1500);
  const isi = [real, lr, b, lb, g, lg, lt];
  if (r.proyeksi_kantor) {
    const yk = dy - r.proyeksi_kantor * k, ram = l.el("g");
    l.el("path", { d: `M${xr - 20} ${yk}H${xt + 130}`, stroke: A.oranye, "stroke-width": 2.5, "stroke-dasharray": "8 6" }, "", ram);
    l.teks(xr - 28, yk - 4, "ramalan kantor", { uk: 11, warna: A.oranye, anchor: "end" }, ram);
    l.teks(xr - 28, yk + 12, lengkap(r.proyeksi_kantor, s), { uk: 12, tebal: true, warna: A.oranye, anchor: "end" }, ram);
    ket(`Garis oranye: ramalan statistik kantor sendiri. Target ${r.target >= r.proyeksi_kantor ? "di atas" : "di bawah"} ramalan sebesar ${lengkap(Math.abs(r.target - r.proyeksi_kantor), s)}.`);
    l.muncul(ram, 600).tunggu(3000);
    isi.push(ram);
  }
  if (r.realisasi > 0) {
    const naik = r.target / r.realisasi - 1, ya = dy - 40, p = l.el("g");
    l.el("path", { d: `M${xr + 135} ${ya}H${xt - 18}`, stroke: A.violet, "stroke-width": 4, "stroke-linecap": "round" }, "", p);
    l.el("path", { d: `M${xt - 22} ${ya - 8}L${xt - 8} ${ya}L${xt - 22} ${ya + 8}Z`, fill: A.violet }, "", p);
    l.teks((xr + xt + 120) / 2, ya - 30, "perlu tumbuh", { uk: 12, warna: A.violet, anchor: "middle" }, p);
    l.teks((xr + xt + 120) / 2, ya - 10, `${naik >= 0 ? "+" : ""}${pct(naik, 1)}`, { uk: 19, tebal: true, warna: A.violet, anchor: "middle" }, p);
    l.muncul(p, 600).tunggu(1500);
    isi.push(p);
  }
  ket(`Target ${r.nama} = ${lengkap(r.baseline, s)} ${alok >= 0 ? "+" : "−"} ${lengkap(Math.abs(alok), s)} = ${lengkap(r.target, s)}`, A.hijau);
  l.tunggu(4500);
  if (c.mc || d.jakon || d.segmen?.segmen?.length > 1) l.bersama(...isi.map((e) => (x) => x.hilang(e, 300)));
}
