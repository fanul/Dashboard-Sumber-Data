// Panel halaman Kanwil: kartu ringkasan, uji mundur skenario, proyeksi per kanwil, matriks porsi gap per kanwil, dan pemeriksaan dari bawah.
import { state } from "../core/state.js";
import { setSkenarioKw } from "../core/api.js";
import { val, full, pct, nf, esc } from "../core/fmt.js";
import { icon, PASTEL } from "../ui/icons.js";
import { RUMUS } from "./anim-kanwil-proyeksi.js";
import { baris, legenda, pasangTip, tipAttr } from "./panel-grafik.js";

const $ = (id) => document.getElementById(id);
const unit = () => (state.data.indikator === "iuran" ? "rupiah" : "orang");
const sk = () => state.data.skenario_kanwil;
const panas = (v, maks) => `style="background:color-mix(in srgb, ${PASTEL.ungu.aksen} ${Math.round(Math.min(1, v / (maks || 1)) * 38)}%, #fff)"`;

export function renderTiles() {
  const d = state.data, s = unit(), k = sk(), uji = k.uji.langkah.find((x) => x.skenario === k.dipakai);
  const pindah = k.iterasi.reduce((t, x) => t + x.dalam_kanwil + x.antar_kanwil, 0), antar = k.iterasi.reduce((t, x) => t + x.antar_kanwil, 0);
  const terbesar = [...k.kanwil].sort((a, b) => b.gap_akhir - a.gap_akhir)[0];
  const defs = [
    { c: "oranye", ic: "split", lb: "Gap nasional yang dibagi", v: val(k.gap, s), full: full(k.gap, s), ch: `Target ${val(d.nasional.target, s)} dikurangi proyeksi ${val(d.nasional.baseline, s)}` },
    { c: "ungu", ic: "target", lb: "Skenario dipakai", v: k.label, ch: `${k.mode === "manual" ? "Dipilih manual" : "Terbaik menurut uji"}, deviasi-error ${uji?.wape == null ? "-" : pct(uji.wape, 1)}`, kecil: true },
    { c: "biru", ic: "bld", lb: "Kanwil dengan gap terbesar", v: terbesar.kanwil, ch: `${val(terbesar.gap_akhir, s)} (${pct(terbesar.gap_akhir / (k.gap || 1), 1)} dari gap)`, kecil: true },
    { c: "hijau", ic: "grow", lb: "Pemeriksaan dari bawah", v: `${k.iterasi.length} putaran`, ch: `${val(pindah, s)} dipindah, ${val(antar, s)} antar kanwil; ${k.lewat.length} kantor baseline-nya sudah di atas potensi` },
  ];
  $("tiles").removeAttribute("aria-busy");
  $("tiles").innerHTML = defs.map((x, i) => {
    const p = PASTEL[x.c];
    return `<div class="tile" style="--a:${p.aksen};--t:${p.latar};--n:${i}"><div class="ico">${icon(x.ic)}</div><p class="lb">${esc(x.lb)}</p>` +
      `<span class="num" ${x.full ? `title="${esc(x.full)}"` : ""}${x.kecil ? ' style="font-size:1.05rem;white-space:normal;overflow-wrap:anywhere"' : ""}>${esc(x.v)}</span><span class="ch">${esc(x.ch)}</span></div>`;
  }).join("");
}

