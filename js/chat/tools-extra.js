// Tool asisten untuk halaman Komposisi TK Aktif dan Monitoring Bulanan.
import { loadKomposisi, loadBulanan } from "./data.js";
import { total, ringkas } from "../../analisa/komposisi-tk/js/calc.js";

const fn = (name, description, properties = {}, required = []) =>
  ({ type: "function", function: { name, description, parameters: { type: "object", properties, required } } });
const str = (description, extra = {}) => ({ type: "string", description, ...extra });
const low = (s) => String(s ?? "").toLowerCase().trim();
const BLN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

export const TOOLS_EXTRA = [
  fn("komposisi_tk", "Komposisi TK aktif (data internal per kantor, posisi Desember 2022 sampai 2026, tanpa Jakon): JKK/JHT/JP, per segmen (PU, BPU, PMI), per skala usaha, dan paket program; nasional, satu kanwil, atau satu kantor. Tanpa filter juga memuat daftar kanwil.",
    { kanwil: str("nama kanwil, opsional"), kantor: str("kode atau nama kantor, opsional"), tahun: str("tahun untuk daftar per kanwil, default terakhir") }),
  fn("monitoring_bulanan", "Data bulanan Januari 2016 sampai Desember 2026 (data internal): TK aktif JKK/JHT/JP, TK keluar JKK/JHT/JP (kumulatif dari Januari), penerimaan iuran, serta piutang, denda, dan piutang plus denda (hanya 51 bulan, tanpa segmen). Filter segmen, wilayah (kanwil), skala usaha, kolektibilitas. Hasil: nilai per bulan per tahun, dan bila pecah_per diisi, uraian per anggota pada satu bulan dengan perubahan dari tahun lalu.",
    { indikator: str("tk_aktif_jkk, tk_aktif_jht, tk_aktif_jpn, tk_keluar_jkk, tk_keluar_jht, tk_keluar_jpn, penerimaan_iuran, piutang, denda, atau piutang_denda"),
      segmen: str("PU, BPU, atau TKI (PMI); tidak berlaku untuk piutang"), wilayah: str("nama kanwil, misalnya Jawa Barat, atau kode 1 sampai 12"), skala: str("kode 0 sampai 5 atau nama skala usaha"),
      kolektibilitas: str("lancar, kurang_lancar, macet, atau diragukan (hanya piutang)"), tahun_awal: str("default 3 tahun terakhir"), tahun_akhir: str("default tahun terakhir"),
      penyajian: str("kumulatif (apa adanya) atau bulanan (selisih bulan ke bulan, hanya TK keluar dan iuran)", { enum: ["kumulatif", "bulanan"] }),
      pecah_per: str("uraikan per anggota dimensi ini", { enum: ["segmen", "wilayah", "skala"] }), bulan: str("bulan uraian, format 2026-12; default bulan terakhir yang punya data") }, ["indikator"]),
];

export const LABEL_EXTRA = { komposisi_tk: "Membaca komposisi TK aktif", monitoring_bulanan: "Membaca data bulanan" };

const cari = (daftar, q, ...keys) => {
  if (q == null || q === "") return -1;
  const eq = daftar.findIndex((x) => keys.some((k) => low(x[k]) === low(q)));
  return eq >= 0 ? eq : daftar.findIndex((x) => keys.some((k) => low(x[k]).includes(low(q))));
};

