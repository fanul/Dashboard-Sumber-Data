// Pop up detail kantor dan pop up definisi serta metode.
import { PAKET, WARNA_SEG, WARNA_PAKET, WARNA_SKALA, ringkas, total, bagi } from "../calc.js";
import { nf, pct, esc } from "../fmt.js";
import { state, kanwilName, perLabel } from "../state.js";
import { icon, PASTEL, setAccent } from "./icons.js";

const $ = (id) => document.getElementById(id);

/** Buka dialog bergaya dasbor utama: ikon dan warna kepala mengikuti aksen. */
export function openDialog({ icon: ic = "users", accent = PASTEL.ungu, title, subtitle, html }) {
  setAccent(accent);
  $("di").innerHTML = icon(ic);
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
  $("dlg").addEventListener("close", () => setAccent(PASTEL.ungu));
  $("btn-metode").addEventListener("click", openMethod);
}

/** Tabel per tahun: satu baris per bagian, angka orang dan porsi terhadap penyebut baris. */
function tabel(judul, nama, warna, nilai, rs) {
  const per = state.data.periode;
  const rows = nama.map((nm, j) => `<tr><td class="l"><i class="dotk" style="background:${warna[j]}"></i>${esc(nm)}</td>` +
    rs.map((r) => { const v = nilai(r), t = v.reduce((a, b) => a + b, 0); return `<td>${nf(v[j])}<br><span class="sm">${pct(bagi(v[j], t))}</span></td>`; }).join("") + `</tr>`).join("");
  return `<h4>${esc(judul)}</h4><div class="scroll"><table><thead><tr><th class="l">Bagian</th>${per.map((p) => `<th>${p.label}</th>`).join("")}</tr></thead><tbody>${rows}</tbody></table></div>`;
}

const porsi = (r) => [bagi(r.seg("jkk")[0], r.jkk), bagi(r.jp, r.jkk), bagi(r.skala("jkk")[4], r.seg("jkk")[0])];

export function openKantor(code) {
  const k = state.data.kantor.find((x) => x.k === code);
  if (!k) return;
  const d = state.data, rs = k.v.map(ringkas), r = rs[state.per], nPer = d.periode.length;
  const kw = ringkas(total(d.kantor.filter((x) => x.w === k.w), nPer)[state.per]);
  const nas = ringkas(total(d.kantor, nPer)[state.per]);
  const lab = ["Porsi PU", "Porsi ikut JP", "Porsi PU di usaha mikro"];
  const band = lab.map((l, i) => `<tr><td class="l">${l}</td><td><b>${pct(porsi(r)[i])}</b></td><td>${pct(porsi(kw)[i])}</td><td>${pct(porsi(nas)[i])}</td></tr>`).join("");
  const html = `<div class="kvs">${[["TK aktif JKK dan JKM", r.jkk], ["TK aktif JHT", r.jht], ["TK aktif JP", r.jp]]
    .map(([l, v]) => `<div><small>${l} ${perLabel()}</small><b>${nf(v)}</b></div>`).join("")}</div>` +
    `<h4>Dibanding kanwil dan nasional, ${perLabel()}</h4><table><thead><tr><th class="l">Ukuran</th><th>Kantor ini</th>` +
    `<th>Kanwil ${esc(kanwilName(k.w))}</th><th>Nasional</th></tr></thead><tbody>${band}</tbody></table>` +
    tabel("Per segmen (TK aktif JKK)", d.segmen.map((s) => s.nama), WARNA_SEG, (x) => x.seg("jkk"), rs) +
    tabel("Per paket program", PAKET, WARNA_PAKET, (x) => x.paket, rs) +
    tabel("Per skala usaha (TK aktif JKK)", d.skala.map((s) => s.nama), WARNA_SKALA, (x) => x.skala("jkk"), rs) +
    `<p class="sm">JHT per segmen ${perLabel()}: PU ${nf(r.seg("jht")[0])}, BPU ${nf(r.seg("jht")[1])}, PMI ${nf(r.seg("jht")[2])}.</p>`;
  const sub = [`Kanwil ${kanwilName(k.w)}`, k.kl].filter(Boolean).join(" · ");
  openDialog({ icon: "bld", accent: PASTEL.oranye, title: `${k.n} (${k.k})`, subtitle: sub, html });
}

function openMethod() {
  const d = state.data;
  const html = `<dl><dt>TK aktif</dt><dd>Jumlah tenaga kerja berstatus aktif posisi Desember, dari kolom tk_aktif_jkk, tk_aktif_jht, dan tk_aktif_jpn file kantor.</dd>` +
    `<dt>Segmen</dt><dd>${d.segmen.map((s) => esc(s.nama)).join(", ")}.</dd>` +
    `<dt>Paket program</dt><dd>Bersarang: lengkap = TK aktif JP; JKK, JKM, dan JHT = JHT − JP; hanya JKK dan JKM = JKK − JHT.</dd>` +
    `<dt>Skala usaha</dt><dd>${d.skala.map((s) => `${s.kode}: ${esc(s.nama)}`).join("; ")}.</dd></dl>` +
    `<h4>Catatan</h4><ul class="notes">${d.catatan.map((c) => `<li>${esc(c)}</li>`).join("")}</ul><h4>Sumber</h4><p>${esc(d.sumber)}</p>`;
  openDialog({ icon: "clip", accent: PASTEL.ungu, title: "Definisi dan metode", subtitle: "Cara membaca angka di halaman ini", html });
}
