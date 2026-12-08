// Panel kunci target: setiap segmen program (dan Jakon serta total) bisa dikunci pada angka tertentu atau dilepas agar
// dihitung aplikasi. Kunci kantor dipasang dari pop up kantor. Semua kunci tersimpan di browser per tahun simulasi,
// dikirim ke /api/breakdown sebagai parameter kunci, lalu breakdown dan Monte Carlo dihitung ulang.
import { state, update } from "../core/state.js";
import { setKunci } from "../core/api.js";
import { val, full, esc, nf } from "../core/fmt.js";

const $ = (id) => document.getElementById(id);
const unit = () => (state.data.indikator === "iuran" ? "rupiah" : "orang");
const SVG = (p) => `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true">${p}</svg>`;
export const GEMBOK = SVG('<rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V8a4 4 0 018 0v3"/>');
const LEPAS = SVG('<rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V8a4 4 0 017.5-2"/>');
const SUMBER = { ICK: "ICK", isian: "isian Anda", proyeksi: "proyeksi (dilepas)", "sisa total dikunci": "sisa total dikunci" };

function ubah(fn) {
  setKunci(state.tahun, fn);
  update({ kunciVer: Date.now() });
}

function baris(p, s, nama, target, proy, ick, dikunci, sumber) {
  const u = unit(), step = u === "rupiah" ? 1e9 : 1000;
  return `<tr><td class="l">${esc(nama)}</td><td>${val(proy, u)}</td><td>${ick == null ? "-" : val(ick, u)}</td>` +
    `<td><b title="${esc(full(target, u))}">${val(target, u)}</b><br><span class="sm">${esc(SUMBER[sumber] || sumber)}</span></td>` +
    `<td><button class="nb kt" data-p="${p}" data-s="${s}" data-v="${Math.round(target)}" aria-pressed="${dikunci}">${dikunci ? GEMBOK + "Dikunci" : LEPAS + "Dilepas"}</button></td>` +
    `<td><input class="kin" type="number" min="0" step="${step}" data-p="${p}" data-s="${s}" aria-label="Kunci ${esc(nama)}" ` +
    `value="${dikunci ? Math.round(target) : ""}" placeholder="kosong = dihitung"></td></tr>`;
}

export function renderKunci() {
  const d = state.data, sg = d.segmen, u = unit(), p = d.indikator;
  if (!sg) return;
  const rows = sg.segmen.map((b) => baris(p, b.kode, b.nama, b.target, b.baseline, b.ick, b.kunci, b.sumber));
  const tot = sg.segmen.reduce((t, b) => t + b.target, 0), totKunci = sg.total_kunci != null;
  if (sg.segmen.length > 1) {
    rows.push(baris(p, "_total", `Total ${p === "tk_jkk" ? "non-Jakon" : "program"}`, totKunci ? sg.total_kunci : tot, sg.baseline, null, totKunci,
      totKunci ? "isian" : "jumlah segmen"));
  }
  if (d.jakon) rows.push(baris("jakon", "Jakon", "Jasa Konstruksi (Jakon)", d.jakon.target, d.jakon.baseline, d.jakon.ick, d.jakon.kunci, d.jakon.kunci ? "ICK" : "proyeksi"));
  const kk = Object.entries(sg.kunci_kantor || {});
  const chip = kk.map(([k, v]) => {
    const r = d.kantor.find((x) => x.kode === k);
    return `<button class="nb" data-hapus="${esc(k)}" title="Lepas kunci kantor ini">${GEMBOK}${esc(r?.nama || k)} ${val(v, u)} ×</button>`;
  }).join("");
  const grand = d.jakon ? d.jakon.target_total : tot;
  $("kunci").innerHTML = `<div class="scroll"><table class="tbl dtbl"><thead><tr><th class="l">Segmen</th><th>Proyeksi</th><th>ICK</th>` +
    `<th>Target dipakai</th><th>Status</th><th>Isian kunci</th></tr></thead><tbody>${rows.join("")}</tbody>` +
    `<tfoot><tr><td class="l"><b>Total dibagi ke kantor</b></td><td></td><td></td><td><b>${val(grand, u)}</b></td><td colspan="2" class="l sm">` +
    `jumlah kantor ${nf(d.jakon ? d.jakon.jumlah_total : d.cek.jumlah_target)} ${d.cek.seimbang ? "cocok" : "TIDAK cocok"}</td></tr></tfoot></table></div>` +
    `<div class="rg tin">${chip || `<span class="sm">Belum ada kantor yang dikunci. Buka kantor di tabel lalu isi kunci di pop up.</span>`}` +
    `<button class="nb" id="kunci-reset">Kembalikan kunci segmen ke bawaan</button></div>` +
    `<p class="sm">Dikunci: angka dipakai apa adanya. Dilepas: segmen memakai proyeksinya sendiri, atau berbagi sisa bila total dikunci ` +
    `(porsi segmen ${esc(sg.porsi_cara)} terpilih uji mundur). Kantor yang dikunci tetap; selisihnya dipikul kantor lain sesuai bobot gap.</p>` +
    (sg.catatan || []).map((c) => `<p class="warn">${esc(c)}</p>`).join("");
}

