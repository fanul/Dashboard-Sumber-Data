// Bar filter di atas: perbandingan periode, kanwil, kelas, dan J0X. Mengatur seluruh halaman.
import { PAIRS } from "../calc.js";
import { esc } from "../fmt.js";
import { state, update, scopeLabel, scopeRows } from "../state.js";

const $ = (id) => document.getElementById(id);

export function initFilters() {
  const d = state.data;
  $("f-per").innerHTML = PAIRS.map((p, i) => `<option value="${i}">${esc(p.label)}</option>`).join("");
  $("f-kw").innerHTML = `<option value="0">Semua kanwil</option>` +
    d.kanwil.map((w) => `<option value="${w.kode}">${esc(w.nama)}</option>`).join("");
  const kelas = [...new Set(d.kantor.map((k) => k.kl).filter(Boolean))].sort();
  $("f-kl").innerHTML = `<option value="">Semua kelas</option>` +
    kelas.map((k) => `<option>${esc(k)}</option>`).join("");

  $("f-per").onchange = (e) => update({ pair: Number(e.target.value) });
  $("f-kw").onchange = (e) => update({ kw: Number(e.target.value) });
  $("f-kl").onchange = (e) => update({ kl: e.target.value });
  $("f-j0x").onclick = () => update({ j0x: !state.j0x });
  $("f-reset").onclick = () => update({ pair: 0, kw: 0, kl: "", j0x: true, q: "", flag: "" });
}

/** Samakan isi kontrol dengan keadaan (misalnya setelah klik baris kanwil). */
export function renderFilters() {
  $("f-per").value = String(state.pair);
  $("f-kw").value = String(state.kw);
  $("f-kl").value = state.kl;
  $("f-j0x").setAttribute("aria-pressed", String(state.j0x));
  const n = scopeRows().length;
  $("scope").textContent = `Cakupan: ${scopeLabel()} (${n} kode kantor). Semua angka dan grafik mengikuti filter ini. Tabel kanwil dan grafik asal tambahan tetap menampilkan semua kanwil dengan kanwil terpilih disorot. Bagian Temuan utama memakai seluruh data.`;
}
