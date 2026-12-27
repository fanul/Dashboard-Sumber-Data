// Format angka dan teks. Fungsi murni, tanpa DOM.
export const BLN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

export const nf = (v, d = 0) => v.toLocaleString("id-ID", { minimumFractionDigits: d, maximumFractionDigits: d });
const ENT = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (m) => ENT[m]);

/** Angka ringkas seperti dasbor utama: "46,71 juta" atau "Rp119,79 T". Nilai dari file ini tidak pernah kosong. */
export function short(v, satuan) {
  if (v == null || Number.isNaN(v)) return "-";
  if (satuan === "rupiah") return Math.abs(v) < 1e12 ? `Rp${nf(v / 1e9)} M` : `Rp${nf(v / 1e12, 2)} T`;
  return Math.abs(v) >= 1e6 ? `${nf(v / 1e6, 2)} juta` : nf(v);
}

/** Angka lengkap untuk tooltip, pop up, dan CSV. */
export const full = (v, satuan) => (v == null ? "-" : satuan === "rupiah" ? `Rp${nf(v)}` : nf(v));

/** Label sumbu: "20 jt", "Rp50 T". */
export function axis(v, satuan) {
  if (satuan === "rupiah") return v === 0 ? "0" : v < 1e12 ? `Rp${nf(v / 1e9)} M` : `Rp${nf(v / 1e12, v % 1e12 ? 1 : 0)} T`;
  return v >= 1e6 ? `${nf(v / 1e6, v % 1e6 ? 1 : 0)} jt` : v >= 1e3 ? `${nf(v / 1e3)} rb` : nf(v);
}

/** Label titik grafik, satu desimal: "46,7 jt", "Rp1,6 T". */
export function lab(v, satuan) {
  if (satuan === "rupiah") return Math.abs(v) < 1e12 ? `Rp${nf(v / 1e9)} M` : `Rp${nf(v / 1e12, 1)} T`;
  return Math.abs(v) >= 1e6 ? `${nf(v / 1e6, 1)} jt` : Math.abs(v) >= 1e3 ? `${nf(v / 1e3)} rb` : nf(v);
}

/** Pertumbuhan relatif bertanda: 0.151 menjadi "+15,1%". */
export function growth(v) {
  if (v == null || !Number.isFinite(v)) return "-";
  return v === 0 ? "0%" : `${v > 0 ? "+" : "−"}${nf(Math.abs(v) * 100, 1)}%`;
}

/** Selisih bertanda: +1.234 atau −1.234. */
export const signed = (v, fn) => (v == null ? "-" : v === 0 ? "0" : `${v > 0 ? "+" : "−"}${fn(Math.abs(v))}`);

export const csvCell = (v) => {
  if (typeof v === "number") return Number.isFinite(v) ? String(v).replace(".", ",") : "";
  const s = String(v ?? "");
  return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
