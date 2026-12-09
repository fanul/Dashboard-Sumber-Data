// Bab 3 dan 4 animasi nasional: uji mundur titik demi titik dengan papan selisih di kanan, lalu perbandingan
// selisih rata-rata rumus dengan patokan naive (tahun depan sama dengan tahun ini) pada titik uji yang sama.
import { tube } from "../ui/clay.js";
import { A, dinamis, jalur, label, titik } from "../ui/adegan.js";
import { nf, pct, val } from "../core/fmt.js";
import { KOTAK, PANEL } from "./anim-uji.js";

export function babUjiMundur(l, c) {
  const { d, px, py, ket, th, y, wadah } = c;
  if (!d.bt.length) return;
  l.bab("Uji mundur");
  ket("Bab 3 · Uji mundur: rumus diberi data sampai tahun tertentu saja, melakukan forecasting tahun berikutnya, lalu forecast-nya dicocokkan dengan angka nyata.");
  l.tunggu(1800);
  const pe = d.bt.map((b) => Math.abs(b.prediksi - b.aktual) / b.aktual);
  const n = d.bt.length, top = 150, row = Math.min(24, 270 / n), bx = PANEL + 80, bw = 120;
  const skala = Math.max(...pe, d.mape_maks * 1.3), sx = (v) => bx + (bw * v) / skala;
  const papan = l.el("g");
  l.teks(PANEL, top + 12, "Selisih forecast dari angka nyata", { uk: 12, tebal: true }, papan);
  const bawah = top + 30 + n * row;
  l.el("path", { d: `M${sx(d.mape_maks)} ${top + 24}V${bawah}`, stroke: A.pink, "stroke-width": 1.5, "stroke-dasharray": "4 4" }, "", papan);
  l.teks(sx(d.mape_maks), bawah + 16, `batas ${pct(d.mape_maks, 0)}`, { uk: 10, warna: A.pink, anchor: "middle" }, papan);
  l.muncul(papan, 500);
  const asal = [...new Set(d.bt.map((b) => b.asal))].sort((a, b) => a - b);
  let i = 0;
  const cepat = dinamis(asal.length - 1, 3);
  for (const [k, a] of asal.entries()) {
    const pelan = k === 0, akhir = k === asal.length - 1, kali = pelan ? 1 : 0.6 * cepat;
    const titikA = d.bt.filter((b) => b.asal === a), ia = th.indexOf(a), xl = px(a + 0.5);
    const tutup = l.el("rect", { x: xl, y: KOTAK.y - 4, width: KOTAK.x + KOTAK.w - xl + 4, height: KOTAK.h + 8, class: "pg-tutup" }, "", wadah);
    const kini = l.el("g", {}, "", wadah);
    l.el("path", { d: `M${xl} ${KOTAK.y - 4}V${KOTAK.y + KOTAK.h}`, stroke: A.ungu, "stroke-width": 2, "stroke-dasharray": "5 4" }, "", kini);
    l.teks(xl, KOTAK.y - 10, `data sampai ${a}`, { uk: 11, tebal: true, warna: A.ungu, anchor: "middle" }, kini);
    if (pelan) ket(`Langkah 1: anggap sekarang akhir ${a}. Data sesudah ${a} ditutup, rumus tidak boleh melihatnya.`);
    l.bersama((x) => x.muncul(tutup, 600 * kali), (x) => x.muncul(kini, 600 * kali));
    if (pelan) l.tunggu(2200);
    if (pelan) ket(`Langkah 2: rumus ${d.model} dihitung ulang hanya dengan data ${th[0]}–${a}, lalu melakukan forecasting ${titikA.map((b) => b.asal + b.h).join(" dan ")}.`);
    const ram = [[px(a), py(y[ia])], ...titikA.map((b) => [px(b.asal + b.h), py(b.prediksi)])];
    const ramal = l.el("g", {}, tube(jalur(ram), "pg", "oranye", { w: 3, dash: "7 6" }), wadah);
    ram.slice(1).forEach(([x, yy]) => titik(l, x, yy, "oranye", 5, ramal));
    l.muncul(ramal, 900 * kali, 4);
    if (pelan) l.tunggu(2400);
    if (pelan) ket("Langkah 3: tutup dibuka. Garis merah muda = jarak forecast ke angka nyata, dicatat sebagai batang di sebelah kanan.");
    l.hilang(tutup, 500 * kali);
    const galat = l.el("g", {}, "", wadah), baris = [];
    titikA.forEach((b, j) => {
      const [x, yp] = ram[j + 1], yn = py(b.aktual), e = pe[d.bt.indexOf(b)], yr = top + 30 + i * row;
      l.el("path", { d: `M${x} ${yp}V${yn}`, stroke: A.pink, "stroke-width": 4, "stroke-linecap": "round" }, "", galat);
      if (pelan || akhir) l.teks(x + 8, (yp + yn) / 2 + 4, pct(e, 1), { uk: 11, tebal: true, warna: A.pink }, galat);
      const g = l.el("g", {}, "", papan), ok = e <= d.mape_maks;
      l.teks(PANEL, yr + row * 0.65, `${b.asal}→${b.asal + b.h}`, { uk: Math.min(11, row / 1.6), kelas: "mut" }, g);
      const bar = l.el("rect", { x: bx, y: yr + row * 0.15, width: Math.max(sx(e) - bx, 2), height: row * 0.7, rx: 3,
        fill: `url(#pgL-${ok ? "hijau" : "pink"})` }, "", g);
      l.teks(sx(e) + 4, yr + row * 0.65, pct(e, 1), { uk: Math.min(10, row / 1.7), tebal: true }, g);
      baris.push([g, bar]);
      i += 1;
    });
    l.bersama((x) => x.gambar(galat, 900 * kali), ...baris.map(([g, bar], j) => (x) => x.tunggu(200 * j * kali).tumbuh(bar, 600 * kali)),
      ...baris.map(([g], j) => (x) => x.tunggu(200 * j * kali).muncul(g, 200)));
    if (pelan) {
      l.tunggu(3000);
      ket("Langkah yang sama diulang untuk setiap tahun di masa lalu.");
    } else l.tunggu(600 * cepat);
    l.bersama((x) => x.hilang(ramal, 300 * kali), (x) => x.hilang(galat, 300 * kali), (x) => x.hilang(kini, 300 * kali));
  }
  const mape = d.metrik.mape, lulus = mape <= d.mape_maks, w = lulus ? A.hijau : A.pink;
  const garis = l.el("path", { d: `M${sx(mape)} ${top + 24}V${bawah}`, stroke: A.violet, "stroke-width": 3 }, "", papan);
  const lab = l.teks(sx(mape), bawah + 34, `MAPE ${pct(mape, 1)}`, { uk: 12, tebal: true, warna: A.violet, anchor: "middle" }, papan);
  ket(`Rata-rata semua batang (MAPE) = ${pct(mape, 1)}: rata-rata forecast meleset sebesar itu. Batasnya ${pct(d.mape_maks, 0)}, jadi ${lulus ? "lulus uji ketepatan" : "belum lulus uji ketepatan"}.`, w);
  l.bersama((x) => x.gambar(garis, 900), (x) => x.muncul(lab, 500));
  l.tunggu(4000);
  c.papan = papan;
}

