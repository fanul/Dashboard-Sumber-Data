// Tabel semua indikator dengan filter rentang tahun.
import { esc, full, short, star } from "../format.js";
import { state } from "../state.js";
import { $ } from "./dom.js";
import { wheelPick } from "./wheelpick.js";

/** "LPP 2025 (Audited), halaman PDF 120" menjadi "LPP 2025 (Audited) hal. 120". */
const shortSource = (s) => s.split(";")[0].replace(", halaman PDF", " hal.").replace(/, kolom realisasi \d+/, "");

function cell(ind, c, i, j) {
  if (c.nilai == null) {
    return `<td data-j="${j}"><button class="cell na" data-i="${i}" data-j="${j}" aria-haspopup="dialog">Tidak ada data</button></td>`;
  }
  return `<td data-j="${j}"><button class="cell" data-i="${i}" data-j="${j}" aria-haspopup="dialog" title="${esc(full(ind, c.nilai))}">${esc(short(ind, c.nilai) + star(c))}</button>` +
    `<br><span class="sm">${esc(shortSource(c.sumber || ""))}</span></td>`;
}

// Rentang tahun tabel dipilih lewat pemilih roda (wheelpick.js), sama dengan pemilih Tahun di bar atas.
const range = { a: 0, b: 0 };
const pickers = [];

/** Rentang periode yang sedang dipilih di filter, sebagai indeks [awal, akhir]. */
export const selectedRange = () => [range.a, range.b];

/** Terapkan rentang; `changed` adalah "a" atau "b" agar ujung yang lain ikut bergeser bila terbalik. */
function applyRange(changed) {
  if (range.a > range.b) {
    if (changed === "a") range.b = range.a;
    else range.a = range.b;
  }
  pickers.forEach((p) => p.render());
  const { a, b } = range;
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
  Object.assign(range, { a: 0, b: terakhir });
  if (!pickers.length) {
    const options = () => state.model.periode.map((p, j) => ({ value: j, label: p.label, cari: `${p.tahun} ${p.panjang}` }));
    const make = (host, key, label) => wheelPick($(host), {
      label, variant: "inline", placeholder: "Ketik tahun, misal 2018", empty: "Tahun itu tidak ada.", options,
      get: () => range[key], set: (v) => { range[key] = Number(v); applyRange(key); },
      isDefault: (v) => Number(v) === (key === "a" ? 0 : state.model.terakhir),
    });
    pickers.push(make("ra", "a", "Dari tahun"), make("rb", "b", "Sampai tahun"));
  }
  applyRange("a");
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
  // Pemilih rentang tahun dibuat di renderTable setelah periode diketahui.
}
