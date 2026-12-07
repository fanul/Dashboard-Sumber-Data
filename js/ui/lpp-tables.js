// Tabel LPP yang disajikan berdampingan, misalnya JKK per tenaga kerja dan per transaksi.
import { esc, nf } from "../format.js";

function oneTable(t) {
  const head = `<tr><th>Rincian</th>${t.kolom.map((k) => `<th>${esc(k)}</th>`).join("")}</tr>`;
  const rows = t.baris.map((r) => {
    const cls = r.nama === "Jumlah" ? ' class="tot"' : "";
    return `<tr${cls}><td>${esc(r.nama)}</td>${r.nilai.map((v) => `<td>${esc(nf(v))}</td>`).join("")}</tr>`;
  }).join("");
  return `<h4>${esc(t.judul)}</h4><table class="lpp"><thead>${head}</thead><tbody>${rows}</tbody></table>`
    + `<p class="sm">${esc(t.sumber)}</p>`;
}

/** HTML semua tabel LPP pada satu rekaman, kosong bila tidak ada. */
export const lppTables = (tables) => (tables || []).map(oneTable).join("");
