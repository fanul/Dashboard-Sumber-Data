// Panel kunci target nasional (soft-lock bertingkat): TK aktif total (KPJ), lalu program dan segmennya. Bagian yang
// tidak diisi menyesuaikan otomatis (services/kunci_nasional.py). Kunci tersimpan di browser per tahun dan dipakai juga
// oleh halaman Breakdown, Monte Carlo, dan animasi kantor.
import { state } from "../core/state.js";
import { setKunci } from "../core/api.js";
import { esc } from "../core/fmt.js";
import { barisKunci } from "../ui/kunci-ui.js";

const $ = (id) => document.getElementById(id);
const PROG = [["tk_jht", "TK JHT"], ["tk_jp", "TK JP"]];
let muat = null;

function totalProgram(p, key, nama, satuan) {
  const dikunci = p.sumber_total === "isian";
  return barisKunci({ p: key, s: "_total", nama, target: p.target, proy: p.baseline, ick: p.segmen.every((b) => b.ick != null) ? p.segmen.reduce((t, b) => t + b.ick, 0) : null,
    dikunci, sumber: p.sumber_total || "jumlah bagian", satuan, tingkat: 0 });
}

const anak = (p, key, label, satuan = "orang", tingkat = 1) => p.segmen.map((b) => barisKunci({ p: key, s: b.kode, nama: label ? `${label} ${b.kode}` : b.nama, target: b.target,
  proy: b.baseline, ick: b.ick, dikunci: b.kunci, sumber: b.sumber, satuan, tingkat }));

export function renderKunciNasional() {
  const k = state.data.kunci;
  if (!k) return;
  const pr = k.program, tk = k.tk_total;
  const rows = [
    barisKunci({ p: "tk_total", s: "_total", nama: tk.nama, target: tk.target, proy: tk.baseline, ick: tk.ick, dikunci: tk.kunci,
      sumber: tk.kunci ? "isian" : "jumlah bagian", satuan: "orang" }),
    ...anak(pr.tk_jkk, "tk_jkk", "TK JKK"), ...anak(pr.jakon, "jakon", null),
    ...PROG.flatMap(([key, nama]) => [totalProgram(pr[key], key, nama, "orang"), ...anak(pr[key], key, nama)]),
    totalProgram(pr.iuran, "iuran", "Iuran", "rupiah"), ...anak(pr.iuran, "iuran", "Iuran", "rupiah"),
  ];
  $("kunci-nas").innerHTML = `<div class="scroll"><table class="tbl dtbl"><thead><tr><th class="l">Bagian</th><th>Proyeksi ${state.data.tahun_target}</th>` +
    `<th>ICK</th><th>Target dipakai</th><th>Status</th><th>Isian kunci</th></tr></thead><tbody>${rows.join("")}</tbody></table></div>` +
    `<div class="rg tin"><button class="nb" id="kunci-reset">Kembalikan semua kunci nasional ${state.data.tahun_target} ke bawaan</button></div>` +
    `<p class="sm">Dikunci: angka dipakai apa adanya. Dilepas: dihitung aplikasi. Bila TK aktif total dikunci, bagian yang tidak Anda isi ` +
    `menyesuaikan: segmen TK JKK dan Jakon berbagi sisanya, JHT dan JP mengikuti komposisinya terhadap TK total (komposisi ICK di tahun ICK, ` +
    `komposisi proyeksi di tahun lain). Kunci ini dipakai halaman Breakdown, Monte Carlo, dan animasi kantor; kunci per kantor dipasang di Breakdown.</p>` +
    (k.catatan || []).map((c) => `<p class="warn">${esc(c)}</p>`).join("");
}

async function ubah(fn) {
  setKunci(state.data.tahun_target, fn);
  await muat?.();
}

export function initKunciNasional(reload) {
  muat = reload;
  $("kunci-nas").addEventListener("click", (e) => {
    if (e.target.closest("#kunci-reset")) return ubah((k) => ({ kantor: k.kantor }));
    const t = e.target.closest("button.kt");
    if (!t) return;
    const { p, s } = t.dataset, on = t.getAttribute("aria-pressed") === "true", isi = Number(t.dataset.v) || 0;
    ubah((k) => {
      const m = { ...(k[p] || {}) };
      if (s === "_total") { if (on) delete m._total; else m._total = isi; } else m[s] = on ? null : isi;
      return { ...k, [p]: m };
    });
  });
  $("kunci-nas").addEventListener("change", (e) => {
    const i = e.target.closest("input.kin");
    if (!i) return;
    const { p, s } = i.dataset, v = i.value === "" ? null : Number(i.value);
    ubah((k) => {
      const m = { ...(k[p] || {}) };
      if (v == null) delete m[s]; else m[s] = v;
      return { ...k, [p]: m };
    });
  });
}
