// Bab animasi kanwil: analisa cabang lima lapis (kerangka ALCT dari chat Gemini). Lima lapis dan data yang ada, kenaikan yang
// dituntut dibanding yang nyata, jumlah kantor per lapis terikat, lalu satu kantor sebagai contoh. Angka dari /api/analisa-layer.
import { A, kartu, paragraf, pas } from "../ui/adegan.js";
import { nf, pct, short } from "../core/fmt.js";
import { batang, grup, sembunyi, tampil } from "./anim-kanwil-alat.js";
import { WARNA, peluang } from "./panel-layer.js";

const LAPIS = [["L1", "Demografi dan makro", true], ["L2", "Regulasi dan penegakan", false], ["L3", "Kanal dan sistem", false], ["L4", "Literasi dan bayar", false], ["L5", "Aktif dan retensi", true]];
const URUT = ["L5", "L34", "L1", "OK", "DATA"];

export function babLayer(l, c, no) {
  const { layer: d, ket } = c;
  if (!d?.kantor?.length) return;
  const th = String(d.tahun_realisasi), bpu = d.nasional.BPU, pu = d.nasional.PU;
  l.bab("Analisa lima lapis", true);
  ket(`Bab ${no} · Hasil nyata dibatasi lapis terlemah, bukan rata-rata. Dari lima lapis, hanya dua yang punya data per kantor.`);
  const f = l.el("g", { "data-pop": 1 });
  LAPIS.forEach(([k, nm, ok], i) => {
    const x = 60 + i * 178;
    if (ok) kartu(l, i ? "hijau" : "biru", f, 14).ukur(x, 170, 166, 130);
    else l.el("rect", { x, y: 170, width: 166, height: 130, rx: 14, fill: "none", stroke: A.kuning, "stroke-width": 2, "stroke-dasharray": "6 6" }, "", f);
    l.teks(x + 16, 206, k, { uk: 20, tebal: true, warna: ok ? A[i ? "hijau" : "biru"] : A.kuning }, f);
    pas(l.teks(x + 16, 238, nm, { uk: 12.5, tebal: true }, f), 140);
    l.teks(x + 16, 270, ok ? "Terukur per kantor" : "Tidak ada data", { uk: 11, kelas: "mut" }, f);
  });
  const p0 = paragraf(l, 60, 335, "L3 dan L4 terlihat tergabung lewat laju peserta baru. L2 (penegakan, subsidi Pemda) tidak terlihat sama sekali, jadi diungkap sebagai data yang tidak tersedia.", 840, 12, { kelas: "mut" });
  l.bunyi("pop", 1).muncul(f, 500, 8).muncul(p0.g, 400).tunggu(6500);
  sembunyi(l, f, p0.g);

  ket(`Bab ${no} · Kenaikan bersih peserta aktif: nyata ${Number(th) - 1} dan ${th}, lawan yang dituntut target ${d.tahun_target} (jumlah kenaikan per kantor).`);
  const g = grup(l), baris = [["PU", pu, "ungu"], ["BPU", bpu, "oranye"]].flatMap(([s, n, p]) => [[`${s} ${Number(th) - 1}`, n.net_riwayat[String(th - 1)], p, 1], [`${s} ${th}`, n.net_riwayat[th], p, 1], [`${s} dituntut ${d.tahun_target}`, n.net_perlu, "pink", 0]]);
  const maks = Math.max(...baris.map((b) => b[1]));
  baris.forEach(([nm, v, p, pd], i) => batang(l, g, 170 + i * 42 + (i >= 3 ? 14 : 0), nm, v, maks, p, short(v), { tinggi: 18, tebal: !pd }));
  tampil(l, g, 1500).tunggu(1500);
  const p1 = paragraf(l, 215, 170 + 6 * 42 + 40, `Peserta baru kotor yang dituntut (dengan churn sekarang): PU x${nf(pu.gross_perlu / pu.baru, 2)}, BPU x${nf(bpu.gross_perlu / bpu.baru, 2)} dari ${th}.`, 640, 12.5, { tebal: true });
  l.muncul(p1.g, 450).tunggu(5200);
  sembunyi(l, g.gb, g.gt, p1.g);

  ket(`Bab ${no} · Tiap kantor diberi satu lapis terikat. Ambang dari persentil data sendiri: churn di atas p75, peserta baru di bawah p25.`);
  const g2 = grup(l), jml = (n, k) => n.per_lapis[k] || 0, mk = Math.max(...URUT.flatMap((k) => [jml(pu, k), jml(bpu, k)]));
  URUT.forEach((k, i) => {
    batang(l, g2, 165 + i * 66, `${d.lapis[k]}`, jml(bpu, k), mk, WARNA[k], `BPU ${nf(jml(bpu, k))} kantor`, { tinggi: 16 });
    batang(l, g2, 165 + i * 66 + 24, "", jml(pu, k), mk, WARNA[k], `PU ${nf(jml(pu, k))} kantor`, { tinggi: 16, pudar: true });
  });
  tampil(l, g2, 1500).tunggu(1500);
  const tot = bpu.gain_retensi + bpu.gain_akuisisi;
  const p2 = paragraf(l, 215, 165 + 5 * 66 + 10, `Menyamakan kantor lemah BPU ke median hanya menambah ${short(tot)}, ${pct(tot / (bpu.net_perlu || 1), 0)} dari ${short(bpu.net_perlu)} yang dituntut. Sisanya butuh perubahan struktural yang datanya tidak ada.`, 640, 12.5, { tebal: true });
  l.muncul(p2.g, 450).tunggu(6200);
  sembunyi(l, g2.gb, g2.gt, p2.g);

  const r = d.kantor.filter((x) => x.segmen === "BPU").sort((a, b) => peluang(b) - peluang(a))[0];
  if (!r) return;
  ket(`Bab ${no} · Contoh kantor BPU dengan peluang terbesar: ${r.nama} (${r.kanwil}).`);
  const k = l.el("g", { "data-pop": 1 });
  kartu(l, WARNA[r.lapis], k, 14).ukur(140, 160, 680, 220);
  l.teks(170, 200, `${r.nama} · ${r.kode}`, { uk: 18, tebal: true }, k);
  [["Cakupan kolam", pct(r.cakupan, 0)], ["Churn tahun lalu", pct(r.churn, 0)], ["Peserta baru / kolam", pct(r.akuisisi, 1)], ["Kenaikan dituntut", short(r.net_perlu)]].forEach(([a, b], i) => {
    l.teks(170, 240 + i * 28, a, { uk: 13, kelas: "mut" }, k);
    l.teks(420, 240 + i * 28, b, { uk: 14, tebal: true }, k);
  });
  l.teks(170, 360, `Lapis terikat: ${d.lapis[r.lapis]}. Peluang ${short(peluang(r))} peserta.`, { uk: 14, tebal: true, warna: A[WARNA[r.lapis]] }, k);
  l.bunyi("lulus").muncul(k, 500, 8).tunggu(6000);
  sembunyi(l, k);
}
