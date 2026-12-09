// Bab animasi kantor: peserta masuk dan keluar seperti air di ember (bertambah dan berkurang). Air terjun (waterfall)
// aktif tahun lalu + peserta baru − peserta keluar = aktif tahun ini, lalu versi target: berapa peserta baru yang perlu,
// dan seberapa besar pengaruh menekan laju keluar. Angka dari /api/uji-kantor peserta (services/peserta.py).
import { caraTeks } from "../core/cara-komponen.js";
import { A, label, paragraf } from "../ui/adegan.js";
import { nf, pct, val } from "../core/fmt.js";

const Y0 = 450, TG = 250, LB = 120;

/** Batang air terjun: daftar [nama, nilai, jenis] dengan jenis "dasar" (dari nol), "tambah", "kurang". */
function airTerjun(l, baris, maks, s, x0 = 150, jarak = 175) {
  const k = TG / maks, isi = [];
  let atas = 0;
  baris.forEach(([nama, v, jenis], i) => {
    const x = x0 + i * jarak, g = l.el("g");
    const bawah = jenis === "dasar" ? 0 : jenis === "tambah" ? atas : atas - v, puncak = jenis === "kurang" ? atas : bawah + v;
    const pair = jenis === "tambah" ? "hijau" : jenis === "kurang" ? "pink" : "ungu";
    l.el("rect", { x, y: Y0 - puncak * k, width: LB, height: Math.max((puncak - bawah) * k, 2), rx: 10, fill: `url(#pgV-${pair})`, filter: "url(#pgsh)" }, "", g);
    l.teks(x + LB / 2, Y0 - puncak * k - 10, `${jenis === "tambah" ? "+" : jenis === "kurang" ? "−" : ""}${val(v, s)}`, { uk: 14, tebal: true, warna: A[pair], anchor: "middle" }, g);
    l.teks(x + LB / 2, Y0 + 22, nama, { uk: 12, tebal: true, anchor: "middle" }, g);
    if (i) l.el("path", { d: `M${x - jarak + LB} ${Y0 - atas * k}H${x}`, stroke: A.ungu, "stroke-dasharray": "4 4", "stroke-opacity": 0.6 }, "", g);
    atas = jenis === "dasar" ? v : jenis === "tambah" ? atas + v : atas - v;
    isi.push(g);
  });
  return isi;
}

export function babArus(l, c) {
  const { r, s, ket, u } = c, p = u?.peserta;
  if (!p) return;
  const h = p.riwayat, n = h.tahun.length - 1, th = h.tahun[n], lalu = h.aktif[n] - h.baru[n] + h.keluar[n];
  l.bab("Peserta masuk dan keluar");
  ket(`Bab 13 · Peserta ${r.nama} seperti air di ember: bertambah dari peserta baru, berkurang karena peserta keluar.`);
  l.tunggu(1800);
  const maks = Math.max(lalu + h.baru[n], (p.target || 0) / (1 - p.proyeksi.laju) || 0) * 1.05;
  const a = airTerjun(l, [[`Aktif ${th - 1}`, lalu, "dasar"], [`Baru ${th}`, h.baru[n], "tambah"], [`Keluar ${th}`, h.keluar[n], "kurang"], [`Aktif ${th}`, h.aktif[n], "dasar"]], maks, s);
  a.forEach((g, i) => l.bunyi("pop", i * 2).muncul(g, 400, 8).tunggu(1300));
  ket(`Laju keluar ${pct(h.laju[n], 1)}: dari 100 orang yang pernah aktif di ${th}, sekitar ${nf(h.laju[n] * 100, 0)} keluar sebelum Desember.`, A.pink);
  l.tunggu(4500);
  const seg = [...p.segmen].sort((x, y) => y.laju - x.laju)[0];
  if (seg && p.segmen.length > 1) {
    ket(`Laju keluar tertinggi: segmen ${seg.kode}, ${pct(seg.laju, 1)}${seg.laju_lalu != null ? ` (tahun lalu ${pct(seg.laju_lalu, 1)})` : ""}.`, A.pink);
    l.tunggu(3500);
  }
  l.bersama(...a.map((e) => (q) => q.hilang(e, 300)));
  if (!p.perlu || p.perlu.baru_perlu == null) return;
  const t = p.tahun, b = p.perlu.baru_perlu, kel = (h.aktif[n] + b) * p.proyeksi.laju;
  ket(`Supaya akhir ${t} mencapai target ${val(p.target, s)}, bila laju keluar ${pct(p.proyeksi.laju, 1)} sesuai proyeksinya:`);
  const b2 = airTerjun(l, [[`Aktif ${th}`, h.aktif[n], "dasar"], [`Baru perlu ${t}`, b, "tambah"], [`Keluar ${t}`, kel, "kurang"], [`Target ${t}`, p.target, "dasar"]], maks, s);
  b2.forEach((g, i) => l.bunyi("pop", i * 2 + 1).muncul(g, 400, 8).tunggu(1300));
  const kali = p.perlu.kali_baru_kini, pair = kali <= 1.1 ? "hijau" : kali <= 1.5 ? "kuning" : "pink";
  const k1 = label(l, 90, 150, [`Peserta baru perlu ${val(b, s)}`, `${nf(kali, 2)} kali peserta baru ${th} (${val(h.baru[n], s)})`, `tertinggi selama ini ${val(p.baru_tertinggi, s)}`], pair, "start", 14);
  l.bunyi(kali <= 1.1 ? "lulus" : "tik").muncul(k1, 450, 8).tunggu(4000);
  const k2 = label(l, 520, 150, ["Atau tahan peserta lama", `laju keluar turun 1 poin = +${val(p.perlu.tuas_1poin, s)} aktif`], "violet", "start", 14);
  ket("Intinya ada dua cara: menambah peserta baru, atau menahan peserta lama supaya tidak keluar.", A.violet);
  l.bunyi("pop", 5).muncul(k2, 450, 8).tunggu(4000);
  l.bersama(...[...b2, k1, k2].map((e) => (q) => q.hilang(e, 300)));
  const pr = p.proyeksi, m = c.r.proyeksi_kantor;
  const p3 = paragraf(l, 92, 170, `Dengan ${caraTeks(pr.cara)} (cara yang paling tepat pada uji mundur), peserta baru ${val(pr.baru, s)} dan laju keluar ${pct(pr.laju, 1)}: akhir ${t} ${r.nama} sekitar ${val(pr.aktif, s)}` +
    `${m ? `; forecast statistik kantor ${val(m, s)}` : ""}. Cara arus peserta ini diuji mundur pada ${p.uji.n} pasang tahun: rata-rata meleset ${pct(p.uji.mape, 1)}, patokan naive ${pct(p.uji.mape_naive, 1)}. ` +
    "Datanya baru mulai 2022, jadi cara ini dipakai sebagai pembanding, belum menggantikan model kantor.", 780, 13);
  ket("Pembanding dari sisi arus peserta.");
  l.muncul(p3.g, 500).tunggu(7000).hilang(p3.g, 300);
}