export function renderUji() {
  const k = sk(), asal = k.uji.asal, dipakai = k.dipakai;
  const rows = k.uji.langkah.map((x) => `<tr><td class="l">${esc(x.label)}</td>` +
    asal.map((t) => `<td>${x.per_asal[t] == null ? "-" : pct(x.per_asal[t], 1)}</td>`).join("") +
    `<td><b>${x.wape == null ? "-" : pct(x.wape, 1)}</b></td><td>${x.terbaik ? '<span class="pp down">Terbaik</span> ' : ""}${x.skenario === dipakai ? '<span class="pp down">Dipakai</span>' : ""}</td>` +
    `<td><button class="nb" data-skw="${x.skenario}"${x.skenario === dipakai && k.mode === "manual" ? " disabled" : ""}>Pakai</button></td></tr>`).join("");
  const ada = k.uji.langkah.filter((x) => x.wape != null).sort((a, b) => a.wape - b.wape), mk = Math.max(...ada.map((x) => x.wape), 0.01);
  $("uji").innerHTML = `<p class="sub">Setiap skenario membagi kenaikan nasional yang sebenarnya dari tahun asal ke tahun berikutnya ke kanwil, lalu dibandingkan dengan ` +
    `kenaikan nyata tiap kanwil (WAPE, makin kecil makin tepat). Yang terkecil dipilih otomatis; pengguna boleh memilih skenario lain.</p>` +
    `<div style="margin:10px 0">${ada.map((x) => baris(x.label, [{ nilai: x.wape, c: x.terbaik ? "hijau" : "ungu" }], mk, `${pct(x.wape, 1)}${x.terbaik ? "  terbaik" : ""}`,
      { title: x.label, rows: [...asal.map((t) => ({ label: `${t} ke ${t + 1}`, value: x.per_asal[t] == null ? "-" : pct(x.per_asal[t], 1) })), { label: "Rata-rata (WAPE)", value: pct(x.wape, 1) }],
        note: x.terbaik ? "Terbaik menurut uji mundur" : "Makin kecil makin tepat" })).join("")}</div>` +
    `<div class="scroll"><table class="tbl dtbl"><thead><tr><th class="l">Skenario</th>${asal.map((t) => `<th>${t} ke ${t + 1}</th>`).join("")}<th>Rata-rata</th><th>Keputusan</th><th></th></tr></thead>` +
    `<tbody>${rows}</tbody></table></div><p class="sm">Potensi domisili memakai sheet potensi kabupaten/kota (Pak Pram Cascading 2025) dikurangi realisasi tahun asal. ` +
    `Peserta DKI tercatat di alamat pemberi kerja sedangkan potensinya menurut tempat tinggal pekerja, jadi skenario Jabodetabek bersama menyatukan potensi DKI, Banten, dan sekitarnya.</p>`;
  pasangTip("uji");
  $("uji").onclick = (e) => {
    const b = e.target.closest("[data-skw]");
    if (b) { setSkenarioKw(b.dataset.skw); document.dispatchEvent(new CustomEvent("skenario-kw")); }
  };
}

export function renderMatriks() {
  const k = sk(), s = unit(), nama = Object.keys(k.skenario), rows = [...k.kanwil].sort((a, b) => b.gap_akhir - a.gap_akhir);
  const maks = Math.max(...rows.flatMap((r) => nama.map((n) => r.porsi[n])), 0.01);
  $("matriks").innerHTML = `<thead><tr><th class="l">Kanwil</th>${nama.map((n) => `<th title="${esc(k.skenario[n])}">${esc(k.skenario[n])}</th>`).join("")}` +
    `<th>Gap menurut skenario</th><th>Gap setelah pemeriksaan</th></tr></thead><tbody>` + rows.map((r) => `<tr><td class="l"><span class="nm kw">${esc(r.kanwil)}</span></td>` +
    `${nama.map((n) => `<td ${panas(r.porsi[n], maks)} ${tipAttr({ title: r.kanwil, rows: [{ label: k.skenario[n], value: pct(r.porsi[n], 2) }, { label: "Realisasi sekarang", value: val(r.realisasi, s) },
      { label: "Gap bila skenario ini", value: val(r.porsi[n] * k.gap, s) }], note: n === k.dipakai ? "Skenario yang dipakai" : "Porsi gap kanwil menurut skenario ini" })}${n === k.dipakai ? ' class="on"' : ""}>${n === k.dipakai ? `<b>${pct(r.porsi[n], 1)}</b>` : pct(r.porsi[n], 1)}</td>`).join("")}` +
    `<td>${val(r.gap_awal, s)}</td><td><b>${val(r.gap_akhir, s)}</b></td></tr>`).join("") + "</tbody>";
  pasangTip("matriks");
}

