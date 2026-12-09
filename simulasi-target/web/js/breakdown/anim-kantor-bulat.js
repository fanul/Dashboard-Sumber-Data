// Bab 6 animasi kantor: pembulatan sisa terbesar diperagakan dengan angka segmen kantor yang sebenarnya. Nilai pecahan
// tiap kantor per segmen dari baris kantor (segmen_mentah, dari services/bagi_segmen.py), hasil bulatnya dari segmen.
import { A, kartu, paragraf, pas } from "../ui/adegan.js";
import { W } from "../ui/lini.js";
import { nf } from "../core/fmt.js";

const X0 = 90, LB = 780, Y0 = 470, TG = 130;

/** Hitungan sisa terbesar satu segmen untuk kantor yang tidak dikunci: jumlah bulat bawah, sisa, urutan pecahan. */
function hitung(d, kode) {
  const isi = d.kantor.filter((k) => !k.dikunci && k.segmen_mentah && k.target !== undefined)
    .map((k) => ({ kode: k.kode, v: k.segmen_mentah[kode] ?? 0, t: k.segmen?.[kode] ?? 0 }));
  const bawah = isi.reduce((t, x) => t + Math.floor(x.v), 0), total = isi.reduce((t, x) => t + x.t, 0);
  isi.forEach((x) => (x.p = x.v - Math.floor(x.v)));
  const urut = [...isi].sort((a, b) => b.p - a.p);
  return { isi, urut, bawah, total, sisa: total - bawah };
}

const selisih = (d) => `${d < 0 ? "−" : "+"}${nf(Math.abs(d), 2)}`;

/** Angka besar dengan bagian koma disorot, lalu terbelah menjadi bagian bulat (pasti) dan bagian koma (antre). */
function angkaBesar(l, v, utama) {
  const cx = 500, y = 300, bulat = Math.floor(v), teks = nf(v, 2), koma = teks.slice(nf(bulat).length);
  const g = l.el("g", { "data-pop": 1 }), ti = l.teks(cx, y, nf(bulat), { uk: 54, tebal: true, anchor: "end" }, g);
  const tk = l.teks(cx, y, koma, { uk: 54, tebal: true, warna: A.pink, anchor: "start" }, g), b = tk.getBBox();
  l.el("rect", { x: b.x - 4, y: b.y + b.height * 0.5, width: b.width + 8, height: b.height * 0.45, rx: 4, fill: A.pink, "fill-opacity": 0.28, "data-sorot": 1 }, "", g);
  const a = l.teks(cx - 110, y + 44, "bagian bulat: pasti didapat", { uk: 14, tebal: true, warna: A.ungu, anchor: "end" });
  const k = l.teks(cx + 110, y + 44, "bagian koma: belum pasti", { uk: 14, tebal: true, warna: A.pink });
  const lg = l.el("g");
  [[cx - 100, "ungu"], [cx + 100, "pink"]].forEach(([x, p]) => l.el("path", { d: `M${x} ${y + 12}v18`, stroke: A[p], "stroke-width": 2.5, "stroke-linecap": "round" }, "", lg));
  return { g, ti, tk, a, k, lg, bulat, utama };
}

/** Tiga ubin angka berbeda warna: yang pasti, sisa yang harus dibagi, dan jumlah kantor penerima. */
function ubin(l, h, utama) {
  const isi = [[nf(h.bawah), `orang pasti (${nf(h.isi.length)} kantor, bulat bawah)`, "ungu"],
    [nf(h.sisa), `sisa: ${nf(h.total)} − ${nf(h.bawah)}`, "kuning"],
    [`${nf(h.sisa)} kantor`, "dapat +1, koma terbesar dulu", "hijau"]];
  return isi.map(([n, ket, p], i) => {
    const g = l.el("g", { "data-pop": 1 }), x = 60 + i * 290;
    kartu(l, p, g, 16).ukur(x, 150, 270, 76);
    l.el("circle", { cx: x + 26, cy: 176, r: 14, fill: A[p] }, "", g);
    l.teks(x + 26, 181, String(i + 1), { uk: 14, tebal: true, warna: "#ffffff", anchor: "middle" }, g);
    l.teks(x + 50, 183, n, { uk: 24, tebal: true, warna: A[p] }, g);
    pas(l.teks(x + 16, 208, ket, { uk: 11, kelas: "mut" }, g), 240);
    return g;
  });
}

