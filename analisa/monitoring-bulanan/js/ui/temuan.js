// Analisa cakupan yang sedang difilter: setiap kartu berjudul kesimpulan, isinya angka pendukung.
// Tanpa filter cakupannya nasional; dengan filter (misalnya PU) analisa membedah cakupan itu dan membandingkannya dengan nasional.
import { state } from "../state.js";
import { metrik, perBulan, perTahun, labelBulan, acuanEfektif } from "../calc.js";
import { dimensi, uraikan, lonjakan, efekJanuari, dropEvents } from "../analisa.js";
import { short, growth, nf } from "../fmt.js";

export const NAS = { seg: -1, wil: -1, ska: -1, kol: "" };
const pc = (v) => `${nf(v * 100, 1)}%`;
const pt = (v) => `${v >= 0 ? "+" : "−"}${nf(Math.abs(v) * 100, 1)} poin`;
const BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];

export function namaScope() {
  const d = state.data, pi = metrik().sumber === "piutang", p = [];
  if (!pi && state.seg >= 0) p.push(d.segmen[state.seg].nama);
  if (state.wil >= 0) p.push(d.wilayah[state.wil].nama);
  if (state.ska >= 0) p.push(d.skala[state.ska].nama);
  if (pi && state.kol) p.push(state.kol.replace("_", " "));
  return p.length ? p.join(", ") : "Nasional";
}

const lawan = (rows, arah) => [...rows].sort((a, b) => arah * (b.sumbangan - a.sumbangan));

