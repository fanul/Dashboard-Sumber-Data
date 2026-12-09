// Bab animasi kanwil: pembagian per program. Tiap program (TK total KPJ, JHT, JP, iuran) dibagi dengan breakdown dua tingkat
// yang sama; di sini komposisi kanwil tiap program dan satu kanwil sebagai contoh. Angka dari /api/kanwil-program.
import { A, kartu, paragraf, pas } from "../ui/adegan.js";
import { pct, val } from "../core/fmt.js";
import { NAMA } from "../breakdown/filters.js";
import { grup, sembunyi, tampil } from "./anim-kanwil-alat.js";
import { susun } from "./anim-kanwil-rinci.js";

const AKSEN = ["ungu", "biru", "hijau", "kuning", "pink", "oranye", "violet", "cyan"];
const naik = (a, b) => (a > 0 ? `${b >= a ? "+" : "−"}${pct(Math.abs(b / a - 1), 1)}` : "-");

export function babProgram(l, c, no) {
  const { prog, ket } = c;
  if (!prog?.program?.length) return;
  const ps = prog.program, urut = ps[0].kanwil.map((x) => x.kanwil), warna = Object.fromEntries(urut.map((k, i) => [k, AKSEN[i % AKSEN.length]]));
  const nm = (p) => NAMA[p.key] || p.nama;
  l.bab("Target per program", true);
  ket(`Bab ${no} · Setiap program (TK total KPJ, JHT, JP, iuran) dibagi dengan cara yang sama: gap program itu ke kanwil menurut skenario, lalu ke kantor. Inilah porsi kanwil di tiap program.`);
  const g = grup(l);
  ps.forEach((p, i) => susun(l, g, 160 + i * 58, nm(p).replace(" (JKK + Jakon)", ""), p.kanwil.map((x) => ({ target: x.target_total, nama: x.kanwil })), (b) => warna[b.nama], val(p.total.target_total, p.satuan), i === 0));
  const lg = l.el("g");
  urut.forEach((k, i) => {
    const x = 60 + (i % 4) * 215, y = 420 + Math.floor(i / 4) * 24;
    l.el("rect", { x, y: y - 10, width: 12, height: 12, rx: 3, fill: A[warna[k]] }, "", lg);
    l.teks(x + 18, y, k, { uk: 11, kelas: "mut" }, lg);
  });
  l.muncul(lg, 300);
  tampil(l, g, 1500).tunggu(3200);
  sembunyi(l, g.gb, g.gt, lg);
  const k0 = urut[0], f = l.el("g", { "data-pop": 1 });
  ket(`Contoh ${k0}: target tiap program berbeda karena gap, skenario kanwil, dan realisasinya berbeda. Tiap program memilih skenario kanwil terbaiknya sendiri menurut uji mundur.`);
  kartu(l, "biru", f, 14).ukur(60, 150, 840, 70 + ps.length * 52);
  ["Program", "Skenario kanwil", "Realisasi", "Target", "Naik"].forEach((h, i) => l.teks([80, 330, 640, 780, 890][i], 182, h, { uk: 12, tebal: true, kelas: "mut", anchor: i > 1 ? "end" : "start" }, f));
  ps.forEach((p, j) => {
    const x = p.kanwil.find((y) => y.kanwil === k0);
    if (!x) return;
    [nm(p).replace(" (JKK + Jakon)", ""), p.skenario?.label || "-", val(x.realisasi, p.satuan), val(x.target_total, p.satuan), naik(x.realisasi, x.target)].forEach((t, i) =>
      pas(l.teks([80, 330, 640, 780, 890][i], 216 + j * 52, t, { uk: i === 1 ? 11.5 : 13.5, tebal: i === 0 || i === 3, anchor: i > 1 ? "end" : "start", warna: i === 3 ? A.biru : undefined, kelas: i === 1 ? "mut" : "" }, f), i === 1 ? 300 : i === 0 ? 240 : 140));
  });
  const p = paragraf(l, 80, 150 + 70 + ps.length * 52 - 4, "Realisasi dan kenaikan TK total KPJ tanpa Jakon (data kantor tidak memuat Jakon); target sudah termasuk Jakon.", 780, 11, { kelas: "mut" });
  l.bunyi("pop", 2).muncul(f, 500, 8).muncul(p.g, 400).tunggu(6500);
  sembunyi(l, f, p.g);
}
