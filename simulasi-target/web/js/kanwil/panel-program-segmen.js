// Bagian panel "Target tiap kanwil per program": setiap program wajib dibedah per segmen (PPU, PBPU, PMI; Jakon di TK total KPJ).
// Pilih satu program, lihat komposisi segmen tiap kanwil dan tabel target per segmen. Angka dari /api/kanwil-program.
import { val, full, pct, esc } from "../core/fmt.js";
import { PASTEL } from "../ui/icons.js";
import { tipAttr } from "./panel-grafik.js";

export const SEG = { PPU: ["Penerima upah", "ungu"], PBPU: ["Bukan penerima upah", "oranye"], PMI: ["Pekerja migran", "pink"], Jakon: ["Jasa konstruksi", "kuning"] };
const TOMBOL = { tk_jkk: "TK total KPJ", tk_jht: "TK JHT", tk_jp: "TK JP", iuran: "Iuran" };
const naik = (a, b) => (a > 0 ? `${b >= a ? "+" : "−"}${pct(Math.abs(b / a - 1), 1)}` : "-");
const nama = (p) => p.nama;

/** Segmen satu kanwil pada satu program, dengan Jakon di akhir untuk TK total KPJ. */
export function segmenKanwil(p, x) {
  const s = x.segmen.map((b) => ({ ...b }));
  if (p.jakon && x.target_jakon > 0) s.push({ kode: "Jakon", nama: "Jasa konstruksi", realisasi: 0, baseline: x.baseline_jakon ?? 0, target: x.target_jakon });
  return s;
}

export function renderSegmen(el, p, idx, ps) {
  const kode = [...new Set(p.kanwil.flatMap((x) => segmenKanwil(p, x).map((b) => b.kode)))], s = p.satuan;
  const tombol = ps.map((q, i) => `<button class="nb" data-prog="${i}" aria-pressed="${i === idx}">${esc(TOMBOL[q.key] || nama(q))}</button>`).join("");
  const bar = p.kanwil.map((x) => {
    const sg = segmenKanwil(p, x), tot = sg.reduce((t, b) => t + b.target, 0) || 1;
    const seg = sg.filter((b) => b.target > 0).map((b) => `<i class="hit" ${tipAttr({ title: `${x.kanwil}: ${SEG[b.kode]?.[0] || b.kode}`, rows: [{ label: "Realisasi", value: b.kode === "Jakon" ? "-" : val(b.realisasi, s) }, { label: "Baseline", value: val(b.baseline, s) },
      { color: PASTEL[SEG[b.kode]?.[1] || "ungu"].aksen, label: "Target", value: val(b.target, s) }, { label: "Porsi di kanwil", value: pct(b.target / tot, 1) }] })} style="flex:${b.target / tot};background:${PASTEL[SEG[b.kode]?.[1] || "ungu"].aksen}">${b.target / tot >= 0.1 ? pct(b.target / tot, 0) : ""}</i>`).join("");
    return `<div class="ks-row kw-ks-row"><b>${esc(x.kanwil)}</b><div class="ks-bar">${seg}</div><span>${val(x.target_total, s)}</span></div>`;
  }).join("");
  const lg = `<div class="ks-leg">${kode.map((k) => `<span><i style="background:${PASTEL[SEG[k]?.[1] || "ungu"].aksen}"></i>${esc(SEG[k]?.[0] || k)}</span>`).join("")}</div>`;
  const rows = p.kanwil.map((x) => {
    const sg = Object.fromEntries(segmenKanwil(p, x).map((b) => [b.kode, b]));
    return `<tr><td class="l">${esc(x.kanwil)}</td>${kode.map((k) => (sg[k] ? `<td title="${esc(full(sg[k].target, s))}"><b>${val(sg[k].target, s)}</b> <span class="sm">${k === "Jakon" ? "" : naik(sg[k].realisasi, sg[k].target)}</span></td>` : "<td>-</td>")).join("")}<td><b>${val(x.target_total, s)}</b></td></tr>`;
  }).join("");
  const nas = Object.fromEntries(p.segmen_nasional.map((b) => [b.kode, b]));
  const foot = `<tr><td class="l"><b>Nasional</b></td>${kode.map((k) => `<td><b>${nas[k] ? val(nas[k].target, s) : p.jakon && k === "Jakon" ? val(p.total.target_jakon, s) : "-"}</b></td>`).join("")}<td><b>${val(p.total.target_total, s)}</b></td></tr>`;
  const catatan = p.segmen_nasional.length < 3 ? `<p class="sm">${esc(nama(p))} hanya memuat segmen penerima upah: data kantor mencatat peserta bukan penerima upah dan pekerja migran JP sebesar nol.</p>` : "";
  el.innerHTML = `<div class="rg pk-ctl" role="group" aria-label="Program yang dibedah per segmen">${tombol}</div>${bar}${lg}${catatan}` +
    `<div class="scroll"><table class="tbl dtbl"><thead><tr><th class="l">Kanwil</th>${kode.map((k) => `<th>${esc(SEG[k]?.[0] || k)}</th>`).join("")}<th>Total</th></tr></thead><tbody>${rows}</tbody><tfoot>${foot}</tfoot></table></div>` +
    `<p class="sm">Segmen kanwil = jumlah target segmen semua kantornya (pembagian per segmen dan pemeriksaan dari bawah sama seperti halaman Breakdown). Angka kecil: kenaikan dari realisasi segmen itu.</p>`;
}
