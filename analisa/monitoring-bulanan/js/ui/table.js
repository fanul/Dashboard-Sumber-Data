// Tabel bulan (baris) dan tahun (kolom) untuk indikator terpilih. Angka ringkas; angka penuh di tooltip dan CSV.
import { state } from "../state.js";
import { metrik, perBulan, perTahun, labelBulan } from "../calc.js";
import { BLN, short, full, esc } from "../fmt.js";

const $ = (id) => document.getElementById(id);

export function tabelData() {
  const ys = perTahun(perBulan()), pilih = ys.filter((t) => state.tahun.has(t.y));
  return { semua: ys.length, pilih, m: metrik() };
}

export function renderTable() {
  const { semua, pilih, m } = tabelData();
  if (!pilih.length) { $("tb").innerHTML = ""; $("tb-hint").textContent = "Pilih sedikitnya satu tahun di atas grafik."; return; }
  const aIdx = state.acuan, aBln = Number(state.data.bulan[aIdx].slice(5)) - 1;
  const head = `<thead><tr><th class="l">Bulan</th>${pilih.map((t) => `<th>${t.y}</th>`).join("")}</tr></thead>`;
  const body = BLN.map((b, i) => `<tr${i === aBln ? ' class="on"' : ""}><td class="l">${b}</td>` +
    pilih.map((t) => `<td title="${t.v[i] == null ? "" : esc(full(t.v[i], m.satuan))}">${t.v[i] == null ? "-" : esc(short(t.v[i], m.satuan))}</td>`).join("") + "</tr>").join("");
  $("tb").innerHTML = head + `<tbody>${body}</tbody>`;
  $("tb-hint").textContent = `Menampilkan 12 bulan dan ${pilih.length} dari ${semua} tahun. Baris ${labelBulan(aIdx).split(" ")[0]} disorot sesuai bulan acuan; arahkan kursor ke angka untuk melihat nilai lengkap.`;
}
