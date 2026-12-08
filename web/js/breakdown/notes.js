// Cek keseimbangan (jumlah target kantor = target nasional), catatan, dan dialog definisi metode.
import { state } from "../core/state.js";
import { val, full, nf, esc } from "../core/fmt.js";
import { openDialog } from "../ui/detail.js";
import { PASTEL } from "../ui/icons.js";
import { nk } from "../ui/naskah.js";

const $ = (id) => document.getElementById(id);

export function renderNotes() {
  const d = state.data, c = d.cek, s = d.indikator === "iuran" ? "rupiah" : "orang", src = d.sumber_porsi;
  $("cek").innerHTML = `<p><span class="ok-chip${c.seimbang ? "" : " bad"}">${c.seimbang ? "Seimbang" : "Tidak seimbang"}</span></p>` +
    `<div class="kvs"><div><small>Jumlah target kantor</small><b>${esc(full(c.jumlah_target, s))}</b></div>` +
    `<div><small>Target nasional (dibulatkan)</small><b>${esc(full(c.target_bulat, s))}</b></div>` +
    `<div><small>Jumlah alokasi gap</small><b>${val(c.jumlah_gap, s)}</b></div></div>` +
    `<p class="sm">Gap habis terbagi bila jumlah target kantor sama persis dengan target nasional.</p>`;
  const notes = [
    ...d.catatan,
    `Data per kantor dari ${src.file}: ${nf(src.baris)} baris, ${nf(src.kantor)} kode kantor, posisi Desember ${src.tahun.join(", ")}. ` +
      "Data ini tidak memuat Jasa Konstruksi, jadi TK JKK kantor adalah PU + BPU + PMI; target Jakon tetap di tingkat nasional.",
    ...Object.entries(src.iuran_bulan).map(([th, b]) => `Iuran ${th} baru berisi ${b} bulan (Desember masih berjalan), jadi disetahunkan x 12/${b}. ` +
      `TK aktif ${th} adalah posisi saat data diambil, selisih sekitar satu bulan dari posisi Desember.`),
    `Uji per kantor: ${d.uji_kantor.lolos} dari ${d.uji_kantor.kantor_diuji} kantor lolos (MAPE backtest 1 tahun paling besar 10%, lebih akurat dari naive, dan rumusnya lolos uji gabungan semua kantor); ` +
      `model terpilih ${Object.entries(d.uji_kantor.model).map(([k, v]) => `${k} ${v}`).join(", ")}.`,
    "Kantor yang belum ada di daftar kantor 2026 ditandai kanwil \"Belum dipetakan\".",
    d.uji_lokal ? "Ekonometrika lokal memakai data provinsi BPS (penduduk bekerja Sakernas, laju PDRB); hasil ujinya ada di panel Uji ekonometrika lokal. " +
      "Kolam potensi per kabupaten/kota (PU + BPU, sheet potensi Pak Pram Cascading 2025) ikut diuji sebagai bobot gap dan ditampilkan sebagai cakupan per kanwil. UMK belum dipakai." : "Lapisan lokal sedang dimatikan (lapisan_lokal di config/app.json); data dan ujinya tetap tersimpan.",
  ];
  $("catatan").innerHTML = notes.map((x) => `<li>${esc(x)}</li>`).join("") +
    `<li>Naskah akademik: ${nk("greedy_kantor", "uji greedy per kantor")}, ${Object.keys(d.uji_kantor.model).map((k) => nk(k, `model ${k}`)).join(", ")}, ` +
    `${nk("mape", "backtest dan MAPE")}, ${nk("relatif_naive", "relatif naive")}.</li>`;
}

export function initMethod() {
  $("btn-metode").addEventListener("click", () => openDialog({
    icon: "split", accent: PASTEL.ungu, title: "Definisi dan metode", subtitle: "Cara target nasional dibagi ke kantor",
    html: `<dl><dt>Baseline kantor</dt><dd>Proyeksi nasional (teknikal, atau makro bila dipilih dan tersedia) dikali porsi realisasi kantor.</dd>` +
      Object.entries(state.metode).map(([k, v]) => `<dt>Metode ${esc(k)}</dt><dd>${esc(v)}</dd>`).join("") +
      `<dt>Pembulatan</dt><dd>Metode sisa terbesar: jumlah target kantor selalu tepat sama dengan target nasional.</dd>` +
      `<dt>Naskah akademik</dt><dd>${nk("greedy_kantor", "Uji greedy per kantor")} · ${["naive", "drift", "linear", "loglinear"].map((k) => nk(k, k)).join(" · ")}</dd></dl>`,
  }));
}
