// Panel gap (target dikurangi proyeksi) per indikator, isian target per tahun, dan peringatan horizon.
import { state, update } from "../core/state.js";
import { val, full, nf, pct, esc } from "../core/fmt.js";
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
  const warn = state.data.peringatan || [];
  $("gap").innerHTML = warn.map((w) => `<p class="warn">${esc(w)}</p>`).join("") + `<div class="scroll"><table class="tbl dtbl"><thead><tr><th class="l">Indikator</th><th>Target</th>` +
    `<th>Proyeksi teknikal</th><th>Gap</th><th>Capaian proyeksi</th>${mk ? "<th>Gap makro</th>" : ""}</tr></thead><tbody>${rows}</tbody><tfoot>${totRow}</tfoot></table></div>` +
    (rinc ? `<h4>Rincian target ICK ${state.data.tahun_ick} ${esc(i.nama)} (basis KPJ)</h4><div class="rk">${rinc}</div><p class="sm">${esc(i.ick.dasar)}</p>` : "") +
    `<p class="sm"><button class="nb" data-ke="kunci-nas">Ubah target di panel Kunci target nasional</button></p>` +
    `<p class="sm">${th === state.data.tahun_ick ? esc(state.data.indikator.find((x) => x.key === "iuran").ick.dasar) + " " :
      `ICK hanya menetapkan target ${state.data.tahun_ick}; untuk ${th} kunci TK total atau program di panel Kunci target nasional (tersimpan di browser per tahun). `}Gap positif berarti target di atas proyeksi; ` +
    `gap inilah yang dibagi habis ke kantor cabang di halaman Breakdown.</p>`;
}

export function initGap() {
  $("gap").addEventListener("click", (e) => {
    const ke = e.target.closest("[data-ke]");
    if (ke) return $(ke.dataset.ke)?.scrollIntoView({ behavior: "smooth", block: "start" });
    const tr = e.target.closest("tr[data-k]");
    if (tr) update({ ind: tr.dataset.k });
  });
}
