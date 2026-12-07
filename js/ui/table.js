// Tabel semua indikator dengan filter rentang tahun.
import { esc, full, short, star } from "../format.js";
import { state } from "../state.js";
import { $ } from "./dom.js";

/** "LPP 2025 (Audited), halaman PDF 120" menjadi "LPP 2025 (Audited) hal. 120". */
const shortSource = (s) => s.split(";")[0].replace(", halaman PDF", " hal.").replace(/, kolom realisasi \d+/, "");

function cell(ind, c, i, j) {
  if (c.nilai == null) {
    return `<td data-j="${j}"><button class="cell na" data-i="${i}" data-j="${j}" aria-haspopup="dialog">Tidak ada data</button></td>`;
  }
  return `<td data-j="${j}"><button class="cell" data-i="${i}" data-j="${j}" aria-haspopup="dialog" title="${esc(full(ind, c.nilai))}">${esc(short(ind, c.nilai) + star(c))}</button>` +
    `<br><span class="sm">${esc(shortSource(c.sumber || ""))}</span></td>`;
}

/** Rentang periode yang sedang dipilih di filter, sebagai indeks [awal, akhir]. */
export const selectedRange = () => [Number($("ra").value), Number($("rb").value)];

function applyRange(changed) {
  const ra = $("ra");
  const rb = $("rb");
  let [a, b] = selectedRange();
  if (a > b) {
    if (changed === ra) rb.value = b = a;
    else ra.value = a = b;
  }
  for (const c of document.querySelectorAll("#tb th[data-j], #tb td[data-j]")) {
    const j = Number(c.dataset.j);
    c.classList.toggle("hid", j < a || j > b);
  }
  const P = state.model.periode;
  const span = a === b ? P[a].label : `${P[a].label} sampai ${P[b].label}`;
  $("tbh").textContent = `Menampilkan ${span}. Klik angka mana saja untuk membuka detailnya`;
}

export function renderTable() {
  const { periode, indikator, terakhir } = state.model;
  $("th").innerHTML = "<th>Indikator</th>" + periode.map((p, j) => `<th data-j="${j}">${p.label}</th>`).join("");
  $("tb").tBodies[0].innerHTML = indikator.map((ind, i) =>
    `<tr style="--a:${ind.aksen}"><td><b>${esc(ind.nama)}</b></td>${ind.seri.map((c, j) => cell(ind, c, i, j)).join("")}</tr>`
  ).join("");
  const options = periode.map((p, j) => `<option value="${j}">${p.label}</option>`).join("");
  $("ra").innerHTML = options;
  $("rb").innerHTML = options;
  $("ra").value = 0;
  $("rb").value = terakhir;
  applyRange($("ra"));
}

/** Sorot kolom tahun terpilih dan gulir tabel ke kolom itu. */
export function highlightYear() {
  const j = state.dy;
  for (const c of document.querySelectorAll("#tb th[data-j], #tb td[data-j]")) {
    c.classList.toggle("on", Number(c.dataset.j) === j);
  }
  const scroller = $("tb").parentElement;
  const th = document.querySelector(`#th [data-j="${j}"]`);
  if (th) scroller.scrollLeft = Math.max(0, th.offsetLeft - scroller.clientWidth + th.offsetWidth + 40);
}

export function initTable() {
  for (const id of ["ra", "rb"]) $(id).addEventListener("change", (e) => applyRange(e.target));
}
