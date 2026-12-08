// Pilihan tahun simulasi untuk pemilih roda: dari tahun target pertama sampai tahun maksimum di config/app.json.
export const ICON_TAHUN = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/></svg>';

export function opsiTahun([awal, akhir]) {
  const out = [];
  for (let t = awal; t <= akhir; t++) out.push({ value: t, label: String(t), cari: t === awal ? "ICK" : "" });
  return out;
}