/** Isian kunci di pop up kantor; untuk TK JKK angka kunci adalah target total KPJ (non-Jakon + Jakon). */
export function kunciKantorHtml(r) {
  const d = state.data, v = d.jakon ? r.target_total : r.target;
  return `<div class="rg tin" role="group" aria-label="Kunci target kantor"><span>${GEMBOK}Kunci target ${d.jakon ? "total " : ""}kantor ini</span>` +
    `<input type="number" id="in-kc" min="0" step="${unit() === "rupiah" ? 1e9 : 100}" value="${Math.round(v)}">` +
    `<button class="nb" id="btn-kc" data-kc="${esc(r.kode)}">${r.dikunci ? "Ubah kunci" : "Kunci"}</button>` +
    (r.dikunci ? `<button class="nb" id="btn-kc-lepas" data-kc="${esc(r.kode)}">Lepas kunci</button>` : "") + `</div>`;
}

function kantor(kode, nilai) {
  const ind = state.data.indikator;
  ubah((k) => {
    const m = { ...((k.kantor || {})[ind] || {}) };
    if (nilai == null) delete m[kode]; else m[kode] = nilai;
    return { ...k, kantor: { ...(k.kantor || {}), [ind]: m } };
  });
}

export function initKunci() {
  $("kunci").addEventListener("click", (e) => {
    const t = e.target.closest("button.kt"), h = e.target.closest("button[data-hapus]");
    if (h) return kantor(h.dataset.hapus, null);
    if (e.target.closest("#kunci-reset")) return ubah((k) => ({ kantor: k.kantor }));
    if (!t) return;
    const { p, s } = t.dataset, on = t.getAttribute("aria-pressed") === "true";
    const isi = Number(t.dataset.v) || 0;
    ubah((k) => {
      const m = { ...(k[p] || {}) };
      if (s === "_total") { if (on) delete m._total; else m._total = isi; } else m[s] = on ? null : isi;
      return { ...k, [p]: m };
    });
  });
  $("kunci").addEventListener("change", (e) => {
    const i = e.target.closest("input.kin");
    if (!i) return;
    const { p, s } = i.dataset, v = i.value === "" ? null : Number(i.value);
    ubah((k) => {
      const m = { ...(k[p] || {}) };
      if (s === "_total" && v == null) delete m._total; else m[s] = v;
      return { ...k, [p]: m };
    });
  });
  document.addEventListener("click", (e) => {
    const b = e.target.closest("#btn-kc, #btn-kc-lepas");
    if (!b) return;
    document.getElementById("dlg")?.close?.();
    kantor(b.dataset.kc, b.id === "btn-kc" ? Number($("in-kc").value) : null);
  });
}
