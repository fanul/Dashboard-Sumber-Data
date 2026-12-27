// Tampilan saat data dimuat: bilah progres jumlah file dan kartu kerangka.
import { nf } from "../format.js";
import { $ } from "./dom.js";

const SKELETONS = 8;
const TUNDA_MS = 350; // pemuatan cepat tidak perlu bilah progres; tampilkan hanya bila lebih lama dari ini
let timer = null, tergambar = false;

/** Tandai sibuk; kerangka dan bilah progres baru digambar bila pemuatan melewati TUNDA_MS. */
export function showLoading() {
  $("tiles").setAttribute("aria-busy", "true");
  timer = setTimeout(gambar, TUNDA_MS);
}

/** Hentikan penundaan saat data selesai dimuat atau gagal. */
export function endLoading() {
  clearTimeout(timer);
  tergambar = false;
}

function gambar() {
  tergambar = true;
  const tiles = $("tiles");
  tiles.innerHTML = `<div class="load clay" role="progressbar" id="lp" aria-label="Memuat data"
      aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">
      <div class="load-h"><b>Memuat data</b><span id="lpt">Menyiapkan daftar file…</span></div>
      <div class="load-bar"><i id="lpf"></i></div>
    </div>` + Array.from({ length: SKELETONS }, (_, i) =>
      `<div class="tile skel" style="--n:${i}" aria-hidden="true"><span></span><span></span><span></span></div>`).join("");
}

export function updateLoading(done, total) {
  const bar = $("lp");
  if (!tergambar || !bar) return;
  const pct = total ? Math.round((done / total) * 100) : 0;
  bar.setAttribute("aria-valuenow", String(pct));
  $("lpf").style.width = `${total ? Math.max(4, pct) : 4}%`;
  $("lpt").textContent = total ? `${nf(done)} dari ${nf(total)} file · ${pct}%` : "Menyiapkan daftar file…";
  $("ds").textContent = total ? `Memuat data… ${pct}%` : "Memuat data…";
}
