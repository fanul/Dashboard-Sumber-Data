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
  const KOL = ["PPU", "PBPU", "PMI", "Jakon"], X = [80, 330, 480, 630, 780, 890];
  ket(`Contoh ${k0}: setiap program wajib dibedah per segmen. Target kanwil = jumlah target segmennya; tiap program memilih skenario kanwil terbaiknya sendiri menurut uji mundur.`);
  kartu(l, "biru", f, 14).ukur(60, 150, 840, 90 + ps.length * 56);
  ["Program", ...KOL.slice(0, 3).map((k) => (k === "PPU" ? "PPU" : k)), "Jakon", "Target"].forEach((h, i) => l.teks(X[i], 182, h, { uk: 12, tebal: true, kelas: "mut", anchor: i ? "end" : "start" }, f));
  const seg = (p, x, k) => (k === "Jakon" ? (p.jakon ? x.target_jakon : null) : x.segmen.find((b) => b.kode === k)?.target ?? null);
  ps.forEach((p, j) => {
    const x = p.kanwil.find((y) => y.kanwil === k0);
    if (!x) return;
    [nm(p).replace(" (JKK + Jakon)", ""), ...KOL.map((k) => (seg(p, x, k) == null ? "-" : val(seg(p, x, k), p.satuan))), val(x.target_total, p.satuan)].forEach((t, i) =>
      pas(l.teks(X[i], 220 + j * 56, t, { uk: i ? 13 : 13.5, tebal: i === 0 || i === 5, anchor: i ? "end" : "start", warna: i === 5 ? A.biru : undefined }, f), i ? 120 : 200));
    l.teks(X[0], 238 + j * 56, p.skenario?.label || "", { uk: 10, kelas: "mut" }, f);
  });
  const p = paragraf(l, 80, 150 + 90 + ps.length * 56 - 6, "Jumlah segmen = target kanwil. JP hanya memuat penerima upah (data BPU dan PMI JP nol). Jakon hanya di TK total KPJ.", 780, 11, { kelas: "mut" });
  l.bunyi("pop", 2).muncul(f, 500, 8).muncul(p.g, 400).tunggu(7500);
  sembunyi(l, f, p.g);
}
