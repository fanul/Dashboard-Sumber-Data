// Donat komposisi (rincian atau proporsi) untuk indikator dan tahun terpilih.
import { DONUT_COLORS } from "../config.js";
import { esc, nf, short, decimals } from "../format.js";
import { state, currentIndicator } from "../state.js";
import { $ } from "./dom.js";

export const partsOf = (cell) => cell.rincian || cell.proporsi || null;
const color = (k) => DONUT_COLORS[k % DONUT_COLORS.length];
const R = 44;
const CIRC = 2 * Math.PI * R;

function emptyText(ind, cell, period) {
  if (cell.nilai != null) {
    return `LPP tidak memuat rincian ${esc(ind.nama.toLowerCase())} per kelompok untuk dibuat donat. ${esc(cell.keterangan || "")}`;
  }
  if (period.kosong) return `Belum ada laporan posisi ${period.panjang} di folder sumber data.`;
  const more = partsOf(cell) ? " Klik angkanya di kartu atau tabel untuk melihat rincian." : "";
  return `Tidak ada data. ${esc(cell.keterangan || "")}${more}`;
}

function segments(parts, total) {
  let offset = 0;
  return parts.map((p, k) => {
    const len = (p.nilai / total) * CIRC;
    const s = `<circle class="sg" data-k="${k}" tabindex="0" role="button" aria-label="${esc(p.nama)} ${nf((p.nilai / total) * 100, 1)}%, lihat detail"
      cx="60" cy="60" r="${R}" fill="none" stroke="${color(k)}" stroke-width="24"
      stroke-dasharray="${len} ${CIRC - len}" stroke-dashoffset="${-offset}" transform="rotate(-90 60 60)"/>`;
    offset += len;
    return s;
  }).join("");
}

function legend(ind, cell, parts, total) {
  return parts.map((p, k) => `<li><button data-k="${k}" aria-haspopup="dialog">
    <i style="background:${color(k)}"></i><span>${esc(p.nama)}</span>
    <span class="lv">${cell.proporsi ? "" : esc(short(ind, p.nilai))}</span>
    <span class="lp">${nf((p.nilai / total) * 100, 1)}%</span></button></li>`).join("");
}

export function renderDonut() {
  const ind = currentIndicator();
  const period = state.model.periode[state.dy];
  const cell = ind.seri[state.dy];
  const parts = partsOf(cell);
  const el = $("donut");
  $("dd").textContent = `${ind.nama} ${period.label}`;
  if (!parts || cell.nilai == null) {
    el.innerHTML = `<div class="empty">${emptyText(ind, cell, period)}</div>`;
    return;
  }
  const total = parts.reduce((a, p) => a + p.nilai, 0);
  const center = cell.proporsi ? `${nf(cell.nilai, decimals(cell.nilai))}%` : short(ind, total);
  el.innerHTML = `<div class="dn-wrap">
    <svg viewBox="0 0 120 120" role="img" aria-label="Komposisi ${esc(ind.nama)} ${period.label}">
      <circle cx="60" cy="60" r="${R}" fill="none" stroke="var(--line)" stroke-width="24"/>${segments(parts, total)}
      <circle cx="60" cy="60" r="31" fill="var(--card)"/>
      <text class="dn-c" x="60" y="57" text-anchor="middle" font-size="${cell.proporsi ? 13 : 11.5}" font-weight="900" fill="var(--ink)">${esc(center)}</text>
      <text class="dn-c" x="60" y="70" text-anchor="middle" font-size="7.5" font-weight="700" fill="var(--mut)">${cell.proporsi ? "lewat JMO" : `total ${period.label}`}</text>
    </svg>
    <ul class="leg">${legend(ind, cell, parts, total)}</ul>
  </div>
  ${cell.catatan_rincian ? `<p class="sm" style="margin:8px 0 0"><b>${esc(cell.catatan_rincian)}</b></p>` : ""}
  <p class="sm" style="margin:8px 0 0">Klik irisan atau keterangan untuk melihat detailnya.</p>`;
}

/** onPick(k) dipanggil saat irisan atau baris keterangan dipilih. */
export function initDonut(onPick) {
  const el = $("donut");
  el.addEventListener("click", (e) => {
    const t = e.target.closest("[data-k]");
    if (t) onPick(Number(t.dataset.k));
  });
  el.addEventListener("keydown", (e) => {
    const t = e.target.closest("circle[data-k]");
    if (t && (e.key === "Enter" || e.key === " ")) {
      e.preventDefault();
      onPick(Number(t.dataset.k));
    }
  });
}
