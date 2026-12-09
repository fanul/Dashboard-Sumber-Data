// Bab 3 bagian uji dasar baseline: tiga cara membagi proyeksi nasional ke kantor dibuktikan dengan backtest. Kantor yang
// diklik dipakai sebagai contoh: perkiraan tiap cara dibanding realisasinya, lalu deviasi-error (WAPE) semua kantor.
// Angka dari /api/uji-kantor (services/ilustrasi.py dasar) dan d.uji_dasar (services/mint.py uji).
import { A, dinamis, label, paragraf } from "../ui/adegan.js";
import { nf, pct, val } from "../core/fmt.js";

const NAMA = { porsi: "Porsi realisasi", tren: "Porsi tren", mint: "Rekonsiliasi MinT" };
const CARA = { porsi: "bagian kantor di realisasi tahun lalu", tren: "bagian forecast kantor di jumlah forecast", mint: "forecast kantor, kanwil, nasional digabung" };
const WARNA = { porsi: "ungu", tren: "biru", mint: "cyan" };

export function pilihDasar(l, c) {
  const { d, r, s, ket, u } = c, ud = d.uji_dasar, x = u?.dasar;
  if (d.dasar_pilihan !== "uji" || !ud?.asal?.length || !x) return;
  const urut = Object.keys(NAMA).filter((m) => x.cara[m]), X0 = 300, LB = 440;
  const maks = Math.max(x.aktual, ...urut.map((m) => x.cara[m].perkiraan)) * 1.04, px = (v) => X0 + (LB * v) / maks;
  ket(`Bab 3 · Proyeksi nasional bisa dibagi ke kantor dengan ${urut.length} cara. Cara yang dipakai dipilih lewat uji mundur.`);
  l.tunggu(1800);
  ket(`Uji mundur ${x.uji}: realisasi ${x.uji} semua kantor (${val(x.total, s)}) dibagi memakai porsi dari data sampai ${x.asal}, lalu hasilnya dicocokkan dengan realisasi ${r.nama}.`);
  const garis = l.el("g");
  l.el("path", { d: `M${px(x.aktual)} 148V${160 + urut.length * 78}`, stroke: A.hijau, "stroke-width": 3, "stroke-dasharray": "7 5" }, "", garis);
  l.teks(px(x.aktual), 142, `realisasi ${x.uji}: ${nf(x.aktual)}`, { uk: 12, tebal: true, warna: A.hijau, anchor: "middle" }, garis);
  l.bunyi("garis").gambar(garis, 700).tunggu(1200);
  const isi = [garis];
  urut.forEach((m, i) => {
    const v = x.cara[m], y = 160 + i * 78, g = l.el("g");
    l.teks(X0 - 14, y + 18, NAMA[m], { uk: 13, tebal: true, anchor: "end" }, g);
    l.teks(X0 - 14, y + 36, `porsi ${pct(v.porsi, 3)}`, { uk: 10, kelas: "mut", anchor: "end" }, g);
    const b = l.el("rect", { x: X0, y, width: Math.max(px(v.perkiraan) - X0, 3), height: 26, rx: 9, fill: `url(#pgL-${WARNA[m]})`, filter: "url(#pgsh)" });
    const e = l.el("g");
    l.el("path", { d: `M${px(v.perkiraan)} ${y + 34}H${px(x.aktual)}`, stroke: A.pink, "stroke-width": 4, "stroke-linecap": "round" }, "", e);
    l.teks(Math.max(px(v.perkiraan), px(x.aktual)) + 10, y + 18, `perkiraan ${nf(v.perkiraan)}`, { uk: 11, tebal: true }, e);
    l.teks(Math.max(px(v.perkiraan), px(x.aktual)) + 10, y + 36, `selisih ${nf(v.selisih)}`, { uk: 11, tebal: true, warna: A.pink }, e);
    if (i === 0) ket(`${NAMA[m]}: ${CARA[m]}. ${pct(v.porsi, 3)} × ${val(x.total, s)} = ${nf(v.perkiraan)}, meleset ${nf(v.selisih)} dari realisasi.`);
    else ket(`${NAMA[m]}: ${CARA[m]}. Perkiraannya ${nf(v.perkiraan)}, meleset ${nf(v.selisih)}.`);
    l.bunyi("pop", i * 2).muncul(g, 300).tumbuh(b, 700).gambar(e, 500).tunggu(i === 0 ? 3500 : 2600 * dinamis(urut.length - 1, 2));
    isi.push(g, b, e);
  });
  const t = urut[0], w = x.cara[t], yb = 175 + urut.length * 78;
  const p = paragraf(l, 62, yb, `Selisih satu kantor saja belum cukup. Selisih ${r.nama} dijumlah dengan selisih semua kantor lain, lalu dibagi jumlah realisasi (WAPE). ` +
    `Contoh ${NAMA[t].toLowerCase()} di ${x.uji}: ${val(w.jumlah_selisih, s)} ÷ ${val(x.total, s)} = ${pct(w.wape, 1)}.`, 820, 12);
  ket("Dari selisih satu kantor ke selisih semua kantor.");
  l.muncul(p.g, 500).tunggu(5000);
  const kartu = urut.map((m, i) => label(l, 62 + i * 290, yb + p.tinggi + 34, [NAMA[m], `rata-rata selisih ${ud.asal.join(" dan ")}: ${pct(ud.wape[m], 1)}`],
    m === ud.terbaik ? "hijau" : "kuning", "start", 13));
  kartu.forEach((k, i) => l.bunyi("pop", i + 3).muncul(k, 400, 6).tunggu(500));
  ket(`Intinya: dipakai ${NAMA[ud.terbaik].toLowerCase()} karena rata-rata selisihnya paling kecil. Semua kantor memakai cara yang sama, yaitu cara yang paling tepat untuk semua kantor bersama-sama.`, A.hijau);
  l.bunyi("lulus").tunggu(5500);
  l.bersama(...[...isi, p.g, ...kartu].map((e) => (q) => q.hilang(e, 300)));
}
