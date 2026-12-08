// Bab segmen animasi kantor: target nasional per segmen (dikunci atau dilepas) ditambah Jakon menjadi total yang dibagi
// (TK JKK: total KPJ (angka target) di ICK 2027), lalu bagian kantor ini per segmen dan jumlah seluruh kantor.
import { A, label, paragraf } from "../ui/adegan.js";
import { nf, val } from "../core/fmt.js";
import { ikut, sumberLabel } from "../ui/kunci-ui.js";

const lengkap = (v, s) => (s === "rupiah" ? `Rp${nf(v)}` : nf(v));
const WARNA = { PPU: "ungu", PBPU: "biru", PMI: "kuning", Jakon: "cyan", Total: "pink" };

export function babSegmen(l, c) {
  const { r, d, s, ket } = c, sg = d.segmen?.segmen || [];
  if (!sg.length || (sg.length < 2 && !d.jakon)) return;
  l.bab(d.jakon ? "Total KPJ per segmen" : "Target per segmen");
  const isi = sg.map((b) => ({ kode: b.kode, nas: b.target, kc: r.segmen?.[b.kode] ?? 0, kunci: b.kunci, sumber: b.sumber }));
  if (d.jakon) isi.push({ kode: "Jakon", nas: d.jakon.target, kc: r.target_jakon, kunci: d.jakon.kunci, sumber: d.jakon.sumber || (d.jakon.kunci ? "ICK" : "proyeksi") });
  const total = isi.reduce((t, x) => t + x.nas, 0), totKc = isi.reduce((t, x) => t + x.kc, 0);
  const tk = d.tk_total, tkKunci = tk?.kunci && d.indikator !== "iuran";
  ket(tkKunci ? `Bab 8 · TK aktif total dikunci di ${nf(Math.round(tk.target))}; bagian yang tidak diisi menyesuaikan komposisinya, lalu dipecah per segmen.`
    : `Bab 8 · Target nasional dipecah per segmen. Bagian dikunci memakai angkanya (bawaan ICK); bagian dilepas dihitung dari proyeksinya.`);
  l.tunggu(1500);
  const X0 = 250, LB = 430, maks = Math.max(...isi.map((x) => x.nas)), tinggi = 36, y0 = 150, semua = [];
  isi.forEach((x, i) => {
    const y = y0 + i * (tinggi + 12), w = Math.max((LB * x.nas) / maks, 3), g = l.el("g");
    l.teks(X0 - 12, y + 24, `${x.kode}${x.kunci ? " (dikunci)" : ikut(x.sumber) ? " (menyesuaikan)" : " (dilepas)"}`, { uk: 13, tebal: true, anchor: "end" }, g);
    const b = l.el("rect", { x: X0, y, width: w, height: tinggi, rx: 10, fill: `url(#pgL-${WARNA[x.kode] || "hijau"})`, filter: "url(#pgsh)" });
    const t = l.teks(X0 + w + 10, y + 24, `${val(x.nas, s)} · ${sumberLabel(x.sumber)}`, { uk: 12, tebal: true });
    l.muncul(g, 300).tumbuh(b, 600).muncul(t, 300).tunggu(500);
    semua.push(g, b, t);
  });
  const yt = y0 + isi.length * (tinggi + 12) + 20;
  const tot = label(l, 180, yt, [d.jakon ? "Total KPJ yang dibagi ke kantor" : "Total yang dibagi ke kantor", lengkap(total, s)], "pink", "start", 16);
  l.muncul(tot, 500, 6).tunggu(3000);
  semua.push(tot);
  ket("Tiap segmen dibagi terpisah: baseline segmen diseimbangkan dua arah (RAS) dengan baseline kantor, lalu gap segmen dibagi menurut bobot gap.", A.ungu);
  l.tunggu(3500);
  l.bersama(...semua.map((e) => (x) => x.hilang(e, 300)));
  const rinci = isi.map((x) => `${x.kode} ${lengkap(x.kc, s)}`).join(" + ");
  const a = label(l, 180, 170, [`Target ${r.nama} per segmen`, rinci], "violet", "start", 15);
  const p = paragraf(l, 182, 250, d.jakon ? "Jakon kantor dibagi menurut porsi potensi Jakon kabupaten/kota yang dilayani, karena data kantor tidak memuat peserta Jakon." :
    "Setiap segmen dibulatkan dengan sisa terbesar sehingga jumlah kantor tepat sama dengan target segmen nasional.", 600, 12, { kelas: "mut" });
  const b = label(l, 180, 250 + p.tinggi + 30, [`Target total ${r.nama}${r.dikunci ? " (dikunci)" : ""}`, lengkap(totKc, s)], "hijau", "start", 16);
  const jumlah = d.jakon ? d.jakon.jumlah_total : d.cek.jumlah_target;
  const k = label(l, 180, 250 + p.tinggi + 100, ["Jumlah target seluruh kantor", `${lengkap(jumlah, s)} = ${lengkap(Math.round(total), s)}${jumlah === Math.round(total) ? " (habis terbagi)" : ""}`], "pink", "start", 15);
  l.muncul(a, 500, 6).tunggu(2500).muncul(p.g, 500).tunggu(3000).muncul(b, 500, 6).tunggu(2500).muncul(k, 500, 6).tunggu(4000);
  l.bersama(...[a, p.g, b, k].map((e) => (x) => x.hilang(e, 300)));
}
