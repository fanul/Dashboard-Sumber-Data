// Pilihan model asisten: daftar diambil dari layanan AI (GET /models) dan pilihan pengguna disimpan di browser.
import { API_KEY, BASE_URL, MODEL } from "./config.js";

const KEY = "asisten-model";
const BUKAN_CHAT = /embed|whisper|tts|speech|dall|image|moderation|rerank|transcri|audio/i;
let daftar = [MODEL];

export function getModel() {
  try { return localStorage.getItem(KEY) || MODEL; } catch { return MODEL; }
}

export function setModel(id) {
  try { localStorage.setItem(KEY, id); } catch { /* penyimpanan browser tidak tersedia */ }
}

/** Daftar model saat ini; model terpilih selalu ikut agar tombol tidak kosong. */
export const daftarModel = () => [...new Set([MODEL, getModel(), ...daftar])].sort((a, b) => a.localeCompare(b));

/** Ambil model yang tersedia dari layanan AI. Gagal diam-diam: daftar bawaan tetap dipakai. */
export async function muatModel() {
  if (!API_KEY) return daftarModel();
  try {
    const res = await fetch(`${BASE_URL}/models`, { headers: { Authorization: `Bearer ${API_KEY}` } });
    if (!res.ok) throw new Error(String(res.status));
    const j = await res.json();
    const ids = (j.data || j.models || []).map((m) => (typeof m === "string" ? m : m.id || m.name)).filter((id) => id && !BUKAN_CHAT.test(id));
    if (ids.length) daftar = ids;
  } catch { /* daftar bawaan */ }
  return daftarModel();
}