export function babPembulatan(l, c) {
  const { r, d, s, ket } = c, sg = (d.segmen?.segmen || []).map((b) => b.kode).filter((k) => r.segmen_mentah?.[k] !== undefined);
  if (s === "rupiah" || !sg.length || r.dikunci) return;
  const utama = sg.reduce((a, b) => ((r.segmen_mentah[b] ?? 0) > (r.segmen_mentah[a] ?? 0) ? b : a));
  const h = hitung(d, utama), saya = h.urut.findIndex((x) => x.kode === r.kode), dapat = saya < h.sisa;
  const v = r.segmen_mentah[utama], p = h.urut[saya].p, hasil = r.segmen[utama], delta = hasil - v;
  l.bab("Pembulatan", true);
  ket(`Bab 6 · Target ${utama} ${r.nama} sebelum dibulatkan ${nf(v, 2)} orang. Orang tidak bisa pecahan, jadi harus dibulatkan.`);
  const an = angkaBesar(l, v, utama);
  l.bunyi("pop", 2).muncul(an.g, 600, 10).tunggu(2200);
  ket(`Bagian bulat ${nf(an.bulat)} sudah pasti. Bagian koma ${nf(p, 2)} dikumpulkan dari semua kantor lalu dibagi lagi.`);
  l.bunyi("garis").bersama((q) => q.gerak(an.ti, 700, "translate(0px, 0px)", "translate(-110px, 0px)", "cubic-bezier(.45,0,.2,1)"),
    (q) => q.gerak(an.tk, 700, "translate(0px, 0px)", "translate(110px, 0px)", "cubic-bezier(.45,0,.2,1)"), (q) => q.tunggu(500).muncul(an.lg, 300),
    (q) => q.tunggu(600).muncul(an.a, 350, 6).muncul(an.k, 350, 6));
  l.tunggu(3200).bersama(...[an.g, an.a, an.k, an.lg].map((e) => (q) => q.hilang(e, 300)));
  const tiles = ubin(l, h, utama);
  ket(`Hal yang sama dilakukan untuk ${nf(h.isi.length)} kantor sekaligus. Semua angka koma dijumlahkan: ${nf(h.isi.reduce((t, x) => t + x.p, 0), 2)}, pas ${nf(h.sisa)} orang utuh.`);
  tiles.forEach((g, i) => l.bunyi("pop", i * 2).muncul(g, 450, 8).tunggu(2400));
  ket(`Setiap batang = satu kantor, tingginya angka koma target ${utama}. Diurutkan dari yang terbesar.`);
  const sumbu = l.el("g");
  l.el("path", { d: `M${X0} ${Y0}H${X0 + LB}`, class: "pg-ax" }, "", sumbu);
  l.teks(X0 - 8, Y0 - TG + 4, "0,99", { uk: 10, kelas: "mut", anchor: "end" }, sumbu);
  l.teks(X0 - 8, Y0 + 4, "0,00", { uk: 10, kelas: "mut", anchor: "end" }, sumbu);
  l.teks(X0 + LB, Y0 + 20, "kantor, dari koma terbesar ke terkecil", { uk: 10, kelas: "mut", anchor: "end" }, sumbu);
  l.muncul(sumbu, 300);
  const bw = LB / h.urut.length, kel = [l.el("g"), l.el("g")];
  h.urut.forEach((x, i) => {
    const naik = i < h.sisa, ini = x.kode === r.kode;
    l.el("rect", { x: X0 + i * bw + bw * 0.15, y: Y0 - x.p * TG, width: Math.max(bw * 0.7, 1.5), height: Math.max(x.p * TG, 1), rx: Math.min(bw * 0.3, 3),
      fill: ini ? A.pink : `url(#pgV-${naik ? "hijau" : "ungu"})`, "fill-opacity": ini || naik ? 1 : 0.4 }, "", kel[naik ? 0 : 1]);
  });
  l.bunyi("garis").tumbuh(kel[0], 900, "bawah").tumbuh(kel[1], 900, "bawah").tunggu(800);
  const xb = X0 + h.sisa * bw, batas = l.el("g");
  l.el("path", { d: `M${xb} ${Y0 - TG - 18}V${Y0 + 6}`, stroke: A.oranye, "stroke-width": 2.5, "stroke-dasharray": "6 5" }, "", batas);
  l.teks(Math.min(xb, X0 + LB - 8) - 8, Y0 - TG - 24, `${nf(h.sisa)} kantor dapat +1 orang`, { uk: 12, tebal: true, warna: A.hijau, anchor: "end" }, batas);
  l.teks(Math.min(xb, X0 + LB - 8) + 8, Y0 - TG - 24, "sisanya dibulatkan ke bawah", { uk: 12, tebal: true, warna: A.ungu }, batas);
  ket(`Garis oranye: kantor ke-${nf(h.sisa)} dalam urutan. Di kiri garis dapat tambahan satu orang.`);
  l.gambar(batas, 700).tunggu(3000);
  const xs = X0 + saya * bw + bw / 2, ys = Y0 - p * TG, tanda = l.el("g");
  l.el("circle", { cx: xs, cy: ys - 7, r: 5, fill: A.pink }, "", tanda);
  const bx = Math.min(Math.max(xb + 24, 120), W - 330), by = 352;
  l.el("path", { d: `M${bx} ${by + 22}L${xs} ${ys - 12}`, stroke: A.pink, "stroke-width": 2, "stroke-dasharray": "4 4" }, "", tanda);
  const tk = l.el("g", { "data-pop": 1 });
  kartu(l, dapat ? "hijau" : "pink", tk, 14).ukur(bx, by, 300, 62);
  l.teks(bx + 14, by + 24, `${r.nama}: koma ${nf(p, 2)}, urutan ke-${nf(saya + 1)}`, { uk: 13, tebal: true }, tk);
  l.teks(bx + 14, by + 48, dapat ? `${nf(Math.floor(v))} + 1 = ${nf(hasil)}  ` : `tetap ${nf(hasil)}  `, { uk: 14, tebal: true }, tk);
  l.teks(bx + 286, by + 48, `${selisih(delta)} orang`, { uk: 14, tebal: true, warna: dapat ? A.hijau : A.pink, anchor: "end" }, tk);
  ket(dapat ? `${r.nama} masuk ${nf(h.sisa)} besar: koma ${nf(p, 2)} dinaikkan jadi 1, target ${utama} naik ${nf(delta, 2)} orang.`
    : `${r.nama} di luar ${nf(h.sisa)} besar: koma ${nf(p, 2)} dibuang, target ${utama} turun ${nf(-delta, 2)} orang.`, A[dapat ? "hijau" : "pink"]);
  l.bunyi(dapat ? "lulus" : "tik").gambar(tanda, 500).muncul(tk, 450, 6).tunggu(4800);
  l.bersama(...[...tiles, sumbu, ...kel, batas, tanda, tk].map((e) => (x) => x.hilang(e, 300)));
  tabel(l, c, sg);
}

