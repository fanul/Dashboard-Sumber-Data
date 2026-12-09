// Panel "Analisa cabang lima lapis": diagnosis lapis terikat tiap kantor (PU atau BPU) dari kerangka ALCT. Angka dari
// /api/analisa-layer (services/analisa_layer.py). Hanya L1 (kolam) dan L5 (retensi) terukur; L2 sampai L4 tidak punya data.
import { esc, nf, pct, short } from "../core/fmt.js";
import { PASTEL } from "../ui/icons.js";
import { wheelPick } from "../ui/wheelpick.js";
import { pasangTip, tipAttr, ubin } from "./panel-grafik.js";
import { kartuKantor } from "./layer-kantor.js";

export const WARNA = { OK: "hijau", L5: "oranye", L34: "biru", L1: "pink", DATA: "kuning" };
export const NAMA_SEG = { PU: "Penerima upah (PPU)", BPU: "Bukan penerima upah (PBPU)" };
const URUT = ["L5", "L34", "L1", "OK", "DATA"];
const LAPIS = [["L1", "Demografi dan makro", "Kolam potensi per kantor, pasar kerja provinsi", true], ["L2", "Regulasi dan penegakan", "Tidak ada data per kantor atau provinsi", false],
  ["L3", "Kanal dan sistem", "Tidak ada data agen, JMO, auto-debit; terlihat lewat peserta baru", false], ["L4", "Literasi dan kemauan bayar", "Tidak ada survei; terlihat lewat peserta baru dan churn", false],
  ["L5", "Kepesertaan aktif dan retensi", "Aktif, keluar, dan peserta baru per kantor", true]];
const AKSI = { L5: "Retensi: turunkan churn ke median segmen (pengingat bayar, auto-debit, penagihan awal).", L34: "Akuisisi: naikkan peserta baru ke median segmen (kanal dan edukasi).",
  L1: "Kolam: periksa target atau koreksi kolam, karena kenaikan yang dituntut melebihi sisa potensi.", OK: "Tumbuh wajar: pertahankan.", DATA: "Aktif melebihi kolam: koreksi data kolam sebelum didiagnosis." };
const $ = (id) => document.getElementById(id);
const IKON_KANTOR = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0119 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>';
let seg = "BPU", kode = null, picker = null;

export const peluang = (r) => (r.lapis === "L5" ? r.gain_retensi : r.lapis === "L34" ? r.gain_akuisisi : r.lapis === "L1" ? Math.max(0, r.net_perlu - Math.max(r.ruang, 0)) : 0);

