// Putaran percakapan dengan tool calling (format chat completions yang kompatibel dengan OpenAI).
import { API_KEY, BASE_URL, MAX_PUTARAN } from "./config.js";
import { getModel } from "./model.js";
import { TOOLS, runTool } from "./tools.js";
import { pageContext } from "./data.js";

const SYSTEM = () => [
  "Anda asisten data untuk dasbor Sumber Data BPJS Ketenagakerjaan. Jawab dalam bahasa Indonesia yang lugas dan profesional.",
  "Selalu kumpulkan angka lewat tool sebelum menjawab; jangan menebak atau mengarang angka, sumber, maupun halaman LPP.",
  "Ada empat sumber berbeda: (1) angka LPP, laporan resmi tahunan 2014 sampai 2025 (tool daftar_indikator, ambil_indikator, cari_catatan); (2) data internal MIS TK grace BPU (tool *_grace); (3) komposisi TK aktif per segmen, program, skala usaha, kanwil, dan kantor, Desember 2022 sampai 2026 (tool komposisi_tk); (4) data bulanan Januari 2016 sampai Desember 2026: TK aktif, TK keluar, penerimaan iuran, dan piutang per segmen, wilayah, skala usaha (tool monitoring_bulanan). Sebutkan sumbernya di setiap jawaban dan jangan mencampur sumber tanpa menyebut bedanya; angka LPP, komposisi, dan bulanan bisa berbeda definisi.",
  "Untuk data bulanan: TK keluar dan iuran tampak kumulatif dari Januari; piutang tidak punya segmen dan hanya ada pada 51 bulan; baca field catatan di hasil tool dan sampaikan bila relevan.",
  "Pakai tool hitung untuk selisih, persentase, dan pertumbuhan. Rasio dari tool berbentuk pecahan; tulis sebagai persen dengan satu desimal.",
  "Tulis angka dengan format Indonesia (titik pemisah ribuan, koma desimal). Jangan memakai tanda pisah panjang; pakai koma atau kalimat baru.",
  "Kalau data tidak ada atau ada catatan perbedaan antartahun, katakan dengan jelas. Jawaban ringkas: angka kunci dulu, lalu penjelasan singkat, lalu sumber.",
  pageContext(),
].join("\n");

let history = [];

export const resetHistory = () => { history = []; };

async function call(messages, signal) {
  const key = API_KEY;
  if (!key) throw new Error("API key asisten belum terpasang di situs ini. Isi secret ASISTEN_API_KEY di GitHub lalu deploy ulang.");
  let res;
  try {
    res = await fetch(`${BASE_URL}/chat/completions`, {
      method: "POST", signal,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify({ model: getModel(), messages, tools: TOOLS, tool_choice: "auto", temperature: 0.2 }),
    });
  } catch (e) {
    if (e.name === "AbortError") throw e;
    throw new Error("Tidak bisa menghubungi layanan AI. Periksa koneksi, atau layanan menolak permintaan dari browser (CORS).");
  }
  if (res.status === 401 || res.status === 403) throw new Error("API key ditolak layanan AI (HTTP " + res.status + ").");
  if (!res.ok) throw new Error(`Layanan AI membalas galat HTTP ${res.status} untuk model ${getModel()}. Coba pilih model lain di bagian atas panel.`);
  const data = await res.json();
  const msg = data.choices?.[0]?.message;
  if (!msg) throw new Error("Balasan layanan AI kosong.");
  return msg;
}

/**
 * Kirim pertanyaan dan jalankan tool sampai model memberi jawaban akhir.
 * onStep({ tool, args }) dipanggil setiap kali tool dijalankan, untuk ditampilkan di UI.
 */
export async function ask(text, { onStep = () => {}, signal } = {}) {
  history.push({ role: "user", content: text });
  for (let i = 0; i < MAX_PUTARAN; i++) {
    const msg = await call([{ role: "system", content: SYSTEM() }, ...history], signal);
    const calls = msg.tool_calls || [];
    history.push({ role: "assistant", content: msg.content ?? "", ...(calls.length ? { tool_calls: calls } : {}) });
    if (!calls.length) return msg.content || "(tidak ada jawaban)";
    for (const c of calls) {
      onStep({ tool: c.function?.name, args: c.function?.arguments });
      const out = await runTool(c.function?.name, c.function?.arguments);
      history.push({ role: "tool", tool_call_id: c.id, content: out });
    }
  }
  return "Saya sudah mengumpulkan data beberapa kali tetapi belum sampai ke jawaban akhir. Coba persempit pertanyaannya.";
}

/** Batalkan pertanyaan terakhir dari riwayat (misalnya setelah galat jaringan). */
export function dropLast() {
  while (history.length && history[history.length - 1].role !== "user") history.pop();
  history.pop();
}
