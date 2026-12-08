// Pengaturan asisten AI. API key hanya disimpan terenkripsi (lihat scripts/enkripsi_key.mjs);
// pengguna membuka kuncinya dengan kata sandi asisten, yang diingat di browser masing-masing.

export const BASE_URL = "https://api.kelontongai.id/v1";
export const MODEL = "deepseek-v4.1-flash";

/** Hasil scripts/enkripsi_key.mjs. Ganti bila key atau kata sandi berubah. */
export const KEY_TERENKRIPSI = {"v":1,"iter":250000,"salt":"llA5jkMDLjvVEpnTKOfRDQ==","iv":"dV/XIiFTh3Bef6+R","ct":"bbIn9/4JH6AaO2BzlFJlWMbhCeLkb3PDvJleD0Y30++ND4nYqZX4JAHPqXjqOBTqM1yRCwlBecs7Gk1zreDHKPTGLyo3"};

/** Batas putaran pemanggilan tool per pertanyaan, agar tidak berputar tanpa henti. */
export const MAX_PUTARAN = 6;

export const SARAN = [
  "Berapa rasio grace BPU nasional 2026 dan bagaimana trennya?",
  "Kanwil mana yang paling memburuk rasio grace-nya dari 2025 ke 2026?",
  "Tampilkan 5 kantor dengan tambahan TK grace terbesar",
  "Bandingkan tenaga kerja aktif 2023 sampai 2025 dan sebutkan sumbernya",
];
