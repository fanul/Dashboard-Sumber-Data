// Nama cara proyeksi komponen peserta (stats/komponen.py CARA_LAJU dan CARA_BARU) dalam kalimat biasa.
export const CARA = { terakhir: "angka terakhir", rata3: "rata-rata 3 tahun", tren: "tren garis lurus" };

/** "laju keluar rata-rata 3 tahun, peserta baru tren garis lurus" */
export const caraTeks = (c) => `laju keluar ${CARA[c[0]]}, peserta baru ${CARA[c[1]]}`;
