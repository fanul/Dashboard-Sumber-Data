// Panel gap (target dikurangi proyeksi) per indikator, isian target per tahun, peringatan horizon, dan komposisi paket program.
import { state, update } from "../core/state.js";
import { val, full, nf, pct, esc } from "../core/fmt.js";
import { setOverride, overrides } from "../core/api.js";
import { PASTEL, WARNA } from "../ui/icons.js";

const $ = (id) => document.getElementById(id);

export function renderGap() {
  const th = state.data.tahun_target, mk = state.data.makro.status === "siap";
  $("gap-yr").textContent = `Tahun ${th}`;
  const rows = state.data.indikator.map((i) => {
    const g = i.gap, s = i.satuan, cls = g.gap_teknikal > 0 ? "up" : "down";
    return `<tr data-k="${i.key}"><td class="l"><span class="nm" style="--grace:${PASTEL[WARNA[i.key]].aksen}">${esc(i.nama)}</span></td>` +
      `<td title="${esc(full(g.target, s))}">${val(g.target, s)}</td><td title="${esc(full(g.teknikal, s))}">${val(g.teknikal, s)}</td>` +
      `<td><span class="pp ${g.gap_teknikal == null ? "flat" : cls}">${val(g.gap_teknikal, s)}</span></td>` +
      `<td>${g.target ? pct(g.teknikal / g.target) : "-"}</td>` + (mk ? `<td>${val(g.gap_makro, s)}</td>` : "") + `</tr>`;
  }).join("");
  const t = state.data.total;
  const totRow = `<tr><td class="l"><b>${esc(t.nama)}</b></td><td>${val(t.target, "orang")}</td><td>${val(t.teknikal, "orang")}</td>` +
    `<td><span class="pp ${t.gap_teknikal == null ? "flat" : t.gap_teknikal > 0 ? "up" : "down"}">${val(t.gap_teknikal, "orang")}</span></td><td>${t.target ? pct(t.teknikal / t.target) : "-"}</td>${mk ? "<td></td>" : ""}</tr>`;
  const i = state.data.indikator.find((x) => x.key === state.ind);
  const rinc = i.ick.rincian ? Object.entries(i.ick.rincian).map(([k, v]) => `<div><small>${esc(k)}</small><b>${nf(v)}</b></div>`).join("") : "";
  const o = overrides(th), warn = state.data.peringatan || [];
  $("gap").innerHTML = warn.map((w) => `<p class="warn">${esc(w)}</p>`).join("") + `<div class="scroll"><table class="tbl dtbl"><thead><tr><th class="l">Indikator</th><th>Target</th>` +
    `<th>Proyeksi teknikal</th><th>Gap</th><th>Capaian proyeksi</th>${mk ? "<th>Gap makro</th>" : ""}</tr></thead><tbody>${rows}</tbody><tfoot>${totRow}</tfoot></table></div>` +
    (rinc ? `<h4>Rincian target ICK ${state.data.tahun_ick} ${esc(i.nama)} (basis KPJ)</h4><div class="rk">${rinc}</div><p class="sm">${esc(i.ick.dasar)}</p>` : "") +
    `<div class="rg tin" role="group" aria-label="Isian target"><span>Target ${esc(i.nama)} ${th} (${i.satuan === "rupiah" ? "Rp" : "orang"})</span>` +
    `<input type="number" id="in-target" min="0" step="${i.satuan === "rupiah" ? 1e9 : 1000}" placeholder="kosongkan untuk ${th === state.data.tahun_ick ? "memakai ICK" : "tanpa target"}" value="${o[i.key] ?? ""}">` +
    `<button class="nb" id="btn-target">Simpan</button></div>` +
    `<p class="sm">${th === state.data.tahun_ick ? esc(state.data.indikator.find((x) => x.key === "iuran").ick.dasar) + " " :
      `ICK hanya menetapkan target ${state.data.tahun_ick}; untuk ${th} isi target tiap indikator di sini (tersimpan di browser per tahun). `}Gap positif berarti target di atas proyeksi; ` +
    `gap inilah yang dibagi habis ke kantor cabang di halaman Breakdown.</p>`;
}

export function initGap(reload) {
  $("gap").addEventListener("click", async (e) => {
    if (e.target.id === "btn-target") {
      setOverride(state.data.tahun_target, state.ind, $("in-target").value);
      if (await reload()) update({ data: state.data, t: Date.now() });
      return;
    }
    const tr = e.target.closest("tr[data-k]");
    if (tr) update({ ind: tr.dataset.k });
  });
}

export function renderPaket() {
  const p = state.data.paket, th = state.data.tahun_target;
  if (!p || !Object.keys(p).length) { $("paket").innerHTML = `<p class="sm">Proyeksi program belum lengkap.</p>`; return; }
  const parts = [
    { k: "lengkap_jp", lb: "JKK, JKM, JHT, dan JP", c: PASTEL.hijau.aksen },
    { k: "jht_tanpa_jp", lb: "JKK, JKM, dan JHT (tanpa JP)", c: PASTEL.biru.aksen },
    { k: "jkk_jkm_saja", lb: "JKK dan JKM saja", c: PASTEL.ungu.aksen },
  ];
  const tot = parts.reduce((t, x) => t + p[x.k], 0);
  const bar = parts.map((x) => `<i class="seg" style="--bc:${x.c};flex:${p[x.k]};border-radius:8px">${pct(p[x.k] / tot, 0)}</i>`).join("");
  $("paket").innerHTML = `<div class="pk-bar">${bar}</div><div class="kvs">` +
    parts.map((x) => `<div><small>${esc(x.lb)}</small><b>${val(p[x.k], "orang")}</b></div>`).join("") + `</div>` +
    `<p class="sm">Proyeksi teknikal ${th}, tanpa Jakon. TK JKK non-Jakon = jumlah ketiganya; TK JHT = dua bagian pertama; TK JP = bagian pertama.` +
    (state.data.rekonsiliasi.length ? ` Rekonsiliasi: ${esc(state.data.rekonsiliasi.join("; "))}.` : " Tidak ada proyeksi yang perlu dipangkas.") + `</p>`;
}