/** Proyeksi tiap kanwil dengan uji statistik yang sama seperti cabang: gerbang gabungan per rumus, lalu rumus terpilih per kanwil. */
export function renderProyeksi() {
  const k = sk(), s = unit(), pj = k.proyeksi, gb = Object.entries(pj.gabungan);
  const gate = gb.map(([r, v]) => `<tr><td class="l">${esc(RUMUS[r] || r)}</td><td>${nf(v.n)}</td><td>${v.mape == null ? "-" : pct(v.mape, 1)}</td><td>${v.mpe == null ? "-" : pct(v.mpe, 1)}</td>` +
    `<td>${v.bias_p == null ? "-" : v.bias_p.toFixed(3).replace(".", ",")}</td><td>${v.autokorelasi_p == null ? "-" : v.autokorelasi_p.toFixed(3).replace(".", ",")}</td>` +
    `<td><span class="pp ${v.lolos ? "down" : "flat"}">${r === "naive" ? "Pembanding" : v.lolos ? "Lolos" : "Gagal"}</span></td><td class="l">${esc(r === "naive" ? "Patokan, tidak digerbang" : v.alasan.join("; ") || "-")}</td></tr>`).join("");
  const kw = pj.kanwil.map((r) => `<tr><td class="l"><span class="nm kw">${esc(r.kanwil)}</span></td><td class="l">${esc(RUMUS[r.model] || r.model)}${r.lolos ? "" : " *"}</td>` +
    `<td>${r.mape == null ? "-" : pct(r.mape, 1)}</td><td>${val(r.realisasi, s)}</td><td><b>${val(r.proyeksi, s)}</b></td></tr>`).join("");
  const mk = Math.max(...pj.kanwil.map((r) => Math.max(r.realisasi, r.proyeksi)), 1);
  const grafik = `<h4 class="ks-h">Realisasi dan proyeksi ${pj.ke} tiap kanwil</h4>` + [...pj.kanwil].sort((a, b) => b.proyeksi - a.proyeksi).map((r) =>
    baris(r.kanwil, [{ nilai: r.realisasi, c: "ungu", pudar: true }, { nilai: r.proyeksi, c: "biru" }], mk, `${val(r.proyeksi, s)}  ${r.realisasi ? `${r.proyeksi >= r.realisasi ? "+" : "−"}${pct(Math.abs(r.proyeksi / r.realisasi - 1), 1)}` : ""}`,
      { title: r.kanwil, rows: [{ label: "Realisasi", value: val(r.realisasi, s) }, { label: `Proyeksi ${pj.ke}`, value: val(r.proyeksi, s) }, { label: "Rumus", value: `${RUMUS[r.model] || r.model}${r.lolos ? "" : " *"}` },
        { label: "MAPE uji", value: r.mape == null ? "-" : pct(r.mape, 1) }, { label: "Rumus dicoba", value: String(r.dicoba) }], note: r.lolos ? "Lolos gerbang gabungan" : "Tidak ada rumus yang lolos; dipakai MAPE terendah" })).join("") +
    legenda([["ungu", "realisasi"], ["biru", `proyeksi ${pj.ke}`]]);
  $("proyeksi").innerHTML = grafik + `<p class="sub" style="margin-top:14px">Skenario proyeksi melakukan forecasting tiap kanwil dengan rumus yang sama seperti cabang (data kanwil = jumlah kantornya, 4 sampai 5 titik Desember). ` +
    `Tiap rumus diuji mundur satu tahun di setiap kanwil, lalu semua kanwil diuji gabungan: bias rata-rata (uji t) dan autokorelasi antar tahun menjadi gerbang. ` +
    `Rumus yang gagal tidak dipakai di kanwil mana pun.</p><div class="scroll"><table class="tbl dtbl"><thead><tr><th class="l">Rumus</th><th>Titik uji</th><th>MAPE</th><th>Bias rata-rata</th>` +
    `<th>p bias</th><th>p autokorelasi</th><th>Gerbang</th><th class="l">Alasan</th></tr></thead><tbody>${gate}</tbody></table></div>` +
    `<p class="sub" style="margin-top:14px">Rumus terpilih tiap kanwil (greedy: pertama yang lolos MAPE, lebih jitu dari naive, dan lolos gerbang). Tanda * = tidak ada yang lolos, dipakai MAPE terendah.</p>` +
    `<div class="scroll"><table class="tbl dtbl"><thead><tr><th class="l">Kanwil</th><th class="l">Rumus</th><th>MAPE uji</th><th>Realisasi</th><th>Proyeksi ${pj.ke}</th></tr></thead><tbody>${kw}</tbody></table></div>`;
  pasangTip("proyeksi");
}
