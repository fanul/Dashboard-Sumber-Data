// Tool yang bisa dipanggil asisten untuk mengumpulkan informasi dari data dasbor. Semua berjalan di browser.
import { loadLpp, loadGrace, slimRecord } from "./data.js";
import { compare, series, byKanwil, flagsOf, FLAGS } from "../../analisa/tk-grace/js/calc.js";
import { TOOLS_EXTRA, IMPL_EXTRA, LABEL_EXTRA } from "./tools-extra.js";

const fn = (name, description, properties = {}, required = []) =>
  ({ type: "function", function: { name, description, parameters: { type: "object", properties, required } } });
const str = (description, extra = {}) => ({ type: "string", description, ...extra });
const num = (description) => ({ type: "integer", description });
const TAHUN_G = str("Tahun posisi data grace: 2024, 2025, atau 2026", { enum: ["2024", "2025", "2026"] });
const METRIK = ["tambahan_grace", "rasio_akhir", "perubahan_rasio", "tk_aktif_akhir", "pertumbuhan_membayar", "tk_grace_akhir"];

export const TOOLS = [
  ...TOOLS_EXTRA,
  fn("daftar_indikator", "Daftar indikator LPP di dasbor (id, nama, satuan, deskripsi, tahun yang tersedia) dan catatan data umum."),
  fn("ambil_indikator", "Nilai satu indikator LPP per tahun beserta sumber halaman LPP, rincian, keterangan, dan catatan perbedaan antartahun.",
    { id: str("id atau nama indikator, misalnya tenaga_kerja_aktif"), tahun_awal: num("tahun awal, opsional"), tahun_akhir: num("tahun akhir, opsional") }, ["id"]),
  fn("cari_catatan", "Cari teks di catatan data, keterangan, dan catatan perbedaan semua rekaman LPP.", { kata: str("kata kunci") }, ["kata"]),
  fn("ringkasan_grace", "Total TK aktif, TK grace, TK membayar, dan rasio grace BPU untuk 2024, 2025, 2026 (data internal MIS), nasional atau satu kanwil, plus definisi dan catatan data.",
    { kanwil: str("nama atau kode kanwil, kosongkan untuk nasional") }),
  fn("bandingkan_kanwil_grace", "Perbandingan semua kanwil dari satu tahun ke tahun lain: TK aktif, membayar, grace, rasio, perubahan rasio, porsi kenaikan grace.",
    { dari: TAHUN_G, ke: TAHUN_G }, ["dari", "ke"]),
  fn("peringkat_kantor_grace", "Peringkat kantor menurut metrik grace untuk perbandingan dua tahun, bisa difilter kanwil atau tanda.",
    { dari: TAHUN_G, ke: TAHUN_G, metrik: str("metrik pengurut", { enum: METRIK }), urutan: str("besar atau kecil dulu", { enum: ["terbesar", "terkecil"] }),
      n: num("jumlah kantor, maksimal 25"), kanwil: str("nama kanwil, opsional"), tanda: str("tanda kantor, opsional", { enum: Object.keys(FLAGS) }) }, ["dari", "ke", "metrik"]),
  fn("detail_kantor_grace", "Detail satu kantor (cari dengan kode atau nama): TK aktif, grace, membayar, rasio tiap tahun, kanwil, kelas, dan tanda.",
    { kata: str("kode atau nama kantor, misalnya K07 atau Tasikmalaya") }, ["kata"]),
  fn("hitung", "Kalkulator untuk aritmetika (+ - * / dan kurung). Pakai untuk selisih, persentase, dan pertumbuhan agar tidak salah hitung.",
    { ekspresi: str("misalnya (16342926-14195182)/14195182*100") }, ["ekspresi"]),
];

