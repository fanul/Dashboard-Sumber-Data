// Grafik batang gap per kanwil dan tabel ringkasan kanwil. Klik kanwil untuk memfilter tabel kantor.
import { state, update } from "../core/state.js";
import { val, full, pct, esc } from "../core/fmt.js";
import { bindTips } from "../ui/tip.js";
import { PASTEL } from "../ui/icons.js";

const $ = (id) => document.getElementById(id);
const BAR = "#8b74e8", GAP = "#f0874a", JAK = PASTEL.cyan.aksen;
const unit = () => (state.data.indikator === "iuran" ? "rupiah" : "orang");

export const kanwilRows = () => [...state.data.kanwil].sort((a, b) => b.target_total - a.target_total);

export function renderKanwil() {
  const rows = kanwilRows(), s = unit();
  const max = Math.max(1, ...rows.map((r) => r.target_total)), ada = !!state.data.jakon;
  const W = 900, rh = 30, L = 170, H = rows.length * rh + 10;
  const bars = rows.map((r, i) => {
    const y = i * rh + 4, wb = ((r.baseline / max) * (W - L - 110)), wg = (Math.max(0, r.alokasi_gap) / max) * (W - L - 110), wj = (r.target_jakon / max) * (W - L - 110);
    const on = state.kw === r.kanwil ? " on" : "", dim = state.kw && !on ? ' opacity=".45"' : "";
    return `<g class="hit${on}" tabindex="0" data-tip="${i}"${dim}><rect class="bg" x="0" y="${y - 2}" width="${W}" height="${rh}" rx="8"/>` +
      `<text class="lbl" x="${L - 10}" y="${y + 17}" text-anchor="end">${esc(r.kanwil)}</text>` +
      `<rect class="mark" x="${L}" y="${y + 3}" width="${wb}" height="${rh - 10}" rx="7" fill="${BAR}"/>` +
      `<rect class="mark" x="${L + wb + 2}" y="${y + 3}" width="${wg}" height="${rh - 10}" rx="7" fill="${GAP}"/>` +
      (wj ? `<rect class="mark" x="${L + wb + wg + 4}" y="${y + 3}" width="${wj}" height="${rh - 10}" rx="7" fill="${JAK}"/>` : "") +
      `<text class="val" x="${L + wb + wg + wj + 14}" y="${y + 17}">${esc(val(r.target_total, s))}</text></g>`;
  }).join("");
  $("kwchart").innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Target per kanwil">${bars}</svg>`;
  $("kw-sub").innerHTML = `<span class="legend"><span><i style="background:${BAR}"></i>Baseline (proyeksi x porsi)</span>` +
    `<span><i style="background:${GAP}"></i>Alokasi gap</span>${ada ? `<span><i style="background:${JAK}"></i>Target Jakon</span>` : ""}</span>`;
  bindTips($("kwchart"), (k) => {
    const r = rows[Number(k)];
    return { title: r.kanwil, rows: [
      { color: BAR, label: "Baseline", value: val(r.baseline, s) },
      { color: GAP, label: "Alokasi gap", value: val(r.alokasi_gap, s) },
      { label: ada ? "Target non-Jakon" : "Target", value: val(r.target, s) },
      ...(ada ? [{ color: JAK, label: "Target Jakon", value: val(r.target_jakon, s) }, { label: "Target total", value: val(r.target_total, s) }] : []),
      { label: "Porsi realisasi", value: pct(r.porsi, 2) },
    ], note: "Klik untuk memfilter tabel kantor" };
  }, (k) => { const r = rows[Number(k)]; update({ kw: state.kw === r.kanwil ? "" : r.kanwil, page: 0 }); });
  renderTable(rows, s);
}

function renderTable(rows, s) {
  const tot = rows.reduce((t, r) => ({ realisasi: t.realisasi + r.realisasi, porsi: t.porsi + r.porsi, baseline: t.baseline + r.baseline,
    alokasi_gap: t.alokasi_gap + r.alokasi_gap, target: t.target + r.target, target_jakon: t.target_jakon + r.target_jakon,
    target_total: t.target_total + r.target_total, kolam: r.kolam == null ? null : (t.kolam || 0) + r.kolam }),
    { realisasi: 0, porsi: 0, baseline: 0, alokasi_gap: 0, target: 0, target_jakon: 0, target_total: 0, kolam: null });
  const ada = rows.some((r) => r.kolam != null), jk = !!state.data.jakon;
  const jkTd = (r) => (!jk ? "" : `<td>${val(r.target_jakon, s)}</td><td title="${esc(full(r.target_total, s))}"><b>${val(r.target_total, s)}</b></td>`);
  const cak = (r) => (!ada ? "" : `<td>${r.kolam ? val(r.kolam, s) : "-"}</td><td>${r.kolam ? pct(r.realisasi / r.kolam, 0) : "-"}</td>`);
  const tr = (r, cls = "") => `<tr class="${cls}" data-kw="${esc(r.kanwil || "")}"><td class="l"><span class="nm kw">${esc(r.kanwil || "Nasional")}</span></td>` +
    `<td title="${esc(full(r.realisasi, s))}">${val(r.realisasi, s)}</td>${cak(r)}<td>${pct(r.porsi, 2)}</td><td>${val(r.baseline, s)}</td>` +
    `<td>${val(r.alokasi_gap, s)}</td><td title="${esc(full(r.target, s))}"><b>${val(r.target, s)}</b></td>${jkTd(r)}` +
    `<td>${r.baseline ? pct(r.target / r.baseline - 1) : "-"}</td></tr>`;
  $("tb-kw").innerHTML = `<thead><tr><th class="l">Kanwil</th><th>Realisasi ${state.data.tahun_realisasi}</th>` +
    (ada ? `<th title="Potensi PU + BPU kabupaten/kota yang dilayani">Kolam potensi</th><th>Cakupan</th>` : "") + `<th>Porsi</th><th>Baseline</th>` +
    `<th>Alokasi gap</th><th>${jk ? "Target non-Jakon" : "Target"}</th>${jk ? "<th>Target Jakon</th><th>Target total</th>" : ""}<th>Kenaikan atas baseline</th></tr></thead>` +
    `<tbody>${rows.map((r) => tr(r, state.kw === r.kanwil ? "on" : "")).join("")}</tbody><tfoot>${tr(tot).replace("<tr", "<tr")}</tfoot>`;
}

export function initKanwil() {
  $("tb-kw").addEventListener("click", (e) => {
    const t = e.target.closest("tbody tr[data-kw]");
    if (t) update({ kw: state.kw === t.dataset.kw ? "" : t.dataset.kw, page: 0 });
  });
}
