// Panel "Target tiap kanwil per program": batang komposisi kanwil untuk setiap program (TK JKK, JHT, JP, iuran) dan tabel
// target per kanwil dengan kenaikan dari realisasi. Angka dari /api/kanwil-program (services/program_kanwil.py).
import { val, full, pct, esc, nf } from "../core/fmt.js";
import { PASTEL } from "../ui/icons.js";
import { NAMA } from "../breakdown/filters.js";
import { pasangTip, tipAttr } from "./panel-grafik.js";
import { renderSegmen } from "./panel-program-segmen.js";

let pilih = 0;

const $ = (id) => document.getElementById(id);
const AKSEN = Object.keys(PASTEL);
const naik = (a, b) => (a > 0 ? `${b >= a ? "+" : "−"}${pct(Math.abs(b / a - 1), 1)}` : "-");
export const namaProgram = (p) => NAMA[p.key] || p.nama;

export function warnaKanwil(daftar) {
  return Object.fromEntries(daftar.map((k, i) => [k, AKSEN[i % AKSEN.length]]));
}

export function renderProgram(d) {
  const el = $("program");
  if (!d) return void (el.innerHTML = `<p class="sub">Menghitung target semua program…</p>`);
  const ps = d.program, urut = ps[0].kanwil.map((x) => x.kanwil), warna = warnaKanwil(urut);
  const bar = ps.map((p) => {
    const tot = p.total.target_total || 1, s = p.satuan;
    const seg = p.kanwil.filter((x) => x.target_total > 0).map((x) => `<i class="hit" ${tipAttr({ title: `${namaProgram(p)}: ${x.kanwil}`, rows: [{ label: "Realisasi", value: val(x.realisasi, s) }, { label: "Baseline", value: val(x.baseline, s) },
      { color: PASTEL[warna[x.kanwil]].aksen, label: "Target", value: val(x.target_total, s) }, { label: "Naik dari realisasi", value: naik(x.realisasi, x.target) }, { label: "Porsi dari program", value: pct(x.target_total / tot, 1) }] })} style="flex:${x.target_total / tot};background:${PASTEL[warna[x.kanwil]].aksen}">${x.target_total / tot >= 0.07 ? pct(x.target_total / tot, 0) : ""}</i>`).join("");
    return `<div class="ks-row kw-ks-row"><b>${esc(namaProgram(p))}</b><div class="ks-bar">${seg}</div><span>${val(p.total.target_total, s)}</span></div>`;
  }).join("");
  const lg = `<div class="ks-leg">${urut.map((k) => `<span><i style="background:${PASTEL[warna[k]].aksen}"></i>${esc(k)}</span>`).join("")}</div>`;
  const rows = urut.map((k) => `<tr><td class="l"><span class="nm kw">${esc(k)}</span></td>${ps.map((p) => {
    const x = p.kanwil.find((y) => y.kanwil === k);
    return x ? `<td title="${esc(full(x.target_total, p.satuan))}"><b>${val(x.target_total, p.satuan)}</b> <span class="sm">${naik(x.realisasi, x.target)}</span></td>` : "<td>-</td>";
  }).join("")}</tr>`).join("");
  const foot = `<tr>${["<td class=\"l\"><b>Nasional</b></td>", ...ps.map((p) => `<td><b>${val(p.total.target_total, p.satuan)}</b> <span class="sm">${naik(p.total.realisasi, p.total.target)}</span></td>`)].join("")}</tr>`;
  const skn = ps.map((p) => `<li><b>${esc(namaProgram(p))}</b>: ${p.skenario ? `${esc(p.skenario.label)} (${p.skenario.mode === "manual" ? "dipilih manual" : "terbaik menurut uji"})` : "tanpa skenario kanwil"}${p.nasional.gap > 0 ? `, gap ${val(p.nasional.gap, p.satuan)}` : ", tanpa gap (target nasional belum diisi)"}</li>`).join("");
  const rms = [...new Set(ps[0].uji_urutan.hasil.map((h) => h.rumus))], u0 = ps[0].uji_urutan.hasil[0];
  const fyi = ps.map((p) => `<tr><td class="l">${esc(namaProgram(p))}</td>${rms.map((r) => {
    const h = p.uji_urutan.hasil.find((x) => x.rumus === r), ok = h.langsung <= h.skala_dulu + 0.0005;
    return `<td><b${ok ? "" : ' class="warn"'}>${pct(h.langsung, 1)}</b> <span class="sm">/ ${pct(h.skala_dulu, 1)}</span></td>`;
  }).join("")}</tr>`).join("");
  const nK = ps[0].uji_urutan.n_kantor;
  el.innerHTML = `<p class="sub">Setiap program dibagi dengan breakdown dua tingkat yang sama: gap nasional program itu dibagi ke kanwil menurut skenario, lalu ke kantor, per segmen, dan diperiksa dari bawah. ` +
    `Target kanwil adalah jumlah target kantornya. TK total KPJ sudah termasuk Jakon; JHT dan JP bergantung pada target nasionalnya masing-masing. Kenaikan (angka kecil) dibandingkan dengan realisasi ${esc(String(ps[0].tahun_realisasi))} tanpa Jakon, karena data kantor tidak memuat peserta Jakon.</p>` +
    `<h4 class="ks-h">Komposisi kanwil per program</h4>${bar}${lg}` +
    `<h4 class="ks-h">Target tiap kanwil per program</h4><div class="scroll"><table class="tbl dtbl"><thead><tr><th class="l">Kanwil</th>${ps.map((p) => `<th>${esc(namaProgram(p))}</th>`).join("")}</tr></thead>` +
    `<tbody>${rows}</tbody><tfoot>${foot}</tfoot></table></div><h4 class="ks-h">Setiap program dibedah per segmen</h4><div id="program-seg"></div><h4 class="ks-h">Skenario kanwil yang dipakai tiap program</h4><ul class="sm" style="margin:6px 0 0 18px">${skn}</ul>` +
    `<h4 class="ks-h">FYI: program dulu atau skala dulu?</h4><p class="sub">Angka program dihitung langsung dari total, dan skala usaha hanya rincian turunan. Sebagai pembanding, forecast per skala (PU-1 sampai PU-5, BPU, TKI) dijumlahkan menjadi program lalu diuji mundur di ${nf(nK)} kantor dengan rumus sederhana yang sama. ` +
    `Hasilnya cara langsung sama atau lebih baik di hampir semua rumus, dan pada rumus laju skala dulu jauh lebih buruk; satu-satunya yang unggul hanya selisih sepersepuluh poin. Karena itu urutannya tidak diubah. Ini catatan pembanding, bukan model resmi, dan titik ujinya sedikit karena data baru lima tahun.</p>` +
    `<div class="scroll"><table class="tbl dtbl"><thead><tr><th class="l">Program</th>${rms.map((r) => `<th>${esc(r)}</th>`).join("")}</tr></thead><tbody>${fyi}</tbody></table></div><p class="sm">Tiap sel: WAPE cara langsung (tebal) / WAPE skala dulu. Uji ${u0.asal} ke ${u0.ke} di ${nf(nK)} kantor; makin kecil makin tepat.</p>`;
  pasangTip("program");
  const seg = $("program-seg");
  renderSegmen(seg, ps[pilih], pilih, ps);
  seg.onclick = (e) => {
    const b = e.target.closest("button[data-prog]");
    if (b) { pilih = Number(b.dataset.prog); renderSegmen(seg, ps[pilih], pilih, ps); }
  };
}
