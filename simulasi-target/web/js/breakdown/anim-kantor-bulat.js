// Bab 6 animasi kantor: pembulatan sisa terbesar diperagakan dengan angka segmen kantor yang sebenarnya. Nilai pecahan
// tiap kantor per segmen dari baris kantor (segmen_mentah, dari services/bagi_segmen.py), hasil bulatnya dari segmen.
import { A, kartu, label, paragraf } from "../ui/adegan.js";
import { nf } from "../core/fmt.js";

const X0 = 110, LB = 760, Y0 = 470, TG = 120;

/** Hitungan sisa terbesar satu segmen untuk kantor yang tidak dikunci: jumlah bulat bawah, sisa, urutan pecahan. */
function hitung(d, kode) {
  const isi = d.kantor.filter((k) => !k.dikunci && k.segmen_mentah && k.target !== undefined)
    .map((k) => ({ kode: k.kode, v: k.segmen_mentah[kode] ?? 0, t: k.segmen?.[kode] ?? 0 }));
  const bawah = isi.reduce((t, x) => t + Math.floor(x.v), 0), total = isi.reduce((t, x) => t + x.t, 0);
  isi.forEach((x) => (x.p = x.v - Math.floor(x.v)));
  const urut = [...isi].sort((a, b) => b.p - a.p);
  return { isi, urut, bawah, total, sisa: total - bawah };
}

export function babPembulatan(l, c) {
  const { r, d, s, ket } = c, sg = (d.segmen?.segmen || []).map((b) => b.kode).filter((k) => r.segmen_mentah?.[k] !== undefined);
  if (s === "rupiah" || !sg.length || r.dikunci) return;
  const utama = sg.reduce((a, b) => ((r.segmen_mentah[b] ?? 0) > (r.segmen_mentah[a] ?? 0) ? b : a));
  const h = hitung(d, utama), saya = h.urut.findIndex((x) => x.kode === r.kode), dapat = saya < h.sisa;
  const v = r.segmen_mentah[utama];
  l.bab("Pembulatan", true);
  ket(`Bab 6 · Target ${utama} ${r.nama} sebelum dibulatkan ${nf(v, 2)} orang. Orang tidak bisa pecahan, jadi harus dibulatkan.`);
  l.tunggu(2000);
  const langkah = [
    [`1. Bulatkan ke bawah ${h.isi.length} kantor`, `jumlahnya ${nf(h.bawah)} orang`, "ungu"],
    [`2. Sisa yang belum terbagi`, `target ${utama} ${nf(h.total)} − ${nf(h.bawah)} = ${nf(h.sisa)} orang`, "kuning"],
    [`3. Sisa dibagi satu-satu`, `ke ${nf(h.sisa)} kantor dengan angka di belakang koma terbesar`, "hijau"],
  ].map(([a, b, p], i) => label(l, 110, 148 + i * 52, [a, b], p, "start", 12));
  langkah.forEach((g, i) => l.bunyi("pop", i * 2).muncul(g, 400, 6).tunggu(2600));
  ket(`Setiap batang = satu kantor, tingginya angka di belakang koma target ${utama}. Diurutkan dari yang terbesar.`);
  const sumbu = l.el("g");
  l.el("path", { d: `M${X0} ${Y0}H${X0 + LB}`, class: "pg-ax" }, "", sumbu);
  l.teks(X0 - 8, Y0 - TG + 4, "0,99", { uk: 10, kelas: "mut", anchor: "end" }, sumbu);
  l.teks(X0 - 8, Y0 + 4, "0,00", { uk: 10, kelas: "mut", anchor: "end" }, sumbu);
  l.muncul(sumbu, 300);
  const bw = LB / h.urut.length, kel = [l.el("g"), l.el("g")];
  h.urut.forEach((x, i) => {
    const naik = i < h.sisa, ini = x.kode === r.kode;
    l.el("rect", { x: X0 + i * bw + bw * 0.15, y: Y0 - x.p * TG, width: Math.max(bw * 0.7, 1.5), height: Math.max(x.p * TG, 1), rx: Math.min(bw * 0.3, 3),
      fill: ini ? A.pink : naik ? A.hijau : A.ungu, "fill-opacity": ini || naik ? 1 : 0.35 }, "", kel[naik ? 0 : 1]);
  });
  l.bunyi("garis").tumbuh(kel[0], 900, "bawah").tumbuh(kel[1], 900, "bawah").tunggu(800);
  const xb = X0 + h.sisa * bw, batas = l.el("g");
  l.el("path", { d: `M${xb} ${Y0 - TG - 20}V${Y0 + 6}`, stroke: A.oranye, "stroke-width": 2.5, "stroke-dasharray": "6 5" }, "", batas);
  l.teks(xb - 8, Y0 - TG - 26, `${nf(h.sisa)} kantor dapat +1 orang`, { uk: 12, tebal: true, warna: A.hijau, anchor: "end" }, batas);
  l.teks(xb + 8, Y0 - TG - 26, "sisanya tetap dibulatkan ke bawah", { uk: 12, tebal: true, warna: A.ungu }, batas);
  ket(`Garis oranye: kantor ke-${nf(h.sisa)} dalam urutan. Di kiri garis dapat tambahan satu orang.`);
  l.gambar(batas, 700).tunggu(3000);
  const xs = X0 + saya * bw + bw / 2, ys = Y0 - h.urut[saya].p * TG, tanda = l.el("g");
  l.el("path", { d: `M${xs} ${Y0 + 4}L${xs - 7} ${Y0 + 16}H${xs + 7}Z`, fill: A.pink }, "", tanda);
  l.el("circle", { cx: xs, cy: ys - 7, r: 4.5, fill: A.pink }, "", tanda);
  const tk = label(l, Math.min(Math.max(xs, 260), 700), Y0 + 40, [`${r.nama}: koma ${nf(h.urut[saya].p, 2)}, urutan ke-${nf(saya + 1)}`,
    dapat ? `${nf(Math.floor(v))} + 1 = ${nf(r.segmen[utama])} orang` : `tetap ${nf(r.segmen[utama])} orang`], "pink", "middle", 12);
  ket(dapat ? `${r.nama} masuk ${nf(h.sisa)} besar, jadi mendapat satu orang dari sisa.` : `${r.nama} di luar ${nf(h.sisa)} besar, jadi tetap dibulatkan ke bawah.`, A.pink);
  l.bunyi(dapat ? "lulus" : "tik").gambar(tanda, 500).muncul(tk, 400, 6).tunggu(4500);
  l.bersama(...[...langkah, sumbu, ...kel, batas, tanda, tk].map((e) => (x) => x.hilang(e, 300)));
  tabel(l, c, sg);
}