export const IMPL_EXTRA = {
  async komposisi_tk({ kanwil, kantor, tahun }) {
    const k = await loadKomposisi(), w = kanwil ? k.kanwil.find((x) => low(x.nama).includes(low(kanwil)) || String(x.kode) === String(kanwil)) : null;
    if (kanwil && !w) throw new Error(`Kanwil "${kanwil}" tidak ditemukan. Pilihan: ${k.kanwil.map((x) => x.nama).join(", ")}`);
    let rows = w ? k.kantor.filter((o) => o.w === w.kode) : k.kantor;
    if (kantor) {
      rows = k.kantor.filter((o) => low(o.k) === low(kantor) || low(o.n).includes(low(kantor))).slice(0, 3);
      if (!rows.length) throw new Error(`Kantor "${kantor}" tidak ditemukan.`);
    }
    const n = k.periode.length, t = total(rows, n).map(ringkas), seg = k.segmen.map((s) => s.nama);
    const per = (p) => ({ tahun: k.periode[p].label, tk_aktif_jkk_jkm: t[p].jkk, tk_aktif_jht: t[p].jht, tk_aktif_jp: t[p].jp,
      jkk_per_segmen: Object.fromEntries(seg.map((s, i) => [s, t[p].seg("jkk")[i]])), jht_per_segmen: Object.fromEntries(seg.map((s, i) => [s, t[p].seg("jht")[i]])),
      jkk_per_skala: Object.fromEntries(k.skala.map((s, i) => [s.nama, t[p].skala("jkk")[i]])), paket: { lengkap: t[p].paket[0], jkk_jkm_jht: t[p].paket[1], hanya_jkk_jkm: t[p].paket[2] } });
    const out = { cakupan: kantor ? rows.map((o) => `${o.k} ${o.n}`).join("; ") : w ? `Kanwil ${w.nama}` : "Nasional", sumber: k.sumber, catatan: k.catatan, periode: k.periode.map((_, p) => per(p)) };
    if (!w && !kantor) {
      const p = tahun ? k.periode.findIndex((x) => x.label === String(tahun)) : n - 1;
      if (p < 0) throw new Error(`Tahun ${tahun} tidak ada; tersedia ${k.periode.map((x) => x.label).join(", ")}`);
      out.per_kanwil = k.kanwil.map((x) => { const r = ringkas(total(k.kantor.filter((o) => o.w === x.kode), n)[p]); return { kanwil: x.nama, tahun: k.periode[p].label, jkk_jkm: r.jkk, jht: r.jht, jp: r.jp }; });
    }
    return out;
  },

  async monitoring_bulanan(a) {
    const d = await loadBulanan(), ind = a.indikator === "piutang" || a.indikator === "denda" || a.indikator === "piutang_denda" ? "piutang" : "tk";
    const ci = d.kolom.indexOf(a.indikator);
    if (ind === "tk" && ci < 0) throw new Error(`Indikator "${a.indikator}" tidak dikenal.`);
    if (ind === "piutang" && !d.piutang) throw new Error("Data piutang tidak tersedia.");
    const f = { seg: cari(d.segmen, a.segmen, "kode", "nama"), wil: cari(d.wilayah, a.wilayah, "nama", "kode"), ska: cari(d.skala, a.skala, "kode", "nama") };
    for (const [key, q, nm] of [["seg", a.segmen, "Segmen"], ["wil", a.wilayah, "Wilayah"], ["ska", a.skala, "Skala"]]) if (q && f[key] < 0) throw new Error(`${nm} "${q}" tidak ditemukan.`);
    const kol = a.kolektibilitas ? d.piutang?.kolek.indexOf(a.kolektibilitas) : -1;
    if (a.kolektibilitas && kol < 0) throw new Error("Kolektibilitas: lancar, kurang_lancar, macet, atau diragukan.");
    const nB = d.bulan.length, hit = (r, o) => (o.seg < 0 || r[1] === o.seg) && (o.wil < 0 || r[2] === o.wil) && (o.ska < 0 || r[3] === o.ska);
    const deret = (o) => {
      const v = Array(nB).fill(ind === "piutang" ? null : 0);
      if (ind === "piutang") {
        d.piutang.bulan_ada.forEach((i) => { v[i] = 0; });
        for (const r of d.piutang.baris) if (o.wil < 0 || r[1] === o.wil) if (o.ska < 0 || r[2] === o.ska) if (kol < 0 || r[3] === kol) v[r[0]] += a.indikator === "piutang" ? r[4] : a.indikator === "denda" ? r[5] : r[4] + r[5];
      } else {
        for (const r of d.baris) if (hit(r, o)) v[r[0]] += r[4 + ci];
        if (a.penyajian === "bulanan" && (a.indikator.startsWith("tk_keluar") || a.indikator === "penerimaan_iuran")) { const s = [...v]; d.bulan.forEach((b, i) => { if (i && !b.endsWith("-01")) v[i] = s[i] - s[i - 1]; }); }
      }
      return v;
    };
    const base = { seg: f.seg, wil: f.wil, ska: f.ska }, v = deret(base), last = d.bulan.length - 1 - [...v].reverse().findIndex((x) => x != null);
    const y1 = Number(a.tahun_akhir || d.bulan[last].slice(0, 4)), y0 = Number(a.tahun_awal || y1 - 2), tahun = {};
    d.bulan.forEach((b, i) => { const y = Number(b.slice(0, 4)); if (y >= y0 && y <= y1) (tahun[y] ??= Array(12).fill(null))[Number(b.slice(5)) - 1] = v[i]; });
    const out = { indikator: a.indikator, satuan: ind === "piutang" || a.indikator === "penerimaan_iuran" ? "rupiah" : "orang", bulan_terakhir_ada_data: d.bulan[last],
      filter: { segmen: f.seg >= 0 ? d.segmen[f.seg].nama : "semua", wilayah: f.wil >= 0 ? d.wilayah[f.wil].nama : "semua", skala: f.ska >= 0 ? d.skala[f.ska].nama : "semua", ...(a.kolektibilitas ? { kolektibilitas: a.kolektibilitas } : {}) }, urutan_bulan: BLN, nilai_per_tahun: tahun,
      catatan: ["TK keluar dan iuran tampak kumulatif dari Januari (kesimpulan dari pola, tidak tertulis di file).", "Desember 2016 ada lonjakan data tanpa penjelasan; Desember 2026 kemungkinan belum final.", "Piutang tidak punya segmen; datanya hanya ada pada 51 bulan, bulan lain null (bukan nol).", "Nama kanwil dikonfirmasi pemilik data untuk kode wilayah 1 sampai 11."] };
    if (a.pecah_per) {
      const dim = { segmen: ["seg", d.segmen], wilayah: ["wil", d.wilayah], skala: ["ska", d.skala] }[a.pecah_per], bi = a.bulan ? d.bulan.indexOf(a.bulan) : last;
      if (bi < 0) throw new Error(`Bulan ${a.bulan} tidak ada; format 2026-12.`);
      out.uraian = { bulan: d.bulan[bi], per: a.pecah_per, anggota: dim[1].map((m, j) => { const s = deret({ ...base, [dim[0]]: j }), l = bi >= 12 ? s[bi - 12] : null; return { nama: m.nama, nilai: s[bi], tahun_lalu: l, perubahan_pct: l ? Math.round(((s[bi] - l) / l) * 1000) / 10 : null }; }).filter((x) => x.nilai || x.tahun_lalu) };
    }
    return out;
  },
};