/** Ringkasan semua segmen kantor ini: sebelum, bulat bawah, dapat sisa atau tidak, hasil, dan koma yang hilang atau bertambah. */
function tabel(l, c, sg) {
  const { r, d, ket } = c, g = l.el("g", { "data-pop": 1 }), y0 = 160, tinggi = 40 + (sg.length + 1) * 30;
  kartu(l, "violet", g, 14).ukur(110, y0, 740, tinggi);
  const kol = [135, 290, 420, 510, 620, 825];
  ["Segmen", "Sebelum", "Bulat bawah", "Sisa", "Target", "Koma hilang atau tambah"].forEach((t, i) => l.teks(kol[i], y0 + 30, t, { uk: 12, tebal: true, kelas: "mut", anchor: i ? "end" : "start" }, g));
  let a = 0, b = 0;
  sg.forEach((k, j) => {
    const v = r.segmen_mentah[k], t = r.segmen[k], y = y0 + 62 + j * 30, plus = t - Math.floor(v), dl = t - v;
    a += v; b += t;
    [k, nf(v, 2), nf(Math.floor(v)), plus > 0 ? `+${plus}` : "0", nf(t), Math.abs(dl) < 0.005 ? "0,00" : selisih(dl)].forEach((x, i) =>
      l.teks(kol[i], y, x, { uk: 13, tebal: i === 0 || i === 4, warna: i === 3 && plus > 0 ? A.hijau : i === 5 && Math.abs(dl) >= 0.005 ? (dl > 0 ? A.hijau : A.pink) : undefined, anchor: i ? "end" : "start" }, g));
  });
  const yj = y0 + 62 + sg.length * 30;
  l.el("path", { d: `M130 ${yj - 20}H830`, stroke: A.violet, "stroke-opacity": 0.4 }, "", g);
  [`Jumlah`, nf(a, 2), "", "", nf(b), selisih(b - a)].forEach((x, i) => l.teks(kol[i], yj, x, { uk: 13, tebal: true, anchor: i ? "end" : "start" }, g));
  ket(`Hal yang sama terjadi di setiap segmen. Koma yang dibuang jadi minus, koma yang dinaikkan jadi plus. Target ${r.nama} = jumlah target segmennya.`);
  l.bunyi("pop", 3).muncul(g, 500, 6).tunggu(3000);
  const total = d.kantor.reduce((t, k) => t + k.target, 0);
  const p = paragraf(l, 112, y0 + tinggi + 34, `Pembulatan menggeser target paling banyak satu orang per segmen (di sini ${b >= a ? "naik" : "turun"} ${nf(Math.abs(b - a), 2)} orang secara total). ` +
    `Di seluruh kantor, koma yang naik dan koma yang turun saling menutup, jadi jumlah target semua kantor ${nf(total)} tepat sama dengan target nasional ${nf(Math.round(d.nasional.target))}.`, 740, 12, { kelas: "mut" });
  l.muncul(p.g, 500).tunggu(5200);
  l.bersama(...[g, p.g].map((e) => (x) => x.hilang(e, 300)));
}
