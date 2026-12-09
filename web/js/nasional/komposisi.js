// Komposisi program per segmen dan per skala usaha di halaman nasional: satu batang 100% per program (lebar sama agar
// porsinya bisa dibandingkan), pilihan target tahun simulasi atau realisasi terakhir, dan info bubble berisi angka
// rinci serta garis riwayat. Angka dari payload nasional "komposisi" (services/komposisi.py).
import { state } from "../core/state.js";
import { val, pct, esc, growth } from "../core/fmt.js";
import { PASTEL } from "../ui/icons.js";
import { bindTips } from "../ui/tip.js";

const $ = (id) => document.getElementById(id);
const PROG = [["tk_jkk", "TK JKK"], ["tk_jht", "TK JHT"], ["tk_jp", "TK JP"], ["iuran", "Iuran"]];
const SEG = { PPU: ["Penerima upah", "ungu"], PBPU: ["Bukan penerima upah", "oranye"], PMI: ["Pekerja migran", "pink"], Jakon: ["Jasa konstruksi", "kuning"] };
const SK = { "PU-1": "ungu", "PU-2": "biru", "PU-3": "cyan", "PU-4": "hijau", "PU-5": "kuning" };
const ui = { lihat: "target" };
const naik = (a, b) => (b > 0 && a != null ? a / b - 1 : null);
const satuan = (key) => (key === "iuran" ? "rupiah" : "orang");

function nama(jenis, k, d) {
  return jenis === "s" ? SEG[k][0] : d.nama_skala[k];
}

function bagian(jenis, d) {
  const sumber = jenis === "s" ? d.segmen : d.skala, tgt = jenis === "s" ? d.target_segmen : d.target_skala;
  const urut = Object.keys(jenis === "s" ? SEG : SK).filter((k) => k in sumber);
  return urut.map((k) => ({ k, nilai: ui.lihat === "target" ? tgt[k] ?? 0 : sumber[k].at(-1) }));
}

function baris(jenis, key, lb, d) {
  const xs = bagian(jenis, d), tot = xs.reduce((a, x) => a + x.nilai, 0);
  if (!tot) return "";
  const seg = xs.filter((x) => x.nilai > 0).map((x) => {
    const w = x.nilai / tot, c = PASTEL[(jenis === "s" ? SEG[x.k][1] : SK[x.k]) || "ungu"];
    return `<i class="hit" tabindex="0" data-tip="${jenis}|${key}|${x.k}" style="flex:${w};background:${c.aksen}">${w >= 0.08 ? pct(w, 0) : ""}</i>`;
  }).join("");
  return `<div class="ks-row"><b>${lb}</b><div class="ks-bar">${seg}</div><span>${val(tot, satuan(key))}</span></div>`;
}

function legenda(jenis) {
  const any = Object.values(state.data.komposisi)[0];
  const ks = jenis === "s" ? Object.keys(SEG) : Object.keys(SK).filter((k) => k in any.skala);
  return `<div class="ks-leg">${ks.map((k) => `<span><i style="background:${PASTEL[jenis === "s" ? SEG[k][1] : SK[k]].aksen}"></i>` +
    `${esc(jenis === "s" ? SEG[k][0] : any.nama_skala[k])}</span>`).join("")}</div>`;
}

function blok(jenis, judul) {
  const k = state.data.komposisi;
  return `<h4 class="ks-h">${judul}</h4>` + PROG.filter(([key]) => k[key]).map(([key, lb]) => baris(jenis, key, lb, k[key])).join("") + legenda(jenis);
}

function rerata(v) {
  const i = v.findIndex((x) => x > 0), n = v.length - 1 - i;
  return i < 0 || n < 1 || !(v.at(-1) > 0) ? null : (v.at(-1) / v[i]) ** (1 / n) - 1;
}

function info(id) {
  const [jenis, key, k] = id.split("|"), d = state.data.komposisi[key], s = satuan(key), th = state.data.tahun_target;
  const v = (jenis === "s" ? d.segmen : d.skala)[k], t = (jenis === "s" ? d.target_segmen : d.target_skala)[k];
  const totT = Object.values(jenis === "s" ? d.target_segmen : d.target_skala).reduce((a, x) => a + x, 0);
  const totR = Object.values(jenis === "s" ? d.segmen : d.skala).reduce((a, x) => a + x.at(-1), 0);
  const li = v.findLastIndex((x) => x > 0), akhir = d.tahun[li] ?? d.tahun.at(-1), real = li >= 0 ? v[li] : 0;
  const rows = [{ label: `Target ${th}`, value: val(t, s), color: PASTEL.oranye.aksen },
    { label: `Porsi target`, value: pct(t / totT, 1) },
    { label: `Realisasi ${akhir}`, value: val(real, s) },
    { label: `Porsi realisasi ${d.tahun.at(-1)}`, value: pct(v.at(-1) / totR, 1) },
    { label: "Perlu naik", value: growth(naik(t, real)) },
    { label: "Tumbuh tahun lalu", value: growth(li > 0 ? naik(real, v[li - 1]) : null) },
    { label: `Rata-rata tumbuh per tahun`, value: growth(rerata(v.slice(0, li + 1))) },
    ...d.tahun.map((y, i) => ({ label: `Realisasi ${y}`, value: v[i] > 0 ? val(v[i], s) : "-", color: PASTEL.ungu.aksen }))];
  const pts = d.tahun.map((y, i) => [y, v[i]]).filter(([, x]) => x > 0);
  const cara = jenis === "s"
    ? (key === "iuran" ? "Iuran tidak punya target per segmen; target total dibagi porsi realisasi segmen." : k === "Jakon" ? "Realisasi Jakon dari LPP." : "Target segmen dari rencana nasional (kunci, ICK, atau proyeksi).")
    : "Target skala = target PU x porsi realisasi PU per skala tahun terakhir.";
  return { title: `${PROG.find((p) => p[0] === key)[1]} · ${nama(jenis, k, d)}`, wide: true, rows, note: [cara, "Garis ungu: realisasi. Titik oranye: target."],
    spark: { tahun: pts.map((p) => p[0]), nilai: pts.map((p) => p[1]), target: { tahun: th, nilai: t } } };
}

export function renderKomposisi() {
  const el = $("komposisi");
  if (!state.data.komposisi) { el.innerHTML = ""; return; }
  const tr = Object.values(state.data.komposisi)[0].tahun.at(-1);
  const btn = (m, lb) => `<button class="nb" data-lihat="${m}" aria-pressed="${ui.lihat === m}">${lb}</button>`;
  el.innerHTML = `<div class="rg pk-ctl" role="group" aria-label="Komposisi yang dilihat">${btn("target", `Target ${state.data.tahun_target}`)}` +
    `${btn("realisasi", `Realisasi ${tr}`)}</div><div class="ks-grid"><div>${blok("s", "Per segmen")}</div><div>${blok("k", "Per skala usaha (penerima upah)")}</div></div>` +
    `<p class="sm">Realisasi segmen dan skala dari data kantor (jumlah semua kantor, posisi Desember); Jakon dari LPP. Iuran tidak punya target per segmen, jadi target totalnya dibagi porsi realisasi segmen.</p>`;
  bindTips(el, info);
}

export function initKomposisi() {
  $("komposisi").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-lihat]");
    if (b) { ui.lihat = b.dataset.lihat; renderKomposisi(); }
  });
}