const low = (s) => String(s ?? "").toLowerCase().trim();
const r4 = (v) => (v == null || !Number.isFinite(v) ? null : Math.round(v * 10000) / 10000);
const yi = (g, y) => {
  const i = g.periode.findIndex((p) => p.label === String(y));
  if (i < 0) throw new Error(`Tahun ${y} tidak ada; data grace tersedia ${g.periode.map((p) => p.label).join(", ")}`);
  return i;
};
const findKw = (g, q) => (q ? g.kanwil.find((w) => low(w.nama) === low(q) || String(w.kode) === String(q).trim()) || g.kanwil.find((w) => low(w.nama).includes(low(q))) : null);
const kwName = (g, kode) => g.kanwil.find((w) => w.kode === kode)?.nama ?? String(kode);
const metr = (m) => ({ tk_aktif: [m.aA, m.aB], tk_grace: [m.gA, m.gB], tk_membayar: [m.pA, m.pB], rasio_grace: [r4(m.rA), r4(m.rB)],
  perubahan_rasio_pp: r4(m.dpp * 100), pertumbuhan_aktif: r4(m.ga), pertumbuhan_membayar: r4(m.gp), pertumbuhan_grace: r4(m.gg), tambahan_grace: m.dg });

const IMPL = {
  ...IMPL_EXTRA,
  async daftar_indikator() {
    const { katalog, records } = await loadLpp();
    return { indikator: katalog.indikator.map((i) => ({ id: i.id, nama: i.nama, satuan: i.satuan, deskripsi: i.deskripsi, tahun: Object.keys(records[i.id]).sort() })),
      catatan: katalog.catatan.daftar, sumber: katalog.sumber };
  },
  async ambil_indikator({ id, tahun_awal, tahun_akhir }) {
    const { katalog, records } = await loadLpp();
    const ind = katalog.indikator.find((i) => i.id === low(id)) || katalog.indikator.find((i) => low(i.nama).includes(low(id)) || i.id.includes(low(id).replace(/\s+/g, "_")));
    if (!ind) throw new Error(`Indikator "${id}" tidak ditemukan. Panggil daftar_indikator.`);
    const per = Object.entries(records[ind.id]).filter(([y]) => (!tahun_awal || y >= String(tahun_awal)) && (!tahun_akhir || y <= String(tahun_akhir)))
      .sort(([a], [b]) => a.localeCompare(b)).map(([y, r]) => ({ tahun: y, ...slimRecord(r) }));
    return { id: ind.id, nama: ind.nama, satuan: ind.satuan, deskripsi: ind.deskripsi, periode: per };
  },
  async cari_catatan({ kata }) {
    const { katalog, records } = await loadLpp();
    const q = low(kata), hits = [];
    for (const t of katalog.catatan.daftar) if (low(t).includes(q)) hits.push({ dari: "catatan data", teks: t });
    for (const [id, years] of Object.entries(records)) {
      for (const [y, r] of Object.entries(years)) {
        for (const t of [r.keterangan, r.info, r.asumsi, r.tidak_sebanding, ...(r.perbedaan || [])]) {
          if (t && low(t).includes(q)) hits.push({ dari: `${id} ${y}`, teks: t });
        }
      }
    }
    return { jumlah: hits.length, hasil: hits.slice(0, 15) };
  },
  async ringkasan_grace({ kanwil }) {
    const g = await loadGrace();
    const w = findKw(g, kanwil);
    if (kanwil && !w) throw new Error(`Kanwil "${kanwil}" tidak ditemukan. Pilihan: ${g.kanwil.map((x) => x.nama).join(", ")}`);
    const s = series(w ? g.kantor.filter((k) => k.w === w.kode) : g.kantor);
    return { cakupan: w ? `Kanwil ${w.nama}` : "Nasional", sumber: g.sumber,
      periode: g.periode.map((p, i) => ({ tahun: p.label, blth: p.blth, tk_aktif: s.a[i], tk_grace: s.g[i], tk_membayar: s.a[i] - s.g[i], rasio_grace: r4(s.a[i] ? s.g[i] / s.a[i] : null) })),
      definisi: g.definisi, catatan: g.catatan };
  },
  async bandingkan_kanwil_grace({ dari, ke }) {
    const g = await loadGrace();
    const a = yi(g, dari), b = yi(g, ke);
    return { dari, ke, kanwil: byKanwil(g.kantor, g.kanwil, a, b).sort((x, y) => (y.dpp ?? 0) - (x.dpp ?? 0))
      .map((w) => ({ kanwil: w.nama, jumlah_kantor: w.n, ...metr(w), porsi_kenaikan_grace_nasional: r4(w.share) })),
      nasional: metr(compare(series(g.kantor), a, b)) };
  },
  async peringkat_kantor_grace({ dari, ke, metrik, urutan = "terbesar", n = 10, kanwil, tanda }) {
    const g = await loadGrace();
    const a = yi(g, dari), b = yi(g, ke), w = findKw(g, kanwil);
    const key = { tambahan_grace: "dg", rasio_akhir: "rB", perubahan_rasio: "dpp", tk_aktif_akhir: "aB", pertumbuhan_membayar: "gp", tk_grace_akhir: "gB" }[metrik] || "dg";
    let rows = g.kantor.filter((k) => !w || k.w === w.kode).map((k) => { const m = compare(k, a, b); return { k, m, f: flagsOf(m) }; })
      .filter((x) => x.m.aB > 0 && x.m[key] != null && (!["rB", "dpp", "gp"].includes(key) || x.m.aB >= 5000));
    if (tanda) rows = rows.filter((x) => x.f.includes(tanda));
    rows.sort((x, y) => (urutan === "terkecil" ? 1 : -1) * (x.m[key] - y.m[key]));
    return { dari, ke, metrik, catatan: "Metrik rasio hanya untuk kantor dengan TK aktif minimal 5.000.", jumlah_kandidat: rows.length,
      kantor: rows.slice(0, Math.min(25, Math.max(1, n))).map(({ k, m, f }) => ({ kode: k.k, nama: k.n, kanwil: kwName(g, k.w), kelas: k.kl, ...metr(m), tanda: f.map((x) => FLAGS[x].label) })) };
  },
  async detail_kantor_grace({ kata }) {
    const g = await loadGrace();
    const q = low(kata);
    const hits = g.kantor.filter((k) => low(k.k) === q).concat(g.kantor.filter((k) => low(k.k) !== q && low(k.n).includes(q))).slice(0, 3);
    if (!hits.length) throw new Error(`Kantor "${kata}" tidak ditemukan.`);
    return { kantor: hits.map((k) => ({ kode: k.k, nama: k.n, kanwil: kwName(g, k.w), kelas: k.kl, kode_induk: k.c,
      periode: g.periode.map((p, i) => ({ tahun: p.label, tk_aktif: k.a[i], tk_grace: k.g[i], tk_membayar: k.a[i] - k.g[i], rasio_grace: r4(k.a[i] ? k.g[i] / k.a[i] : null) })),
      tanda_2025_ke_2026: flagsOf(compare(k, 1, 2)).map((x) => FLAGS[x].label) })) };
  },
  async hitung({ ekspresi }) {
    const e = String(ekspresi).replace(/,/g, ".");
    if (!/^[\d+\-*/().\s]+$/.test(e)) throw new Error("Ekspresi hanya boleh berisi angka, + - * / dan kurung.");
    const v = Function(`"use strict"; return (${e});`)();
    if (!Number.isFinite(v)) throw new Error("Hasil tidak terhingga atau bukan angka.");
    return { ekspresi, hasil: Math.round(v * 1e6) / 1e6 };
  },
};

/** Jalankan satu tool; galat dikembalikan sebagai teks agar model bisa memperbaiki panggilannya. */
export async function runTool(name, argsText) {
  let args = {};
  try { args = argsText ? JSON.parse(argsText) : {}; } catch { return JSON.stringify({ galat: "Argumen bukan JSON yang sah." }); }
  if (!IMPL[name]) return JSON.stringify({ galat: `Tool ${name} tidak dikenal.` });
  try { return JSON.stringify(await IMPL[name](args)); } catch (e) { return JSON.stringify({ galat: e.message }); }
}

export const TOOL_LABEL = {
  ...LABEL_EXTRA,
  daftar_indikator: "Membaca daftar indikator LPP", ambil_indikator: "Mengambil angka indikator LPP", cari_catatan: "Mencari catatan data",
  ringkasan_grace: "Merangkum TK grace", bandingkan_kanwil_grace: "Membandingkan kanwil", peringkat_kantor_grace: "Menyusun peringkat kantor",
  detail_kantor_grace: "Membuka detail kantor", hitung: "Menghitung",
};
