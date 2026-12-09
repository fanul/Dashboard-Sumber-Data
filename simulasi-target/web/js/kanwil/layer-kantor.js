// Kartu analisa unik satu kantor dari /api/analisa-layer: peluang menyentuh target resmi kini, dengan tuas utama, dan dengan semua tuas
// (hasil Monte Carlo dengan hasil alami ditambah tuas), lapis terikat per segmen, dan tindakan khusus kantor itu. Dipakai panel Kanwil
// dan pop up kantor di halaman Breakdown.
import { esc, nf, pct, short } from "../core/fmt.js";
import { PASTEL } from "../ui/icons.js";
import { baris } from "./panel-grafik.js";

const WARNA = { OK: "hijau", L5: "oranye", L34: "biru", L1: "pink", DATA: "kuning" };
const SEG = { PU: "Penerima upah (PPU)", BPU: "Bukan penerima upah (PBPU)" };

export function kartuKantor(d, kode) {
  const a = d.ringkas[kode], rows = d.kantor.filter((r) => r.kode === kode);
  if (!a) return `<p class="sm">Kantor ini tidak ada di analisa lima lapis (tidak punya target atau data TK JKK).</p>`;
  const b = [["Tanpa tuas (mengikuti tren)", a.peluang_kini, "ungu"], ["Dengan separuh tuas utama", a.peluang_separuh, "cyan"], ["Dengan tuas utama ke median", a.peluang_utama, "biru"], ["Dengan semua tuas ke median", a.peluang_semua, "hijau"]]
    .map(([n, v, c]) => baris(n, [{ nilai: v, c }], 1, pct(v, 0))).join("");
  const sg = rows.map((r) => `<tr><td class="l">${esc(SEG[r.segmen])}</td><td><span style="background:${PASTEL[WARNA[r.lapis]].latar};padding:2px 8px;border-radius:8px;font-weight:800;white-space:nowrap">${esc(d.lapis[r.lapis])}</span></td>` +
    `<td>${pct(r.cakupan, 0)}</td><td>${pct(r.churn, 0)}</td><td>${pct(r.akuisisi, 1)}</td></tr>`).join("");
  const r0 = rows[0], ctx = r0?.informal_pct == null ? "" : `<p class="sm">Konteks ${esc(r0.provinsi)}: pekerja informal ${nf(r0.informal_pct, 1)}%, TPT ${nf(r0.tpt_pct, 2)}%, ` +
    `rasio upah buruh dibanding UMP ${nf(r0.rasio_upah_ump, 2)}. Ini latar saja; korelasinya dengan churn kantor lemah.</p>`;
  const rek = a.rekomendasi.length ? `<ul class="sm" style="margin:6px 0 0 18px">${a.rekomendasi.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>` : `<p class="sm">Tidak ada tuas yang bisa dihitung: kolam kantor ini perlu dikoreksi lebih dulu.</p>`;
  const sel = a.kekurangan;
  return `<p class="sub">Target resmi ${short(a.target)}; bila tren berjalan tanpa usaha tambahan hasilnya sekitar ${short(a.alami_p50)} (${sel > 0 ? `kurang ${short(sel)}` : `lebih ${short(-sel)}`}). ` +
    `Dihitung untuk TK total KPJ (tanpa Jakon) target ${d.tahun_target} pada pengaturan bawaan. Tuas = kantor ini mencapai median segmennya untuk churn dan peserta baru; ini skenario, bukan jaminan.</p>${b}` +
    `<div class="scroll"><table class="tbl dtbl"><thead><tr><th class="l">Segmen</th><th>Lapis terikat</th><th>Cakupan</th><th>Churn</th><th>Peserta baru / kolam</th></tr></thead><tbody>${sg}</tbody></table></div>` +
    `<h4 class="ks-h">Tindakan untuk kantor ini</h4>${rek}${ctx}`;
}
