// Bagian tampilan kunci target yang dipakai halaman Nasional (panel kunci) dan Breakdown (ringkasan + kunci kantor).
import { val, full, esc } from "../core/fmt.js";

const SVG = (p) => `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true">${p}</svg>`;
export const GEMBOK = SVG('<rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V8a4 4 0 018 0v3"/>');
export const LEPAS = SVG('<rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V8a4 4 0 017.5-2"/>');

const SUMBER = {
  ICK: "ICK", isian: "isian Anda", proyeksi: "proyeksi (dilepas)", "komposisi TK total": "mengikuti komposisi TK total",
  "jumlah bagian": "jumlah bagiannya",
};
export const sumberLabel = (s) => SUMBER[s] || s || "-";
/** Bagian yang tidak dikunci tetapi ikut total di atasnya disebut menyesuaikan, bukan dilepas. */
export const ikut = (s) => /^bagian|komposisi/.test(s || "");

/** Satu baris tabel kunci: nama, proyeksi, ICK, target dipakai, tombol Dikunci/Dilepas, dan isian angka (opsional). */
export function barisKunci({ p, s, nama, target, proy, ick, dikunci, sumber, satuan, tingkat = 0, ubah = true }) {
  const step = satuan === "rupiah" ? 1e9 : 1000, pad = tingkat ? ` style="padding-left:${12 + tingkat * 18}px"` : "";
  const nm = tingkat ? esc(nama) : `<b>${esc(nama)}</b>`;
  const status = ubah ? `<button class="nb kt" data-p="${p}" data-s="${s}" data-v="${Math.round(target)}" aria-pressed="${dikunci}">` +
    `${dikunci ? GEMBOK + "Dikunci" : LEPAS + "Dilepas"}</button>` : `<span class="sm">${dikunci ? GEMBOK + " dikunci" : ikut(sumber) ? "menyesuaikan" : "dilepas"}</span>`;
  const isi = ubah ? `<td><input class="kin" type="number" min="0" step="${step}" data-p="${p}" data-s="${s}" aria-label="Kunci ${esc(nama)}" ` +
    `value="${dikunci && sumber === "isian" ? Math.round(target) : ""}" placeholder="kosong = bawaan"></td>` : "";
  return `<tr><td class="l"${pad}>${nm}</td><td>${val(proy, satuan)}</td><td>${ick == null ? "-" : val(ick, satuan)}</td>` +
    `<td><b title="${esc(full(target, satuan))}">${val(target, satuan)}</b><br><span class="sm">${esc(sumberLabel(sumber))}</span></td>` +
    `<td>${status}</td>${isi}</tr>`;
}