export function temuan() {
  const m = metrik(), s = m.satuan, nama = namaScope(), nas = nama === "Nasional", out = [];
  const v = perBulan(), vn = nas ? v : perBulan(NAS), ai = acuanEfektif(v), la = ai >= 12 ? ai - 12 : null;
  const T = v[ai], TL = la == null ? null : v[la], Tn = vn[ai], g = (a, b) => (b ? (a - b) / b : null);
  const yoy = g(T, TL), yoyN = la == null ? null : g(Tn, vn[la]), up = (x) => (x >= 0 ? "meningkat" : "menurun");
  const dims = dimensi(), bebas = dims.filter((x) => !x.terfilter);
  const bandingTahun = la == null ? "" : ` dibandingkan ${labelBulan(la)}`;

  if (nas) out.push({ c: "ungu", j: `${m.nama} nasional ${short(T, s)}, ${yoy == null ? "tanpa pembanding tahun sebelumnya" : `${up(yoy)} ${pc(Math.abs(yoy))} setahun`}`, t: yoy == null ? labelBulan(ai) : `${labelBulan(ai)}${bandingTahun}: ${up(yoy)} ${short(Math.abs(T - TL), s)}.` });
  else {
    const sh = T / Tn, shL = TL == null || !vn[la] ? null : TL / vn[la];
    out.push({ c: "ungu", j: `${nama} memegang ${pc(sh)} ${m.nama} nasional`, t: `${short(T, s)} dari ${short(Tn, s)} pada ${labelBulan(ai)}${shL == null ? "" : `; porsi ${up(sh - shL)} ${nf(Math.abs(sh - shL) * 100, 1)} poin dari ${pc(shL)} pada tahun sebelumnya`}.` });
  }
  if (yoy != null) {
    const g0 = la >= 12 && v[la - 12] ? g(v[la], v[la - 12]) : null, cagr = ai >= 36 && v[ai - 36] > 0 && T > 0 ? (T / v[ai - 36]) ** (1 / 3) - 1 : null;
    out.push({ c: "biru", j: nas ? `Laju pertumbuhan tahunan ${growth(yoy)}${g0 == null ? "" : `, ${yoy > g0 ? "menguat" : "melambat"} dari ${growth(g0)}`}` : `Tumbuh ${growth(yoy)}, ${yoy > yoyN ? "lebih cepat" : "lebih lambat"} ${nf(Math.abs(yoy - yoyN) * 100, 1)} poin dibandingkan nasional (${growth(yoyN)})`,
      t: `Perubahan ${short(Math.abs(T - TL), s)} dalam satu tahun${nas || g0 == null ? "" : `; pertumbuhan tahun sebelumnya ${growth(g0)}`}${cagr == null ? "" : `; rata-rata tiga tahun terakhir ${growth(cagr)} per tahun`}.` });
  }
  for (const d of bebas.filter((x) => x.key !== "kol").slice(0, 3)) {
    const u = uraikan(d);
    if (u.TL == null || !u.tumbuh) continue;
    const arah = u.T >= u.TL ? 1 : -1, r = lawan(u.rows.filter((x) => x.sumbangan != null), arah);
    if (r.length < 2 || u.rows.filter((x) => x.porsi >= 0.01).length < 2) continue;
    out.push({ c: "hijau", j: `Per ${d.judul}: ${r[0].nama} menjadi ${arah > 0 ? "pendorong utama" : "penyebab utama"} (${nf((r[0].sumbangan / u.tumbuh) * 100, 0)}% dari perubahan)`,
      t: `Pertumbuhan total ${growth(u.tumbuh)}; sumbangan per anggota (poin persentase): ${r.slice(0, 3).map((x) => `${x.nama} ${pt(x.sumbangan)}`).join("; ")}${arah * r.at(-1).sumbangan < 0 && Math.abs(r.at(-1).sumbangan) >= 0.001 ? `. Arah berlawanan: ${r.at(-1).nama} ${pt(r.at(-1).sumbangan)}` : ""}.` });
  }
  if (!nas) {
    const dev = bebas.filter((x) => x.key !== "kol").flatMap((d) => uraikan(d).rows.map((a) => ({ ...a, jenis: d.judul, nat: perBulan({ ...NAS, [d.key]: a.id })[ai] / Tn })).filter((a) => a.porsi != null && (a.porsi >= 0.01 || a.nat >= 0.01) && a.porsi > 0 && a.porsi < 0.99))
      .map((a) => ({ ...a, dev: a.porsi - a.nat })).sort((a, b) => Math.abs(b.dev) - Math.abs(a.dev)).slice(0, 3);
    if (dev.length && Math.abs(dev[0].dev) >= 0.02) out.push({ c: "oranye", j: `Karakteristik ${nama}: ${dev[0].nama} ${pc(dev[0].porsi)} (nasional ${pc(dev[0].nat)})`,
      t: `Penyimpangan terbesar terhadap komposisi nasional: ${dev.map((a) => `${a.nama} (${a.jenis}) ${pc(a.porsi)} vs ${pc(a.nat)}, ${pt(a.dev)}`).join("; ")}.` });
  }
  const kw = bebas.find((x) => x.key === "wil");
  if (kw) {
    const u = uraikan(kw), cm = u.rows.filter((r) => r.porsi >= 0.005 && r.tumbuh != null).sort((a, b) => b.tumbuh - a.tumbuh);
    if (cm.length > 2) out.push({ c: "hijau", j: `Kanwil: ${cm[0].nama} tumbuh tercepat (${growth(cm[0].tumbuh)}), sedangkan ${cm.at(-1).nama} paling lambat (${growth(cm.at(-1).tumbuh)})`, t: `Selisih ${nf((cm[0].tumbuh - cm.at(-1).tumbuh) * 100, 1)} poin; ${nama} secara keseluruhan ${growth(u.tumbuh)}.` });
    const top = u.rows.slice(0, 3), sh = top.reduce((a, r) => a + r.porsi, 0), shL = top.reduce((a, r) => a + (r.porsiLalu ?? 0), 0);
    out.push({ c: "oranye", j: `Tiga kanwil terbesar (${top.map((r) => r.nama).join(", ")}) menguasai ${pc(sh)} dari total`, t: `${shL ? `Pada tahun sebelumnya ${pc(shL)}, sehingga porsinya ${up(sh - shL)}. ` : ""}${nama === "Nasional" ? "" : `Porsi dihitung dalam ${nama}.`}`.trim() });
  }
  if (m.kode.startsWith("tk_aktif_")) {
    const rs = (o, i) => { const a = perBulan({ ...o, metrik: "tk_aktif_jkk" })[i]; return a ? [perBulan({ ...o, metrik: "tk_aktif_jht" })[i] / a, perBulan({ ...o, metrik: "tk_aktif_jpn" })[i] / a] : null; };
    const r = rs({}, ai), rn = nas ? null : rs(NAS, ai), rl = la == null ? null : rs({}, la), k = m.kode.slice(9);
    if (r) out.push({ c: "kuning", j: `${pc(r[0])} TK JKK ${nas ? "nasional" : nama} terdaftar pada JHT dan ${pc(r[1])} terdaftar pada JP`, t: nas || !rn ? `Pada tahun sebelumnya ${rl ? `${pc(rl[0])} JHT dan ${pc(rl[1])} JP` : "tidak ada pembanding"}.` : `Nasional ${pc(rn[0])} JHT (${pt(r[0] - rn[0])}) dan ${pc(rn[1])} JP (${pt(r[1] - rn[1])}).` });
    const cr = (o, i) => perBulan({ ...o, metrik: `tk_keluar_${k}`, mode: "kum" })[i] / perBulan(o)[i], c = cr({}, ai);
    if (Number.isFinite(c)) out.push({ c: "pink", j: `TK keluar tahun berjalan ${pc(c)} dari TK aktif${nas ? "" : ` (nasional ${pc(cr(NAS, ai))})`}`, t: la == null ? "Tidak ada pembanding tahun sebelumnya." : `Pada bulan yang sama tahun sebelumnya ${pc(cr({}, la))}. Nilai TK keluar bersifat kumulatif sejak Januari sehingga cenderung meningkat menjelang Desember.` });
  }
  if (m.jenis === "stok" && m.sumber !== "piutang") {
    const j = efekJanuari(v), l = lonjakan(v), x = l.atas[0], w = v.slice(Math.max(0, ai - 11), ai + 1), lo = w.indexOf(Math.min(...w)), hi = w.indexOf(Math.max(...w)), o = Math.max(0, ai - 11);
    if (ai >= 3 && v[ai - 3]) out.push({ c: "biru", j: `Dalam tiga bulan terakhir nilai ${up(T - v[ai - 3])} ${pc(Math.abs(g(T, v[ai - 3])))}`, t: `Dari ${short(v[ai - 3], s)} (${labelBulan(ai - 3)}) ke ${short(T, s)}. Selama dua belas bulan terakhir: terendah ${labelBulan(o + lo)} ${short(w[lo], s)}, tertinggi ${labelBulan(o + hi)} ${short(w[hi], s)}.` });
    if (j.n) out.push({ c: "kuning", j: `Pada Januari, nilai rata-rata ${j.rata < 0 ? "menurun" : "meningkat"} ${pc(Math.abs(j.rata))} dibandingkan Desember`, t: `Penurunan terjadi pada ${j.turun} dari ${j.n} tahun.` });
    if (x) out.push({ c: "pink", j: `Anomali bulanan terbesar: ${labelBulan(x.i)}, ${nf(x.kali, 0)} kali perubahan bulanan tipikal`, t: `Berubah ${short(Math.abs(x.dx), s)} dari bulan sebelumnya, sedangkan perubahan tipikal sebesar ${short(l.tip, s)}. Apabila bukan perubahan riil, definisi data pada bulan tersebut perlu diverifikasi.` });
  }
  if (m.kode.startsWith("tk_aktif_")) {
    const ev = [...dropEvents(perTahun(v)).entries()].sort((a, b) => a[1].pct - b[1].pct);
    out.push({ c: "pink", j: ev.length ? `Drop event ${nama === "Nasional" ? "" : `${nama} `}terdalam: ${BULAN[ev[0][1].i]} ${ev[0][0]} (−${nf(Math.abs(ev[0][1].pct) * 100, 1)}%)` : `${nama}: tidak pernah menurun dibandingkan tahun sebelumnya`,
      t: ev.length ? `Semua: ${ev.map(([y, e]) => `${BULAN[e.i].slice(0, 3)} ${y} (−${nf(Math.abs(e.pct) * 100, 1)}%, ${short(Math.abs(e.dx), s)})`).join(", ")}. Tahun lainnya tidak pernah menurun pada bulan mana pun.` : "Tidak ada bulan yang menurun dibandingkan bulan yang sama pada tahun sebelumnya." });
  }
  if (m.jenis === "kum") {
    const b = perBulan({ mode: "bln" }), per = Array(12).fill(0), cn = Array(12).fill(0);
    state.data.bulan.forEach((x, i) => { if (+x.slice(0, 4) >= 2023 && b[i] != null) { per[+x.slice(5) - 1] += b[i]; cn[+x.slice(5) - 1]++; } });
    const rt = per.map((q, i) => (cn[i] ? q / cn[i] : 0)), t = rt.indexOf(Math.max(...rt));
    out.push({ c: "kuning", j: `Penambahan bulanan terbesar sejak 2023 terjadi pada ${BULAN[t]}`, t: `Rata-rata ${short(rt[t], s)} per ${BULAN[t]}.` });
  }
  const kl = bebas.find((x) => x.key === "kol");
  if (kl) {
    const r = uraikan(kl).rows.find((x) => x.id === "diragukan"), nat = nas ? null : perBulan({ ...NAS, kol: "diragukan" })[ai] / Tn;
    if (r) out.push({ c: "pink", j: `${pc(r.porsi)} piutang ${nas ? "" : `${nama} `}berstatus diragukan`, t: `${r.porsiLalu != null ? `Pada tahun sebelumnya ${pc(r.porsiLalu)}. ` : ""}${nat == null ? "" : `Nasional ${pc(nat)}. `}Lancar ${pc(uraikan(kl).rows[0].porsi)}.` });
  }
  return out;
}
