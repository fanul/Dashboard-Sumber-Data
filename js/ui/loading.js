// Tampilan saat data dimuat: bilah progres jumlah file dan kartu kerangka.
import { nf } from "../format.js";
import { $ } from "./dom.js";

const SKELETONS = 8;

/** Gambar kerangka sekali, lalu perbarui bilahnya lewat updateLoading. */
export function showLoading() {
  const tiles = $("tiles");
  tiles.setAttribute("aria-busy", "true");
  tiles.innerHTML = `<div class="load clay" role="progressbar" id="lp" aria-label="Memuat data"
      aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">
      <div class="load-h"><b>Memuat data</b><span id="lpt">Menyiapkan daftar file…</span></div>
      <div class="load-bar"><i id="lpf"></i></div>
    </div>` + Array.from({ length: SKELETONS }, (_, i) =>
      `<div class="tile skel" style="--n:${i}" aria-hidden="true"><span></span><span></span><span></span></div>`).join("");
}

export function updateLoading(done, total) {
  const bar = $("lp");
  if (!bar) return;
  const pct = total ? Math.round((done / total) * 100) : 0;
  bar.setAttribute("aria-valuenow", String(pct));
  $("lpf").style.width = `${total ? Math.max(4, pct) : 4}%`;
  $("lpt").textContent = total ? `${nf(done)} dari ${nf(total)} file · ${pct}%` : "Menyiapkan daftar file…";
  $("ds").textContent = total ? `Memuat data… ${pct}%` : "Memuat data…";
}
