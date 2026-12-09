// Panel uji ekonometrika lokal (bobot gap dari data provinsi BPS dan potensi kabupaten/kota) dan panel uji dasar baseline kantor
// (porsi, tren, MinT), keduanya dari backtest.
import { state } from "../core/state.js";
import { pct, esc } from "../core/fmt.js";

const $ = (id) => document.getElementById(id);

export function renderLokal() {
  const u = state.data.uji_lokal;
  $("lokal").closest("section").style.display = u ? "" : "none";
  if (!u) return;
  if (!u || u.status !== "siap") {
    $("lokal").innerHTML = `<p class="sub">Data provinsi belum tersedia. Jalankan scripts/petakan_provinsi.py dan scripts/bangun_provinsi.py.</p>`;
    return;
  }
  const head = u.asal.map((t) => `<th>${t} ke ${t + 1}</th>`).join("");
  const rows = u.langkah.map((s) => `<tr><td class="l">${esc(s.label)}</td>` +
    u.asal.map((t) => `<td>${s.per_asal[t] == null ? "-" : pct(s.per_asal[t], 1)}</td>`).join("") +
    `<td><b>${pct(s.wape, 1)}</b></td><td><span class="pp ${s.diterima || s.metode === u.terpilih ? "down" : "flat"}">` +
    `${s.metode === u.terpilih ? "Dipakai" : s.alasan === "pembanding" ? "Pembanding" : s.diterima ? "Diterima, lalu dilampaui" : "Ditolak"}</span></td><td class="l">${esc(s.alasan)}</td></tr>`).join("");
  $("lokal").innerHTML = `<p class="sub">Backtest: kenaikan nasional yang sebenarnya dari tahun asal ke tahun berikutnya dibagi ke kantor ` +
    `dengan tiap bobot, lalu dibandingkan dengan kenaikan aktual per kantor (WAPE, makin kecil makin tepat). ` +
    `Bobot lokal hanya dipakai bila deviasi-error-nya lebih kecil dari porsi realisasi pada tahun asal yang sama.</p>` +
    `<p>Terpilih untuk metode Potensi lokal: <b>${esc(u.label)}</b>.</p>` +
    `<div class="scroll"><table class="tbl dtbl"><thead><tr><th class="l">Bobot</th>${head}<th>Rata-rata</th><th>Keputusan</th><th class="l">Alasan</th></tr></thead>` +
    `<tbody>${rows}</tbody></table></div>` +
    `<p class="sm">Sumber: ${esc(u.sumber.map((s) => `${s.variabel} ${s.tahun.join(", ")}: ${s.sumber}`).join(" | "))}. ` +
    `Kantor dipetakan ke provinsi lewat kode dan nama kantor (data/eksternal/kantor_provinsi.csv); enam provinsi Papua digabung.</p>`;
}

const NAMA_DASAR = { porsi: "Porsi realisasi terakhir", tren: "Porsi tren uji per kantor", mint: "Rekonsiliasi MinT (nasional, kanwil, kantor)" };

/** Uji mundur dasar baseline: porsi dari tiap cara dikali jumlah kantor sebenarnya, deviasi-error WAPE per kantor. */
export function renderDasar() {
  const u = state.data.uji_dasar, d = state.data;
  if (!u?.asal?.length) return void ($("uji-dasar").innerHTML = `<p class="sub">Data kantor terlalu pendek untuk diuji.</p>`);
  const rows = Object.keys(NAMA_DASAR).map((m) => `<tr><td class="l">${NAMA_DASAR[m]}</td>` +
    u.per_asal[m].map((v) => `<td>${pct(v, 1)}</td>`).join("") + `<td><b>${pct(u.wape[m], 1)}</b></td>` +
    `<td><span class="pp ${m === u.terbaik ? "down" : "flat"}">${m === u.terbaik ? "Deviasi-error terkecil" : "-"}</span>` +
    `${m === d.dasar ? ` <span class="pp down">Dipakai</span>` : ""}</td></tr>`).join("");
  $("uji-dasar").innerHTML = `<p class="sub">Setiap cara melakukan forecasting porsi kantor dari data sampai tahun asal. Porsinya dikali jumlah ` +
    `kantor sebenarnya di tahun berikutnya, jadi yang diukur hanya ketepatan pembagian. Deviasi-error-nya WAPE per kantor (makin kecil makin tepat). ` +
    `Pilihan "uji mundur" memakai yang deviasi-error-nya terkecil.</p><div class="scroll"><table class="tbl dtbl"><thead><tr><th class="l">Dasar</th>` +
    u.asal.map((t) => `<th>${t} ke ${t + 1}</th>`).join("") + `<th>Rata-rata</th><th>Keputusan</th></tr></thead><tbody>${rows}</tbody></table></div>` +
    `<p class="sm">MinT: Wickramasuriya, Athanasopoulos, dan Hyndman (2019), JASA 114(526). W diagonal dari MAPE uji mundur ` +
    `setiap tingkat karena seri kantor terlalu pendek untuk menaksir kovarians penuh.</p>`;
}
