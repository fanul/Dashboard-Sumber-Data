// Info bubble pop up kantor: angka rinci dan riwayat untuk kartu program, sel segmen, dan sel atau batang skala usaha.
// id: "p|program", "s|program|segmen", "k|program|grup skala". Angka dari /api/kantor-rinci.
import { val, pct, growth } from "../core/fmt.js";
import { PASTEL } from "../ui/icons.js";

const NAMA = { tk_jkk: "TK JKK", tk_jht: "TK JHT", tk_jp: "TK JP", iuran: "Iuran" };
const naik = (t, r) => (r > 0 && t != null ? t / r - 1 : null);

/** Rata-rata tumbuh per tahun dari tahun pertama yang berisi sampai realisasi terakhir. */
function rerata(th, v) {
  const i = v.findIndex((x) => x > 0), n = v.length - 1 - i;
  return i < 0 || n < 1 || !(v.at(-1) > 0) ? null : (v.at(-1) / v[i]) ** (1 / n) - 1;
}

function riwayat(th, v, s) {
  return th.map((t, i) => ({ label: `Realisasi ${t}`, value: val(v[i], s), color: PASTEL.ungu.aksen }));
}

function isi(p, judul, x, tambah, note) {
  const s = p.satuan, th = p.tahun_riwayat, v = x.riwayat, t = p.tahun_target;
  const rows = [{ label: `Target ${t}`, value: val(x.target, s), color: PASTEL.oranye.aksen }, ...tambah];
  if (v) {
    rows.push({ label: "Perlu naik", value: growth(naik(x.target, v.at(-1))) },
      { label: "Tumbuh tahun lalu", value: growth(naik(v.at(-1), v.at(-2))) },
      { label: `Rata-rata tumbuh ${th[0]}–${th.at(-1)}`, value: growth(rerata(th, v)) }, ...riwayat(th, v, s));
  }
  return { title: judul, wide: true, rows, note, spark: v ? { tahun: th, nilai: v, target: { tahun: t, nilai: x.target } } : null };
}

export function infoTip(d, id) {
  const [jenis, key, kode] = id.split("|"), p = d.program.find((x) => x.key === key), s = p.satuan;
  p.tahun_target = d.tahun;
  if (jenis === "p") {
    const jk = p.target_total - p.target;
    return isi(p, `${NAMA[key]} · seluruh kantor ini`, { target: p.target, riwayat: p.riwayat }, [
      ...(jk > 0 ? [{ label: "Ditambah target Jakon", value: val(jk, s) }, { label: "Target total", value: val(p.target_total, s) }] : []),
      { label: "Baseline (tren tanpa usaha tambahan)", value: val(p.baseline, s) },
      { label: "Tambahan dari gap nasional", value: val(p.alokasi_gap, s) },
      { label: "Porsi nasional", value: pct(p.porsi, 3) },
      { label: `Model kantor (MAPE)`, value: `${p.model} (${pct(p.mape, 1)})` }],
    jk > 0 ? "Perlu naik dan riwayat untuk non-Jakon; data kantor tidak memuat peserta Jakon." : "Target = baseline + tambahan dari gap nasional.");
  }
  if (jenis === "s") {
    const x = p.segmen.find((y) => y.kode === kode);
    if (kode === "Jakon") {
      return { title: `${NAMA[key]} · ${x.nama}`, rows: [{ label: `Target ${d.tahun}`, value: val(x.target, s) },
        { label: "Proyeksi Jakon kantor", value: val(x.baseline, s) }], note: "Data kantor tidak memuat peserta Jakon, jadi riwayatnya tidak ada." };
    }
    return isi(p, `${NAMA[key]} · ${x.nama}`, x, [{ label: "Baseline segmen", value: val(x.baseline, s) },
      { label: "Tambahan dari gap", value: val(x.target - x.baseline, s) }], "Garis ungu: realisasi Desember. Titik oranye: target.");
  }
  const x = p.skala.find((y) => y.kode === kode);
  return isi(p, `${NAMA[key]} · skala ${x.nama}`, x, [{ label: `Porsi ${p.skala_dari === "PU" ? "dari PU" : "dari total"} ${p.tahun_realisasi}`, value: pct(x.porsi, 1) }],
    `Target = target ${p.skala_dari === "PU" ? "PU" : "total"} kantor x porsi ini. Garis ungu: realisasi Desember. Titik oranye: target.`);
}
