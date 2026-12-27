// Temuan otomatis: kalimat yang dihitung dari data dan filter yang sedang aktif.
import { state } from "../state.js";
import { metrik, perBulan, perTahun, labelBulan } from "../calc.js";
import { dimensi, uraikan, lonjakan, efekJanuari, dropEvents } from "../analisa.js";
import { short, growth, nf } from "../fmt.js";

const pp = (v) => `${v >= 0 ? "+" : "−"}${nf(Math.abs(v) * 100, 1)} poin`;
const pc = (v) => `${nf(v * 100, 1)}%`;

export function temuan() {
  const m = metrik(), s = m.satuan, out = [], dims = dimensi().map(uraikan), D = (k) => dims.find((x) => x.dim.key === k);
  const u = dims[0], ai = u.ai, ini = labelBulan(ai);
  const naik = u.TL != null && u.T >= u.TL, banding = u.lalu == null ? null : labelBulan(u.lalu);
  if (banding) out.push({ c: "ungu", j: "Posisi nasional", t: `${m.nama} ${ini} sebesar ${short(u.T, s)}, ${naik ? "naik" : "turun"} ${pc(Math.abs(u.tumbuh))} (${short(Math.abs(u.T - u.TL), s)}) dari ${banding}.` });
  const pd = D("seg") || D("ska"), gerak = pd.rows.filter((r) => r.sumbangan != null);
  if (banding && gerak.length > 1) {
    const arah = naik ? 1 : -1, atas = [...gerak].sort((a, b) => arah * (b.sumbangan - a.sumbangan))[0];
    const lawan = [...gerak].sort((a, b) => arah * (a.sumbangan - b.sumbangan))[0];
    const bagian = u.T !== u.TL ? atas.sumbangan / ((u.T - u.TL) / u.TL) : null;
    out.push({ c: "biru", j: `Pendorong per ${pd.dim.judul}`, t: `${atas.nama} menyumbang ${pp(atas.sumbangan)} dari ${growth(u.tumbuh)} perubahan total${bagian ? ` (${nf(bagian * 100, 0)}% dari seluruh perubahan)` : ""}. ` +
      (arah * lawan.sumbangan < 0 ? `Arah sebaliknya datang dari ${lawan.nama} (${pp(lawan.sumbangan)}).` : `Yang paling kecil sumbangannya: ${lawan.nama} (${pp(lawan.sumbangan)}).`) });
  }
  if (m.kode.startsWith("tk_aktif_")) {
    const ev = [...dropEvents(perTahun(perBulan())).entries()].sort((a, b) => a[1].pct - b[1].pct), BL = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
    out.push({ c: "pink", j: "Drop event", t: ev.length
      ? `Penurunan tertajam dibanding bulan sama tahun lalu: ${ev.map(([y, e]) => `${BL[e.i]} ${y} (−${nf(Math.abs(e.pct) * 100, 1)}%, ${short(Math.abs(e.dx), s)})`).join(", ")}. Tahun lain tidak pernah turun dari tahun sebelumnya di bulan mana pun.`
      : "Tidak ada bulan yang turun dibanding bulan sama tahun lalu." });
  }
  const kw = D("wil");
  if (kw) {
    const cm = kw.rows.filter((r) => r.porsi >= 0.005 && r.tumbuh != null).sort((a, b) => b.tumbuh - a.tumbuh);
    if (cm.length > 2 && banding) {
      const a = cm[0], z = cm.at(-1);
      out.push({ c: "hijau", j: "Sebaran kanwil", t: `Kanwil tumbuh tercepat ${a.nama} (${growth(a.tumbuh)}), terlambat ${z.nama} (${growth(z.tumbuh)}), selisih ${nf((a.tumbuh - z.tumbuh) * 100, 1)} poin; total ${growth(kw.tumbuh)}.` });
    }
    const top = kw.rows.slice(0, 3), sh = top.reduce((a, r) => a + r.porsi, 0), shL = top.reduce((a, r) => a + (r.porsiLalu ?? 0), 0);
    out.push({ c: "oranye", j: "Konsentrasi", t: `Tiga kanwil terbesar (${top.map((r) => r.nama).join(", ")}) memegang ${pc(sh)} dari total${banding && shL ? `, ${sh >= shL ? "naik" : "turun"} dari ${pc(shL)} setahun sebelumnya` : ""}.` });
  }
  const tot = perBulan();
  if (m.jenis === "stok" && m.sumber !== "piutang") {
    const j = efekJanuari(tot), l = lonjakan(tot), x = l.atas[0];
    if (j.n) out.push({ c: "kuning", j: "Pola Januari", t: `Dari Desember ke Januari, nilai rata-rata ${j.rata < 0 ? "turun" : "naik"} ${pc(Math.abs(j.rata))}; ${j.turun} dari ${j.n} tahun turun.` });
    if (x) out.push({ c: "pink", j: "Lonjakan paling tidak biasa", t: `${labelBulan(x.i)}: berubah ${short(Math.abs(x.dx), s)} dari bulan sebelumnya, ${nf(x.kali, 0)} kali selisih bulanan tipikal (${short(l.tip, s)}). Kalau bukan perubahan nyata, cek definisi data pada bulan itu.` });
  }
  if (m.jenis === "kum") {
    const b = perBulan({ mode: "bln" }), per = Array(12).fill(0), cn = Array(12).fill(0);
    state.data.bulan.forEach((x, i) => { if (+x.slice(0, 4) >= 2023 && b[i] != null) { per[+x.slice(5) - 1] += b[i]; cn[+x.slice(5) - 1]++; } });
    const rt = per.map((v, i) => (cn[i] ? v / cn[i] : 0)), t = rt.indexOf(Math.max(...rt));
    out.push({ c: "kuning", j: "Musim", t: `Sejak 2023, bulan dengan tambahan bulanan rata-rata terbesar adalah ${["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"][t]} (${short(rt[t], s)}).` });
  }
  const churn = kw && kw.rows.filter((r) => r.churn != null && r.porsi >= 0.005).sort((a, b) => b.churn - a.churn);
  if (churn && churn.length > 2) out.push({ c: "pink", j: "TK keluar dibanding TK aktif", t: `TK keluar kumulatif tahun berjalan setara ${pc(churn.reduce((a, r) => a + (r.churn * r.nilai), 0) / kw.T)} dari TK aktif. Tertinggi di ${churn[0].nama} (${pc(churn[0].churn)}), terendah di ${churn.at(-1).nama} (${pc(churn.at(-1).churn)}).` });
  const kl = D("kol");
  if (kl) {
    const r = kl.rows.find((x) => x.id === "diragukan");
    if (r) out.push({ c: "pink", j: "Kualitas piutang", t: `Piutang diragukan ${pc(r.porsi)} dari total${r.porsiLalu != null ? `, ${r.porsi >= r.porsiLalu ? "naik" : "turun"} dari ${pc(r.porsiLalu)} setahun sebelumnya` : ""}. Lancar ${pc(kl.rows[0].porsi)}.` });
  }
  return out;
}
