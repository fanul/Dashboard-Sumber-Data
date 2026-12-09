// Format angka dan teks. Fungsi murni, tanpa DOM.

export const nf = (v, d = 0) =>
  v.toLocaleString("id-ID", { minimumFractionDigits: d, maximumFractionDigits: d });

const ENT = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (m) => ENT[m]);

/** Angka ringkas seperti dasbor utama: 16,34 juta, atau angka lengkap di bawah satu juta. */
export function short(v) {
  if (v == null || Number.isNaN(v)) return "-";
  return Math.abs(v) >= 1e6 ? `${nf(v / 1e6, 2)} juta` : nf(v);
}

/** Angka ringkas untuk label grafik yang sempit: 1,2 jt, 511 rb, atau angka biasa. */
export function tiny(v) {
  if (v == null || Number.isNaN(v)) return "-";
  const a = Math.abs(v);
  if (a >= 1e6) return `${nf(v / 1e6, a >= 1e7 ? 1 : 2)} jt`;
  if (a >= 1e4) return `${nf(v / 1e3, 0)} rb`;
  return nf(v);
}

/** Persen dari pecahan: 0.2216 menjadi "22,2%". */
export const pct = (v, d = 1) => (v == null || !Number.isFinite(v) ? "-" : `${nf(v * 100, d)}%`);

/** Perubahan bertanda: +1.234 atau −1.234 (tanda minus asli). */
export function signed(v, fn = nf) {
  if (v == null || !Number.isFinite(v)) return "-";
  if (v === 0) return "0";
  return `${v > 0 ? "+" : "−"}${fn(Math.abs(v))}`;
}

/** Selisih rasio dalam poin persen: 0.073 menjadi "+7,3 pp". */
export const pp = (v) => (v == null || !Number.isFinite(v) ? "-" : `${signed(v * 100, (x) => nf(x, 1))} pp`);

/** Pertumbuhan relatif: 0.151 menjadi "+15,1%". */
export const growth = (v) => (v == null || !Number.isFinite(v) ? "-" : `${signed(v * 100, (x) => nf(x, 1))}%`);

/** Kelas warna untuk arah perubahan rasio grace: naik buruk (merah), turun biru. */
export function tone(v, eps = 0.005) {
  if (v == null || !Number.isFinite(v) || Math.abs(v) < eps) return "flat";
  return v > 0 ? "up" : "down";
}

/** Kelas warna untuk pertumbuhan yang baik bila naik (misalnya TK membayar). */
export function goodTone(v, eps = 0.005) {
  if (v == null || !Number.isFinite(v) || Math.abs(v) < eps) return "flat";
  return v > 0 ? "down" : "up";
}

/** Nilai CSV dengan angka lengkap (koma desimal, tanpa pemisah ribuan). */
export function csvCell(v) {
  if (typeof v === "number") return Number.isFinite(v) ? String(v).replace(".", ",") : "";
  const s = String(v ?? "");
  return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** Rupiah ringkas: Rp128,87 T, Rp512,3 M, atau angka penuh. */
export function rp(v) {
  if (v == null || !Number.isFinite(v)) return "-";
  const a = Math.abs(v);
  if (a >= 1e12) return `Rp${nf(v / 1e12, 2)} T`;
  if (a >= 1e9) return `Rp${nf(v / 1e9, 1)} M`;
  return `Rp${nf(v)}`;
}

/** Nilai ringkas sesuai satuan indikator (orang atau rupiah). */
export const val = (v, satuan) => (satuan === "rupiah" ? rp(v) : short(v));

/** Nilai penuh sesuai satuan, untuk dialog dan tooltip. */
export const full = (v, satuan) => (v == null || !Number.isFinite(v) ? "-" : satuan === "rupiah" ? `Rp${nf(v)}` : `${nf(v)} orang`);