export function babNaive(l, c) {
  const { d, ket } = c;
  const kunci = (b) => `${b.asal}-${b.h}`, nv = new Map(d.bt_naive.map((b) => [kunci(b), Math.abs(b.prediksi - b.aktual)]));
  const pas = d.bt.filter((b) => nv.has(kunci(b)));
  if (!pas.length) return;
  l.bab("Banding patokan");
  ket('Bab 4 · Apakah rumus ini lebih tepat daripada patokan paling sederhana, "tahun depan sama dengan tahun ini" (naive)?');
  c.sembunyikan();
  const ae = pas.reduce((s, b) => s + Math.abs(b.prediksi - b.aktual), 0) / pas.length;
  const an = pas.reduce((s, b) => s + nv.get(kunci(b)), 0) / pas.length;
  const maks = Math.max(ae, an), x0 = 240, lebar = 440, g = l.el("g");
  const bar = (yy, v, nama, pair) => {
    l.teks(x0 - 14, yy + 26, nama, { uk: 14, tebal: true, anchor: "end" }, g);
    const r = l.el("rect", { x: x0, y: yy, width: Math.max((lebar * v) / maks, 3), height: 40, rx: 10, fill: `url(#pgL-${pair})`, filter: "url(#pgsh)" }, "", g);
    const t = l.teks(x0 + (lebar * v) / maks + 10, yy + 26, `rata-rata meleset ± ${val(v, d.satuan)}`, { uk: 13, tebal: true });
    return [r, t];
  };
  l.muncul(g, 1);
  const [r1, t1] = bar(190, an, "Patokan naive", "kuning");
  l.tumbuh(r1, 900).muncul(t1, 300).tunggu(1200);
  if (d.model === "naive") {
    ket("Rumus yang dipakai adalah patokan itu sendiri; rumus lain harus meleset lebih kecil dari ini.");
    l.tunggu(3500).bersama((x) => x.hilang(g, 300), (x) => x.hilang(t1, 300));
    return;
  }
  const [r2, t2] = bar(270, ae, `Rumus ${d.model}`, "ungu");
  l.tumbuh(r2, 900).muncul(t2, 300).tunggu(1000);
  const sq = (f) => Math.sqrt(pas.reduce((s, b) => s + f(b) ** 2, 0) / pas.length);
  const rel = d.metrik.theil_u ?? sq((b) => b.prediksi - b.aktual) / sq((b) => nv.get(kunci(b))), lebih = rel < 1;
  const v = label(l, x0, 380, [`Theil U = ${nf(rel, 2)}`, "meleset rumus dibagi meleset patokan (meleset besar dihitung lebih berat)",
    lebih ? "di bawah 1: rumus lebih tepat daripada patokan" : "1 atau lebih: rumus belum lebih tepat daripada patokan"], lebih ? "hijau" : "pink", "start", 14, 560);
  ket(lebih ? "Lulus syarat kedua: rumus lebih tepat daripada patokan sederhana." : "Belum lulus syarat kedua: rumus tidak lebih tepat daripada patokan sederhana.", lebih ? A.hijau : A.pink);
  l.muncul(v, 500, 6).tunggu(4000);
  l.bersama(...[g, t1, t2, v].map((e) => (x) => x.hilang(e, 300)));
}
