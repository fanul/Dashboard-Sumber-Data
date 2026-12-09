// Isi pop up kantor dalam satu klik: kartu target semua program, matriks program x segmen, dan target per skala usaha
// (batang komposisi dan matriks skala x program). Angka dari /api/kantor-rinci (services/kantor_rinci.py).
import { val, pct, esc, growth } from "../core/fmt.js";
import { PASTEL, WARNA } from "../ui/icons.js";
import { bindTips } from "../ui/tip.js";
import { infoTip } from "./kantor-rinci-tip.js";

const SEGS = [["PPU", "Penerima upah"], ["PBPU", "Bukan penerima upah"], ["PMI", "Pekerja migran"], ["Jakon", "Jasa konstruksi"]];
const SK = { "PU-1": "ungu", "PU-2": "biru", "PU-3": "cyan", "PU-4": "hijau", "PU-5": "kuning", BPU: "oranye", TKI: "pink" };
const URUT = Object.keys(SK);
const SINGKAT = { BPU: "BPU", TKI: "PMI" };
export const PENDEK = { tk_jkk: "TK JKK", tk_jht: "TK JHT", tk_jp: "TK JP", iuran: "Iuran" };
const naik = (t, r) => (r > 0 && t != null ? t / r - 1 : null);
const warna = (p) => PASTEL[WARNA[p.key]];
const gaya = (c) => `style="--ka:${c.aksen};--kt:${c.latar}"`;

function kartu(p, aktif) {
  const s = p.satuan, n = naik(p.target, p.realisasi), isi = p.target > 0 ? Math.min(p.realisasi / p.target, 1) : 0;
  const jk = p.target_total - p.target;
  return `<article class="kr-card${aktif ? " on" : ""}" ${gaya(warna(p))} data-tip="p|${p.key}" tabindex="0">` +
    `<header><i class="kr-dot"></i>${esc(PENDEK[p.key] || p.nama)}${aktif ? `<span class="kr-tag">sedang tampil</span>` : ""}</header>` +
    `<b class="kr-big">${val(p.target_total, s)}</b>` +
    (jk > 0 ? `<small>non-Jakon ${val(p.target, s)} + Jakon ${val(jk, s)}</small>` : `<small>target ${p.tahun_target}</small>`) +
    `<div class="kr-bar" role="img" aria-label="Realisasi ${pct(isi, 0)} dari target"><i style="width:${(isi * 100).toFixed(1)}%"></i></div>` +
    `<small>Realisasi ${p.tahun_realisasi}: <b>${val(p.realisasi, s)}</b> (${pct(isi, 0)})</small>` +
    `<small>Perlu naik <b>${growth(n)}</b>${p.dikunci ? " · dikunci" : ""}</small></article>`;
}

/** Sel target dengan dua catatan: kenaikan yang diperlukan dan pertumbuhan tahun lalu. */
function sel(t, real, lalu, s, acuan, tip, cls = "") {
  if (t == null) return `<td class="kr-nil">-</td>`;
  const n = naik(t, real), l = naik(real, lalu), berat = n != null && acuan != null && n > acuan + 0.005;
  return `<td class="kr-hit ${cls}" data-tip="${tip}" tabindex="0"><b>${val(t, s)}</b>` + (n == null ? "" : `<small class="${berat ? "kr-berat" : "kr-ringan"}">perlu ${growth(n)}</small>`) +
    (l == null ? "" : `<small>tahun lalu ${growth(l)}</small>`) + `</td>`;
}

/** Sel skala: target dan pertumbuhan tahun lalu, hijau bila sudah secepat kenaikan yang diperlukan programnya. */
function selSkala(x, s, perlu, key) {
  if (!x) return `<td class="kr-nil">-</td>`;
  const l = naik(x.realisasi, x.lalu);
  return `<td class="kr-hit" data-tip="k|${key}|${x.kode}" tabindex="0"><b>${val(x.target, s)}</b><small>realisasi ${val(x.realisasi, s)}</small>` +
    (l == null ? "" : `<small class="${perlu != null && l >= perlu ? "kr-ringan" : "kr-berat"}">tahun lalu ${growth(l)}</small>`) + `</td>`;
}

