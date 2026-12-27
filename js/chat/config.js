// Pengaturan asisten AI. API key tidak ditulis di repo: GitHub Actions mengisi js/chat/env.js
// dari secret ASISTEN_API_KEY saat deploy (lihat .github/workflows/pages.yml).

export { API_KEY } from "./env.js";
export const BASE_URL = "https://api.kelontongai.id/v1";
export const MODEL = "deepseek-v4.1-flash";

/** Batas putaran pemanggilan tool per pertanyaan, agar tidak berputar tanpa henti. */
export const MAX_PUTARAN = 6;

export const SARAN = [
  "Berapa rasio grace BPU nasional 2026 dan bagaimana trennya?",
  "Kanwil mana yang paling memburuk rasio grace-nya dari 2025 ke 2026?",
  "Tampilkan 5 kantor dengan tambahan TK grace terbesar",
  "Bandingkan tenaga kerja aktif 2023 sampai 2025 dan sebutkan sumbernya",
  "Berapa TK aktif JKK Penerima Upah di Jawa Barat per Desember 2026 dan berapa pertumbuhannya?",
  "Kanwil mana yang piutang iurannya paling banyak berstatus diragukan?",
];
