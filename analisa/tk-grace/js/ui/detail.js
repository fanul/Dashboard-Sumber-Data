// Pop up detail kantor dan pop up definisi serta metode.
import { FLAGS, compare, series, flagsOf } from "../calc.js";
import { nf, pct, pp, growth, signed, esc } from "../fmt.js";
import { state, pair, kanwilName } from "../state.js";

const $ = (id) => document.getElementById(id);

function open(title, subtitle, html) {
  $("dt").textContent = title;
  $("dp").textContent = subtitle;
  $("db").innerHTML = html;
  try { $("dlg").showModal(); } catch { $("dlg").setAttribute("open", ""); }
  $("dx").focus();
}

function close() {
  try { $("dlg").close(); } catch { $("dlg").removeAttribute("open"); }
}

export function initDetail() {
  $("dx").addEventListener("click", close);
  $("dlg").addEventListener("click", (e) => { if (e.target === $("dlg")) close(); });
  $("btn-metode").addEventListener("click", openMethod);
  $("db").addEventListener("click", (e) => {
    const b = e.target.closest("[data-copy]");
    if (!b) return;
    navigator.clipboard?.writeText(state.data.query).then(() => { b.textContent = "Tersalin"; }, () => {});
  });
}

const ratio = (g, a) => (a > 0 ? g / a : null);

function stack(k) {
  const max = Math.max(1, ...k.a);
  return state.data.periode.map((p, i) => {
    const pay = k.a[i] - k.g[i];
    return `<div style="display:grid;grid-template-columns:44px 1fr 70px;gap:8px;align-items:center">` +
      `<b>${p.label}</b><div style="display:flex;gap:2px;height:16px">` +
      `<span style="width:${(pay / max) * 100}%;background:var(--pay);border-radius:4px 0 0 4px"></span>` +
      `<span style="width:${(k.g[i] / max) * 100}%;background:var(--grace);border-radius:0 4px 4px 0"></span></div>` +
      `<span class="sm">${pct(ratio(k.g[i], k.a[i]))}</span></div>`;
  }).join("");
}

export function openKantor(code) {
  const k = state.data.kantor.find((x) => x.k === code);
  if (!k) return;
  const { a, b } = pair();
  const per = state.data.periode;
  const m = compare(k, a, b), f = flagsOf(m);
  const kw = series(state.data.kantor.filter((x) => x.w === k.w));
  const nas = series(state.data.kantor);
  const cells = per.map((p, i) => `<div><small>${p.label}</small><b>${nf(k.a[i])}</b><span class="sm"> aktif</span><br>` +
    `<span class="sm">Grace ${nf(k.g[i])} · membayar ${nf(k.a[i] - k.g[i])}</span></div>`).join("");
  const sel = state.data.rekonsiliasi.selisih.filter((s) => s.kode === code);
  const html = `<div class="kv">${cells}</div>` +
    `<div style="display:flex;flex-direction:column;gap:6px"><h3>Komposisi TK aktif dan rasio grace</h3>${stack(k)}` +
    `<div class="legend"><span><i style="background:var(--pay)"></i>TK membayar</span><span><i style="background:var(--grace)"></i>TK grace</span></div></div>` +
    `<h3>Perubahan ${per[a].label} ke ${per[b].label}</h3>` +
    `<p>TK aktif ${growth(m.ga)} (${signed(m.da)}), TK membayar ${growth(m.gp)} (${signed(m.dp)}), TK grace ${growth(m.gg)} (${signed(m.dg)}). ` +
    `Rasio grace ${pct(m.rA)} menjadi ${pct(m.rB)} (${pp(m.dpp)}).</p>` +
    `<p>Pembanding ${per[b].label}: rasio Kanwil ${esc(kanwilName(k.w))} ${pct(ratio(kw.g[b], kw.a[b]))}, nasional ${pct(ratio(nas.g[b], nas.a[b]))}.</p>` +
    (f.length ? `<h3>Tanda</h3><dl>${f.map((x) => `<dt>${esc(FLAGS[x].label)}</dt><dd>${esc(FLAGS[x].desc)}</dd>`).join("")}</dl>` : "") +
    (k.x ? `<p class="warn">Kode ini tidak ada lagi di daftar kantor 2026. Kanwilnya ditebak dari huruf awal kode.</p>` : "") +
    (k.k === "J0X" ? `<p class="warn">J0X tampaknya kode penampungan: 99% TK aktifnya di 2024 berstatus grace, lalu hampir kosong setelahnya.</p>` : "") +
    (sel.length ? `<p class="warn">Selisih dengan rekap MIS: ${sel.map((s) => `${s.blth.slice(0, 4)} ${s.selisih > 0 ? "+" : ""}${nf(s.selisih)} TK`).join(", ")}.</p>` : "") +
    (m.aB < 5000 ? `<p class="sm">TK aktif di bawah 5.000, jadi kantor ini tidak diberi tanda agar rasio tidak bising.</p>` : "");
  const sub = [`Kanwil ${kanwilName(k.w)}`, k.kl, k.c && k.c !== k.k ? `induk ${k.c}` : ""].filter(Boolean).join(" · ");
  open(`${k.n} (${k.k})`, sub, html);
}

function openMethod() {
  const d = state.data;
  const html = `<dl>${d.definisi.map((x) => `<dt>${esc(x.nama)}</dt><dd>${esc(x.isi)}</dd>`).join("")}</dl>` +
    `<h3>Query yang dipakai</h3><pre class="q">${esc(d.query)}</pre>` +
    `<button class="nb copy" data-copy>Salin query</button>` +
    `<h3>Tanda kantor</h3><dl>${Object.values(FLAGS).map((x) => `<dt>${esc(x.label)}</dt><dd>${esc(x.desc)}</dd>`).join("")}</dl>` +
    `<p class="sm">Tanda hanya diberikan untuk kantor dengan TK aktif minimal 5.000 pada periode akhir.</p>` +
    `<h3>Sumber</h3><p>${esc(d.sumber)}</p>`;
  open("Definisi dan metode", "Cara membaca angka di halaman ini", html);
}
