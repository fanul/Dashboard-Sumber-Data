// Panel uji porsi segmen dan skala usaha di halaman Breakdown, dengan tombol animasinya (anim-porsi.js).
import { state } from "../core/state.js";
import { ujiPorsi } from "../core/api.js";
import { pct, esc } from "../core/fmt.js";
import { daftarAdegan, blokAnimasi } from "../ui/animasi.js";
import { adeganPorsi } from "./anim-porsi.js";
import { NAMA } from "./filters.js";

const $ = (id) => document.getElementById(id);
const LABEL = { segmen: "Segmen", skala: "Skala usaha" };
const cache = {};
const ambil = (ind) => (cache[ind] ||= ujiPorsi(ind));

daftarAdegan("porsi", async ({ indikator }) => {
  const d = await ambil(indikator);
  return (l) => adeganPorsi(l, indikator, NAMA[indikator], d);
});

function tabel(t, u) {
  if (!u.ada) return `<p class="sub"><b>${LABEL[t]}</b>: ${esc(u.alasan)}.</p>`;
  const rows = u.langkah.map((x) => `<tr><td class="l">${esc(x.label)}</td>` + u.asal.map((a) => `<td>${x.kantor[a] == null ? "-" : pct(x.kantor[a], 1)}</td>`).join("") +
    `<td><b>${pct(x.rata_kantor, 1)}</b></td><td>${pct(x.rata_nasional, 1)}</td><td>${x.cara === u.terbaik.kantor ? '<span class="pp down">Terbaik per kantor</span> ' : ""}` +
    `${x.cara === u.terbaik.nasional ? '<span class="pp flat">Terbaik nasional</span> ' : ""}${x.cara === u.dipakai ? '<span class="pp down">Dipakai</span>' : ""}</td></tr>`).join("");
  return `<h4>${LABEL[t]}</h4><div class="scroll"><table class="tbl dtbl"><thead><tr><th class="l">Cara menebak</th>${u.asal.map((a) => `<th>${a} ke ${a + 1}</th>`).join("")}` +
    `<th>Rata-rata per kantor</th><th>Rata-rata nasional</th><th>Keputusan</th></tr></thead><tbody>${rows}</tbody></table></div>` +
    `<p class="sm">${u.cukup ? "Komposisi tahun lalu sudah yang paling tepat per kantor, jadi tetap dipakai." : "Ada cara yang sedikit lebih tepat per kantor; komposisi tahun lalu tetap dipakai sampai diputuskan lain."}</p>`;
}

let nomor = 0, tampil = null;
export async function renderPorsi() {
  const ind = state.ind;
  if (ind === tampil) return;
  tampil = ind;
  const ini = ++nomor;
  const d = await ambil(ind).catch(() => null);
  if (ini !== nomor) return;
  if (!d) return void ($("uji-porsi").innerHTML = `<p class="sub">Uji porsi belum bisa dimuat.</p>`);
  $("uji-porsi").innerHTML = `<p class="sub">Target program dibagi ke segmen dan skala usaha memakai komposisi tahun terakhir. Di sini tiga cara menebak komposisi diuji mundur: ` +
    `data sampai tahun asal dipakai menebak komposisi tahun berikutnya, lalu dicocokkan. Ukurannya jarak total tebakan dari kenyataan per jumlah nyata (makin kecil makin tepat).</p>` +
    tabel("segmen", d.segmen) + tabel("skala", d.skala) + blokAnimasi("porsi", { indikator: ind }, "Animasi uji komposisi: riwayat, tiga cara menebak, hasil uji, kesimpulan.");
}