function matriksSegmen(d) {
  const cols = SEGS.filter(([k]) => d.program.some((p) => p.segmen.some((x) => x.kode === k)));
  const rows = d.program.map((p) => {
    const acuan = naik(p.target, p.realisasi), m = Object.fromEntries(p.segmen.map((x) => [x.kode, x]));
    return `<tr><th scope="row" ${gaya(warna(p))}><i class="kr-dot"></i>${esc(PENDEK[p.key])}</th>` +
      cols.map(([k]) => (m[k] ? sel(m[k].target, m[k].realisasi, m[k].lalu, p.satuan, acuan, `s|${p.key}|${k}`) : `<td class="kr-nil">-</td>`)).join("") +
      sel(p.target_total, p.target_total === p.target ? p.realisasi : null, p.target_total === p.target ? p.riwayat.at(-2) : null, p.satuan, null, `p|${p.key}`, "kr-tot") + `</tr>`;
  }).join("");
  return `<div class="scroll"><table class="kr-mx"><thead><tr><th>Program</th>${cols.map(([, n]) => `<th>${n}</th>`).join("")}<th>Target total</th></tr></thead>` +
    `<tbody>${rows}</tbody></table></div><p class="sm">"Perlu" = target dibanding realisasi ${d.program[0].tahun_realisasi}. ` +
    `Merah muda bila segmen perlu naik lebih cepat dari programnya; hijau bila lebih ringan.</p>`;
}

function komposisi(p) {
  const tot = p.skala.reduce((a, x) => a + x.target, 0);
  if (!tot) return "";
  const seg = [...p.skala].sort((a, b) => URUT.indexOf(a.kode) - URUT.indexOf(b.kode)).map((x) => {
    const w = x.target / tot, c = PASTEL[SK[x.kode] || "ungu"];
    return `<i style="width:${(w * 100).toFixed(2)}%;background:${c.aksen}" data-tip="k|${p.key}|${x.kode}">` +
      `${w >= 0.09 ? `<span>${esc(SINGKAT[x.kode] || x.nama)} ${pct(w, 0)}</span>` : ""}</i>`;
  }).join("");
  return `<div class="kr-stk-row"><span>${esc(PENDEK[p.key])}<small>${p.skala_dari === "PU" ? "target PU" : "target total"} ${val(tot, p.satuan)}</small></span>` +
    `<div class="kr-stk">${seg}</div></div>`;
}

function matriksSkala(d) {
  const ps = d.program.filter((p) => p.skala.length);
  if (!ps.length) return `<p class="sm">Data kantor ini tidak memuat skala usaha.</p>`;
  const ada = URUT.filter((k) => ps.some((p) => p.skala.some((x) => x.kode === k)));
  const nama = (k) => ps.flatMap((p) => p.skala).find((x) => x.kode === k).nama;
  const perlu = (p) => { const a = p.skala.reduce((t, x) => t + x.target, 0), b = p.skala.reduce((t, x) => t + x.realisasi, 0); return naik(a, b); };
  const rows = ada.map((k) => `<tr><th scope="row"><i class="kr-dot" style="background:${PASTEL[SK[k]].aksen}"></i>${esc(nama(k))}</th>` +
    ps.map((p) => selSkala(p.skala.find((y) => y.kode === k), p.satuan, perlu(p), p.key)).join("") + `</tr>`).join("");
  return `<div class="kr-stks">${ps.map(komposisi).join("")}</div>` +
    `<div class="scroll"><table class="kr-mx"><thead><tr><th>Skala usaha</th>${ps.map((p) => `<th>${esc(PENDEK[p.key])}<small>perlu ${growth(perlu(p))}</small></th>`).join("")}</tr></thead>` +
    `<tbody>${rows}</tbody></table></div><p class="sm">${esc(d.skala_catatan)} Karena dibagi menurut porsi, kenaikan yang diperlukan sama ` +
    `untuk semua skala (di bawah nama program). Pertumbuhan tahun lalu hijau bila sudah secepat itu, merah muda bila masih kurang.</p>`;
}

/** HTML lengkap rincian semua program; `aktif` = indikator yang sedang tampil di halaman. */
export function rinciHtml(d, aktif) {
  d.program.forEach((p) => { p.tahun_target = d.tahun; });
  return `<section class="kr-sec"><h4>Target ${d.tahun} semua program</h4><div class="kr-grid">${d.program.map((p) => kartu(p, p.key === aktif)).join("")}</div></section>` +
    `<section class="kr-sec"><h4>Per segmen</h4>${matriksSegmen(d)}</section>` +
    `<section class="kr-sec"><h4>Per skala usaha</h4>${matriksSkala(d)}</section>`;
}

/** Isi #kr lalu pasang info bubble (angka rinci dan riwayat) di kartu, sel, dan batang. */
export function tampilRinci(el, d, aktif) {
  el.innerHTML = rinciHtml(d, aktif) + `<p class="sm">Arahkan kursor ke kartu, angka, atau batang untuk rincian dan riwayatnya.</p>`;
  bindTips(el, (id) => infoTip(d, id));
}

export const rinciMemuat = () => `<div class="kr-muat" aria-busy="true"><span></span><span></span><span></span><p class="sm">Menghitung target semua program, segmen, dan skala…</p></div>`;
