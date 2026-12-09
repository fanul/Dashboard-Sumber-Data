// Panel "Pemeriksaan dari bawah" halaman Kanwil: cara pemindahan (aturan, bukan undian), contoh hitung satu kantor, berapa gap
// yang selesai oleh metode dan berapa yang perlu keputusan manual, gap kanwil sebelum dan sesudah, putaran, kantor di atas potensi.
import { state } from "../core/state.js";
import { val, pct, nf, esc } from "../core/fmt.js";
import { baris, legenda, pasangTip, ubin } from "./panel-grafik.js";

const $ = (id) => document.getElementById(id);
const unit = () => (state.data.indikator === "iuran" ? "rupiah" : "orang");

function ringkasan(k, s) {
  const p = k.pindah, man = p.di_atas_potensi;
  if (!p.gap) return `<p class="sub">Tidak ada gap yang dibagi untuk indikator ini, jadi tidak ada yang dipindah.</p>`;
  return ubin([
    { c: "hijau", ic: "grow", lb: "Selesai oleh metode", v: pct(p.persen_metode, 1), ch: `${val(p.dipindah, s)} dipindah dalam ${nf(p.putaran)} putaran memakai bobot, tanpa undian` },
    { c: "pink", ic: "target", lb: "Perlu keputusan manual", v: `${nf(man.n)} kantor`, ch: man.n ? `${val(man.kelebihan, s)} target di atas potensi yang tidak bisa dipindah` : "Tidak ada target yang melewati potensinya" },
    { c: "biru", ic: "bld", lb: "Tanpa batas, tidak diperiksa", v: `${nf(p.tanpa_batas.n)} kantor`, ch: `Dari ${nf(p.n_kantor)} kantor; potensi tidak ada, atau sudah di bawah realisasi (DKI dan Banten)`, kecil: true },
    { c: "kuning", ic: "split", lb: "Dikunci pengguna", v: `${nf(p.terkunci)} kantor`, ch: "Nilainya tetap, tidak ikut bergeser oleh pemindahan", kecil: true },
  ]);
}

function contoh(k, s) {
  const c = k.pindah.contoh;
  if (!c) return "";
  const maks = Math.max(...c.penerima.map((x) => x.bobot), 0.01);
  return `<div class="kw-kartu"><h4>Contoh hitung: ${esc(c.nama)} (${esc(c.kanwil)})</h4>` +
    `<p>Gap yang dibagikan ke ${esc(c.nama)} ${val(c.gap_awal, s)} membuat targetnya ${val(c.baseline + c.gap_awal, s)}, padahal potensinya ${val(c.batas, s)}. ` +
    `Kantor ditahan di potensi dan kelebihannya, <b>${val(c.kelebihan, s)}</b>, dibagikan ke ${nf(c.n_penerima)} kantor lain di ${esc(c.kanwil)} yang belum penuh, ` +
    `sebanding dengan bobot gap masing-masing (hasil skenario kanwil dikali porsi peserta kantor). Rumusnya: tambahan kantor = kelebihan × bobot kantor ÷ jumlah bobot kantor yang belum penuh. ` +
    `Tidak ada undian, jadi hasilnya sama setiap dihitung ulang.</p>` +
    c.penerima.map((x) => baris(x.nama, [{ nilai: x.bobot, c: "hijau" }], maks, `${pct(x.bobot, 1)}  +${val(x.tambah, s)}`,
      { title: x.nama, rows: [{ label: "Bobot gap", value: pct(x.bobot, 2) }, { label: `Tambahan dari ${c.nama}`, value: val(x.tambah, s) }, { label: "Kelebihan dibagikan", value: val(c.kelebihan, s) }], note: "tambahan = kelebihan × bobot ÷ jumlah bobot kantor yang belum penuh" })).join("") +
    (c.sisa_bobot ? `<p class="sm">Dan ${nf(c.n_penerima - c.penerima.length)} kantor lain dengan bobot gabungan ${pct(c.sisa_bobot, 1)}.</p>` : "") + `</div>`;
}