export function renderLayer(d) {
  const el = $("layer");
  if (!d) return void (el.innerHTML = `<p class="sub">Menghitung diagnosis lima lapis…</p>`);
  const h = d.harapan_tercapai, n = d.nasional[seg], rows = d.kantor.filter((r) => r.segmen === seg), th = String(d.tahun_realisasi), nr = n.net_riwayat;
  const tombol = Object.keys(NAMA_SEG).map((k) => `<button class="nb" data-seg="${k}" aria-pressed="${k === seg}">${esc(NAMA_SEG[k])}</button>`).join("");
  const kw = [...new Set(rows.map((r) => r.kanwil))].sort(), per = (k) => { const x = Object.fromEntries(URUT.map((l) => [l, 0])); rows.filter((r) => r.kanwil === k).forEach((r) => x[r.lapis]++); return x; };
  const bar = kw.map((k) => {
    const x = per(k), tot = Object.values(x).reduce((a, b) => a + b, 0) || 1;
    return `<div class="ks-row kw-ks-row"><b>${esc(k)}</b><div class="ks-bar">${URUT.filter((l) => x[l]).map((l) => `<i class="hit" ${tipAttr({ title: `${k}: ${d.lapis[l]}`, rows: [{ color: PASTEL[WARNA[l]].aksen, label: "Jumlah kantor", value: nf(x[l]) }, { label: "Porsi kantor kanwil", value: pct(x[l] / tot, 0) }] })} style="flex:${x[l] / tot};background:${PASTEL[WARNA[l]].aksen}">${x[l] / tot >= 0.12 ? nf(x[l]) : ""}</i>`).join("")}</div><span>${nf(tot)} kantor</span></div>`;
  }).join("");
  const lg = `<div class="ks-leg">${URUT.map((l) => `<span><i style="background:${PASTEL[WARNA[l]].aksen}"></i>${esc(d.lapis[l])}</span>`).join("")}</div>`;
  const top = rows.filter((r) => peluang(r) > 0).sort((a, b) => peluang(b) - peluang(a)).slice(0, 15);
  const tb = top.map((r) => `<tr><td class="l"><span class="nm kw">${esc(r.nama)}</span> <span class="sm">${esc(r.kode)} · ${esc(r.kanwil)}</span></td><td><span style="background:${PASTEL[WARNA[r.lapis]].latar};padding:2px 8px;border-radius:8px;font-weight:800;white-space:nowrap">${esc(d.lapis[r.lapis])}</span></td>` +
    `<td>${pct(r.cakupan, 0)}</td><td>${pct(r.churn, 0)}</td><td>${pct(r.akuisisi, 0)}</td><td>${short(r.net_perlu)}</td><td><b>${short(peluang(r))}</b></td><td>${pct(d.ringkas[r.kode]?.peluang_kini, 0)} → <b>${pct(d.ringkas[r.kode]?.peluang_utama, 0)}</b></td></tr>`).join("");
  const tl = ubin([{ c: "ungu", ic: "users", lb: "Aktif dan kolam", v: short(n.aktif), ch: `kolam ${short(n.kolam)}, cakupan ${pct(n.aktif / n.kolam, 0)}` },
    { c: "oranye", ic: "grow", lb: "Kenaikan bersih dituntut", v: short(n.net_perlu), ch: `nyata ${th}: ${short(nr[th])}, tahun sebelumnya ${short(nr[String(th - 1)])}` },
    { c: "biru", ic: "target", lb: "Upaya peserta baru", v: `x${nf(n.gross_perlu / n.baru, 2)}`, ch: `${short(n.gross_perlu)} dituntut vs ${short(n.baru)} nyata` },
    { c: "kuning", ic: "act", lb: "Kolam perlu dikoreksi", v: nf(n.per_lapis.DATA || 0), ch: `dari ${nf(n.kantor)} kantor` }]);
  const sb = (l, nm, ket, ok) => `<tr><td class="l"><b>${l}</b> ${esc(nm)}</td><td>${ok ? "Terukur" : "Tidak ada data"}</td><td class="l sm">${esc(ket)}</td></tr>`;
  el.innerHTML = `<p class="sub">Kerangka lima lapis (dari chat Gemini): hasil nyata dibatasi lapis terlemah. Hanya L1 dan L5 yang punya data per kantor, jadi tiap kantor diberi satu lapis terikat dengan ambang dari persentil data sendiri ` +
    `(churn di atas p75 = retensi, peserta baru di bawah p25 = kanal dan literasi, kenaikan melebihi sisa kolam = kolam). Target ${d.tahun_target}, realisasi ${th}.</p><div class="rg pk-ctl" role="group" aria-label="Segmen">${tombol}</div>${tl}` +
    `<p class="sub"><b>Kantor yang diharapkan mencapai target resminya:</b> ${nf(h.peluang_kini, 0)} dari ${nf(h.kantor)} tanpa tuas, ${nf(h.peluang_separuh, 0)} dengan separuh tuas utama, ${nf(h.peluang_utama, 0)} dengan tuas utama penuh, ${nf(h.peluang_semua, 0)} dengan semua tuas ke median (jumlah peluang tiap kantor; kantor dianggap saling bebas).</p>` +
    `<h4 class="ks-h">Analisa satu kantor</h4><div id="pk-kantor"></div><div id="layer-kantor" style="margin-top:10px"></div>` +
    `<h4 class="ks-h">Komposisi lapis terikat per kanwil</h4>${bar}${lg}` +
    `<h4 class="ks-h">Kantor dengan peluang terbesar</h4><div class="scroll"><table class="tbl dtbl"><thead><tr><th class="l">Kantor</th><th>Lapis terikat</th><th>Cakupan</th><th>Churn</th><th>Peserta baru / kolam</th><th>Kenaikan dituntut</th><th>Peluang peserta</th><th>Peluang tercapai</th></tr></thead><tbody>${tb}</tbody></table></div>` +
    `<p class="sm">Peluang peserta: tambahan peserta bila churn atau peserta baru kantor itu disamakan ke median segmen (L5, L3/L4), atau kekurangan ruang (L1). Peluang tercapai: peluang kantor menyentuh target resminya tanpa tuas → dengan tuas utama (Monte Carlo, hasil alami ditambah tuas).</p>` +
    `<h4 class="ks-h">Tindakan menurut lapis</h4><ul class="sm" style="margin:6px 0 0 18px">${URUT.map((l) => `<li><b>${esc(d.lapis[l])}</b> (${nf(n.per_lapis[l] || 0)} kantor): ${esc(AKSI[l])}</li>`).join("")}</ul>` +
    `<h4 class="ks-h">Lima lapis dan data yang ada</h4><div class="scroll"><table class="tbl dtbl"><thead><tr><th class="l">Lapis</th><th>Status</th><th class="l">Isi</th></tr></thead><tbody>${LAPIS.map((x) => sb(...x)).join("")}</tbody></table></div>` +
    `<h4 class="ks-h">Yang tidak bisa didapat</h4><ul class="sm" style="margin:6px 0 0 18px">${d.tak_tersedia.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>`;
  pasangTip("layer");
  const nm = [...new Map(d.kantor.map((r) => [r.kode, r])).values()].sort((a, b) => a.nama.localeCompare(b.nama));
  kode = kode && d.ringkas[kode] ? kode : null;
  const isi = () => { $("layer-kantor").innerHTML = kode ? kartuKantor(d, kode) : `<p class="sm">Pilih satu kantor untuk melihat peluangnya, lapis terikat, dan tindakan khusus kantor itu.</p>`; pasangTip("layer"); };
  picker = wheelPick($("pk-kantor"), { label: "Kantor", icon: IKON_KANTOR, placeholder: "Ketik nama kantor",
    options: () => nm.map((r) => ({ value: r.kode, label: `${r.nama} (${r.kode})` })), get: () => kode || "", set: (v) => { kode = v; isi(); picker.render(); }, isDefault: (v) => !v });
  picker.render();
  isi();
  el.querySelector(".pk-ctl").onclick = (e) => { const b = e.target.closest("button[data-seg]"); if (b) { seg = b.dataset.seg; renderLayer(d); } };
}