/** Ringkasan semua segmen kantor ini: sebelum, dibulatkan ke bawah, dapat sisa atau tidak, hasil. */
function tabel(l, c, sg) {
  const { r, d, ket } = c, g = l.el("g"), y0 = 160, tinggi = 40 + (sg.length + 1) * 30;
  kartu(l, "violet", g, 14).ukur(150, y0, 640, tinggi);
  const kol = [175, 330, 470, 610, 765];
  ["Segmen", "Sebelum", "Bulat bawah", "Sisa", "Target"].forEach((t, i) => l.teks(kol[i], y0 + 30, t, { uk: 12, tebal: true, kelas: "mut", anchor: i ? "end" : "start" }, g));
  let a = 0, b = 0;
  sg.forEach((k, j) => {
    const v = r.segmen_mentah[k], t = r.segmen[k], y = y0 + 62 + j * 30, plus = t - Math.floor(v);
    a += v; b += t;
    [k, nf(v, 2), nf(Math.floor(v)), plus > 0 ? `+${plus}` : "0", nf(t)].forEach((x, i) =>
      l.teks(kol[i], y, x, { uk: 13, tebal: i === 0 || i === 4, warna: i === 3 && plus > 0 ? A.hijau : undefined, anchor: i ? "end" : "start" }, g));
  });
  const yj = y0 + 62 + sg.length * 30;
  l.el("path", { d: `M170 ${yj - 20}H770`, stroke: A.violet, "stroke-opacity": 0.4 }, "", g);
  [`Jumlah`, nf(a, 2), "", "", nf(b)].forEach((x, i) => l.teks(kol[i], yj, x, { uk: 13, tebal: true, anchor: i ? "end" : "start" }, g));
  ket(`Hal yang sama terjadi di setiap segmen. Target ${r.nama} = jumlah target segmennya.`);
  l.bunyi("pop", 3).muncul(g, 500, 6).tunggu(2500);
  const total = d.kantor.reduce((t, k) => t + k.target, 0);
  const p = paragraf(l, 152, y0 + tinggi + 34, `Pembulatan menggeser target paling banyak satu orang per segmen (di sini ${b >= a ? "naik" : "turun"} ${nf(Math.abs(b - a), 2)} orang). ` +
    `Jumlah target semua kantor ${nf(total)} tepat sama dengan target nasional ${nf(Math.round(d.nasional.target))}.`, 640, 12, { kelas: "mut" });
  l.muncul(p.g, 500).tunggu(5000);
  l.bersama(...[g, p.g].map((e) => (x) => x.hilang(e, 300)));
}
