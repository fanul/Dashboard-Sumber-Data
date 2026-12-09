// Panel "Target tiap kanwil per segmen dan skala usaha": batang komposisi (kelas ks- dari halaman Nasional), tabel kenaikan per
// segmen, dan tabel target per skala usaha. Angka dari skenario_kanwil.rinci (services/rinci_kanwil.py).
import { state } from "../core/state.js";
import { val, pct, esc } from "../core/fmt.js";
import { PASTEL } from "../ui/icons.js";
import { pasangTip, tipAttr } from "./panel-grafik.js";

const $ = (id) => document.getElementById(id);
const unit = () => (state.data.indikator === "iuran" ? "rupiah" : "orang");
const SEG = { PPU: ["Penerima upah", "ungu"], PBPU: ["Bukan penerima upah", "oranye"], PMI: ["Pekerja migran", "pink"], Total: ["Total", "ungu"] };
const SK = { "PU-1": "ungu", "PU-2": "biru", "PU-3": "cyan", "PU-4": "hijau", "PU-5": "kuning", BPU: "oranye", TKI: "pink" };
const lebar = "grid-template-columns:150px 1fr 110px";

const stack = (xs, warna, tip) => {
  const tot = xs.reduce((a, x) => a + x.target, 0) || 1;
  return `<div class="ks-bar">${xs.filter((x) => x.target > 0).map((x) => `<i class="hit" ${tipAttr(tip(x))} style="flex:${x.target / tot};background:${PASTEL[warna(x)].aksen}">${x.target / tot >= 0.08 ? pct(x.target / tot, 0) : ""}</i>`).join("")}</div>`;
};
const legenda = (items) => `<div class="ks-leg">${items.map(([c, t]) => `<span><i style="background:${PASTEL[c].aksen}"></i>${esc(t)}</span>`).join("")}</div>`;
const naik = (a, b) => (a > 0 ? `${b >= a ? "+" : "−"}${pct(Math.abs(b / a - 1), 1)}` : "-");

export function renderRinci() {
  const k = state.data.skenario_kanwil, s = unit(), rows = k.rinci || [];
  if (!rows.length) return void ($("rinci").innerHTML = `<p class="sub">Belum ada target kanwil untuk indikator ini.</p>`);
  const segKode = rows[0].segmen.map((x) => x.kode), skKode = [...new Set(rows.flatMap((r) => r.skala.map((x) => x.kode)))];
  const dariPU = rows[0].skala_dari === "PU";
  const barSeg = rows.map((r) => `<div class="ks-row" style="${lebar}"><b>${esc(r.kanwil)}</b>${stack(r.segmen, (x) => SEG[x.kode]?.[1] || "ungu", (x) => ({ title: `${r.kanwil}: ${SEG[x.kode]?.[0] || x.kode}`, rows: [{ label: "Realisasi", value: val(x.realisasi, s) }, { label: "Baseline", value: val(x.baseline, s) },
    { color: PASTEL[SEG[x.kode]?.[1] || "ungu"].aksen, label: "Target", value: val(x.target, s) }, { label: "Naik dari realisasi", value: naik(x.realisasi, x.target) }, { label: "Porsi di kanwil", value: pct(x.target / (r.target || 1), 1) }] }))}<span>${val(r.target, s)}</span></div>`).join("");
  const barSk = rows.map((r) => `<div class="ks-row" style="${lebar}"><b>${esc(r.kanwil)}</b>${stack(r.skala, (x) => SK[x.kode] || "ungu", (x) => ({ title: `${r.kanwil}: ${x.nama}`, rows: [{ label: "Realisasi", value: val(x.realisasi, s) }, { label: "Porsi realisasi", value: pct(x.porsi, 1) },
    { color: PASTEL[SK[x.kode] || "ungu"].aksen, label: "Target", value: val(x.target, s) }], note: "Target skala = target penerima upah kanwil × porsi realisasi skala" }))}<span>${val(r.skala.reduce((a, x) => a + x.target, 0), s)}</span></div>`).join("");
  const tSeg = `<div class="scroll"><table class="tbl dtbl"><thead><tr><th class="l">Kanwil</th>${segKode.map((c) => `<th>${esc(SEG[c]?.[0] || c)}<br><span class="sm">realisasi, target, naik</span></th>`).join("")}<th>Total target</th></tr></thead><tbody>` +
    rows.map((r) => `<tr><td class="l"><span class="nm kw">${esc(r.kanwil)}</span></td>${r.segmen.map((x) => `<td>${val(x.realisasi, s)} → <b>${val(x.target, s)}</b> <span class="sm">${naik(x.realisasi, x.target)}</span></td>`).join("")}<td><b>${val(r.target, s)}</b></td></tr>`).join("") + `</tbody></table></div>`;
  const tSk = `<div class="scroll"><table class="tbl dtbl"><thead><tr><th class="l">Kanwil</th>${skKode.map((c) => `<th>${esc(rows.flatMap((r) => r.skala).find((x) => x.kode === c)?.nama || c)}</th>`).join("")}</tr></thead><tbody>` +
    rows.map((r) => `<tr><td class="l"><span class="nm kw">${esc(r.kanwil)}</span></td>${skKode.map((c) => { const x = r.skala.find((y) => y.kode === c); return `<td>${x ? `<b>${val(x.target, s)}</b> <span class="sm">${pct(x.porsi, 0)}</span>` : "-"}</td>`; }).join("")}</tr>`).join("") + `</tbody></table></div>`;
  $("rinci").innerHTML = `<p class="sub">Target tiap kanwil adalah jumlah target kantornya. Per segmen, targetnya jumlah target segmen semua kantor di kanwil itu (sudah melewati pembagian per segmen dan pembulatan sisa terbesar). ` +
    `Per skala usaha, ${dariPU ? "target penerima upah (PPU) kanwil" : "target kanwil"} dibagi menurut komposisi realisasi tiap skala di kanwil itu pada tahun terakhir, lalu dibulatkan; cara yang sama dengan pop up kantor, dan pada uji mundur paling tepat per kantor.</p>` +
    `<div class="ks-grid"><div><h4 class="ks-h">Per segmen</h4>${barSeg}${legenda(segKode.map((c) => [SEG[c]?.[1] || "ungu", SEG[c]?.[0] || c]))}</div>` +
    `<div><h4 class="ks-h">Per skala usaha${dariPU ? " (penerima upah)" : ""}</h4>${barSk}${legenda(skKode.map((c) => [SK[c] || "ungu", rows.flatMap((r) => r.skala).find((x) => x.kode === c)?.nama || c]))}</div></div>` +
    `<h4 class="ks-h">Realisasi, target, dan kenaikan per segmen</h4>${tSeg}<h4 class="ks-h">Target per skala usaha</h4>${tSk}`;
  pasangTip("rinci");
}
