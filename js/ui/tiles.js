// Delapan kartu angka untuk tahun terpilih, dengan perubahan dari tahun sebelumnya.
import { esc, nf, short, star, isPercent } from "../format.js";
import { state, update } from "../state.js";
import { $ } from "./dom.js";
import { iconSvg } from "./icons.js";

function changeText(ind, dy, periods) {
  const cell = ind.seri[dy];
  const prev = dy > 0 ? ind.seri[dy - 1] : null;
  if (cell.nilai == null) {
    const why = cell.rincian || cell.proporsi
      ? "Tidak ada angka yang sebanding, lihat rincian"
      : cell.keterangan ? `Laporan ${periods[dy].label} tidak memuat angka ini` : "Belum ada laporan";
    return `<span class="ch na">${esc(why)}</span>`;
  }
  if (cell.tidak_sebanding && dy > 0) {
    return `<span class="ch na">Ukuran beda dari ${periods[dy - 1].label}, tidak dibandingkan</span>`;
  }
  if (!prev || prev.nilai == null) {
    return `<span class="ch na">Tidak ada pembanding ${dy ? periods[dy - 1].label : ""}</span>`;
  }
  const pct = isPercent(ind);
  const dv = pct ? cell.nilai - prev.nilai : (cell.nilai / prev.nilai - 1) * 100;
  const sign = dv >= 0 ? "+" : "";
  return `<span class="ch${dv < 0 ? " dn" : ""}">${sign}${nf(dv, 1)}${pct ? " poin" : "%"} dari ${periods[dy - 1].label}${star(cell)}</span>`;
}

function tile(ind, i, { cur, dy, model }) {
  const cell = ind.seri[dy];
  const label = model.periode[dy].label;
  return `<div class="tile${i === cur ? " on" : ""}" data-i="${i}" style="--a:${ind.aksen};--t:${ind.latar};--n:${i}">
    <div class="ico">${iconSvg(ind.ikon)}</div>
    <p class="lb">${esc(ind.nama)} ${label}</p>
    <button class="num${cell.nilai == null ? " na" : ""}" data-i="${i}" data-j="${dy}" aria-haspopup="dialog">${esc(short(ind, cell.nilai) + star(cell))}</button>
    ${changeText(ind, dy, model.periode)}
  </div>`;
}

export function renderTiles() {
  const el = $("tiles");
  el.setAttribute("aria-label", `Angka ${state.model.periode[state.dy].label}`);
  el.removeAttribute("aria-busy");
  el.innerHTML = state.model.indikator.map((ind, i) => tile(ind, i, state)).join("");
}

export function initTiles() {
  $("tiles").addEventListener("click", (e) => {
    const t = e.target.closest(".tile");
    if (t && !e.target.closest(".num")) update({ cur: Number(t.dataset.i) });
  });
}