function gapKanwil(k, s) {
  const rows = [...k.kanwil].sort((a, b) => b.gap_awal - a.gap_awal), maks = Math.max(...rows.map((r) => Math.max(r.gap_awal, r.gap_akhir)), 1);
  return `<h4 class="ks-h">Gap tiap kanwil sebelum dan sesudah pemeriksaan</h4>` +
    rows.map((r) => baris(r.kanwil, [{ nilai: r.gap_awal, c: "ungu", pudar: true }, { nilai: r.gap_akhir, c: "hijau" }], maks,
      Math.abs(r.gap_akhir - r.gap_awal) < 1 ? `${val(r.gap_akhir, s)}  sama` : `${val(r.gap_akhir, s)}  ${r.gap_akhir > r.gap_awal ? "naik" : "turun"}`,
      { title: r.kanwil, rows: [{ color: "#8b74e8", label: "Menurut skenario", value: val(r.gap_awal, s) }, { label: "Setelah pemeriksaan", value: val(r.gap_akhir, s) },
        { label: "Porsi dari gap", value: pct(r.gap_akhir / (k.gap || 1), 1) }], note: Math.abs(r.gap_akhir - r.gap_awal) < 1 ? "Tidak berubah: kelebihan selesai di dalam kanwil" : "Berubah karena kanwil lain penuh" })).join("") +
    legenda([["ungu", "menurut skenario"], ["hijau", "setelah pemeriksaan"]]);
}

export function renderIter() {
  const k = state.data.skenario_kanwil, s = unit(), it = k.iterasi;
  const baris_ = it.map((x) => `<tr><td>${x.putaran}</td><td class="l">${x.dari_bawah ? "Dari hasil sebenarnya (setelah per segmen)" : "Dari perkiraan awal"}</td><td>${nf(x.penuh.length)}</td>` +
    `<td class="l">${esc(x.penuh.slice(0, 3).map((p) => p.nama).join(", "))}${x.penuh.length > 3 ? `, +${x.penuh.length - 3}` : ""}</td><td>${val(x.dalam_kanwil, s)}</td><td>${val(x.antar_kanwil, s)}</td></tr>`).join("");
  const lewat = k.lewat.map((x) => `<tr><td class="l">${esc(x.nama)}</td><td>${val(x.baseline, s)}</td><td>${val(x.batas, s)}</td><td>${val(x.target, s)}</td></tr>`).join("");
  $("iter").innerHTML = `<p class="sub">Batas tiap kantor = potensinya. Kantor yang targetnya melewati batas ditahan di batas itu, dan kelebihan gapnya dipindah ke kantor lain di kanwil yang sama ` +
    `(atau ke kanwil lain bila seluruh kanwil penuh) <b>menurut bobot, bukan undian dan bukan keputusan manual</b>, lalu dihitung ulang dari hasil sebenarnya sampai tidak ada yang terlampaui.</p>` +
    ringkasan(k, s) + contoh(k, s) + gapKanwil(k, s) +
    (it.length ? `<h4 class="ks-h">Putaran pemindahan</h4><div class="scroll"><table class="tbl dtbl"><thead><tr><th>Putaran</th><th class="l">Dasar hitungan</th><th>Kantor ditahan</th><th class="l">Contoh</th><th>Dipindah dalam kanwil</th><th>Dipindah antar kanwil</th></tr></thead><tbody>${baris_}</tbody></table></div>`
      : `<p>Tidak ada kantor yang melewati potensinya, jadi tidak perlu putaran.</p>`) +
    (lewat ? `<div class="kw-kartu"><h4>${nf(k.lewat.length)} kantor perlu keputusan manual</h4><p>Baseline kantor ini sendiri sudah di atas potensinya (atau tetap di atasnya setelah semua putaran). ` +
      `Gap tidak bisa menolong dan tidak ada kantor lain yang pantas menerima angkanya secara statistik, jadi potensinya perlu ditinjau atau targetnya diputuskan orang.</p></div>` +
      `<div class="scroll"><table class="tbl dtbl"><thead><tr><th class="l">Kantor</th><th>Baseline</th><th>Potensi</th><th>Target</th></tr></thead><tbody>${lewat}</tbody></table></div>` : "");
  pasangTip("iter");
}
