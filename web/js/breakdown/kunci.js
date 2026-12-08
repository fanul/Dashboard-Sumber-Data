// Ringkasan kunci target di halaman Breakdown. Kunci nasional (TK total, program, segmen) dipasang di halaman Target
// Nasional (web/js/nasional/kunci.js); di sini hanya ditampilkan. Kunci kantor dipasang dari pop up kantor. Semua kunci
// tersimpan di browser per tahun, dikirim ke /api/breakdown sebagai parameter kunci, lalu breakdown dan Monte Carlo
// dihitung ulang.
import { state, update } from "../core/state.js";
import { setKunci } from "../core/api.js";
import { val, esc, nf } from "../core/fmt.js";
import { GEMBOK, barisKunci } from "../ui/kunci-ui.js";

export { GEMBOK };

const $ = (id) => document.getElementById(id);
const unit = () => (state.data.indikator === "iuran" ? "rupiah" : "orang");
const SUMBER_J = (j) => j.sumber || (j.kunci ? "ICK" : "proyeksi");

function ubah(fn) {
  setKunci(state.tahun, fn);
  update({ kunciVer: Date.now() });
}

/** Ringkasan kunci nasional untuk indikator ini (hanya baca; diubah di halaman Target Nasional) dan kunci kantor. */
export function renderKunci() {
  const d = state.data, sg = d.segmen, u = unit(), p = d.indikator;
  if (!sg) return;
  const rows = sg.segmen.map((b) => barisKunci({ p, s: b.kode, nama: b.nama, target: b.target, proy: b.baseline, ick: b.ick,
    dikunci: b.kunci, sumber: b.sumber, satuan: u, ubah: false }));
  if (d.jakon) rows.push(barisKunci({ p: "jakon", s: "Jakon", nama: "Jasa Konstruksi (Jakon)", target: d.jakon.target, proy: d.jakon.baseline,
    ick: d.jakon.ick ?? null, dikunci: d.jakon.kunci, sumber: SUMBER_J(d.jakon), satuan: u, ubah: false }));
  const tk = d.tk_total, kk = Object.entries(sg.kunci_kantor || {});
  const chip = kk.map(([k, v]) => {
    const r = d.kantor.find((x) => x.kode === k);
    return `<button class="nb" data-hapus="${esc(k)}" title="Lepas kunci kantor ini">${GEMBOK}${esc(r?.nama || k)} ${val(v, u)} ×</button>`;
  }).join("");
  const grand = d.jakon ? d.jakon.target_total : sg.target;
  const tkTeks = tk && p !== "iuran" ? `TK aktif total (KPJ) ${tk.kunci ? "dikunci" : "tidak dikunci"}: ${nf(Math.round(tk.target))}` +
    (sg.sumber_total === "komposisi TK total" ? `; target ${esc(p)} mengikuti komposisinya terhadap TK total.` : ".") : "";
  $("kunci").innerHTML = `<p class="sm">${tkTeks} Kunci nasional diubah di <a href="index.html#kunci-nas-p">halaman Target Nasional</a>; ` +
    `breakdown, Monte Carlo, dan animasi mengikuti.</p><div class="scroll"><table class="tbl dtbl"><thead><tr><th class="l">Segmen</th><th>Proyeksi</th><th>ICK</th>` +
    `<th>Target dipakai</th><th>Status</th></tr></thead><tbody>${rows.join("")}</tbody>` +
    `<tfoot><tr><td class="l"><b>Total dibagi ke kantor</b></td><td></td><td></td><td><b>${val(grand, u)}</b></td><td class="l sm">` +
    `jumlah kantor ${nf(d.jakon ? d.jakon.jumlah_total : d.cek.jumlah_target)} ${d.cek.seimbang ? "cocok" : "TIDAK cocok"}</td></tr></tfoot></table></div>` +
    `<div class="rg tin">${chip || `<span class="sm">Belum ada kantor yang dikunci. Buka kantor di tabel lalu isi kunci di pop up.</span>`}</div>` +
    `<p class="sm">Kantor yang dikunci tetap; selisihnya dipikul kantor lain per segmen sesuai bobot gap (porsi segmen ${esc(sg.porsi_cara)} terpilih uji mundur).</p>` +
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
    const h = e.target.closest("button[data-hapus]");
    if (h) kantor(h.dataset.hapus, null);
  });
  document.addEventListener("click", (e) => {
    const b = e.target.closest("#btn-kc, #btn-kc-lepas");
    if (!b) return;
    document.getElementById("dlg")?.close?.();
    kantor(b.dataset.kc, b.id === "btn-kc" ? Number($("in-kc").value) : null);
  });
}
