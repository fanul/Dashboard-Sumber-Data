// Delapan kartu angka pastel untuk cakupan filter; angka bisa diklik untuk riwayat per tahun.
import { bagi, tumbuh, PAKET } from "../calc.js";
import { nf, short, pct, growth, esc } from "../fmt.js";
import { state, scopeSeries, perLabel } from "../state.js";
import { icon, PASTEL } from "./icons.js";
import { openDialog } from "./detail.js";

const $ = (id) => document.getElementById(id);
let defs = [];

function build() {
  const s = scopeSeries(), p = state.per, q = state.banding, a = s[p], b = s[q], yQ = perLabel(q);
  const ch = (now, then, txt) => ({ text: `${growth(tumbuh(then, now))} dari ${yQ}${txt ? ` · ${txt}` : ""}`, bad: now < then });
  const kv = (f) => state.data.periode.map((x, i) => ({ k: x.label, v: f(s[i]) }));
  const skala = state.data.skala;
  const mikro = (r) => r.skala("jkk")[4], besar = (r) => r.skala("jkk")[1];
  const pu = (r) => r.seg("jkk")[0];
  return [
    { c: "ungu", ic: "users", lb: `TK aktif JKK dan JKM ${perLabel()}`, v: a.jkk, ch: ch(a.jkk, b.jkk), kv: kv((r) => nf(r.jkk)),
      txt: "Semua TK aktif tanpa Jasa Konstruksi. Setiap TK aktif ikut JKK dan JKM, jadi angkanya sama." },
    { c: "biru", ic: "act", lb: "TK aktif JHT", v: a.jht, ch: ch(a.jht, b.jht, `${pct(bagi(a.jht, a.jkk))} dari TK JKK`), kv: kv((r) => `${nf(r.jht)} (${pct(bagi(r.jht, r.jkk))})`),
      txt: "TK aktif yang juga ikut Jaminan Hari Tua. Wajib bagi Penerima Upah; sukarela bagi BPU dan PMI." },
    { c: "hijau", ic: "clip", lb: "TK aktif JP", v: a.jp, ch: ch(a.jp, b.jp, `${pct(bagi(a.jp, a.jkk))} dari TK JKK`), kv: kv((r) => `${nf(r.jp)} (${pct(bagi(r.jp, r.jkk))})`),
      txt: "TK aktif yang ikut Jaminan Pensiun. Hanya untuk Penerima Upah." },
    { c: "violet", ic: "bld", lb: "Penerima Upah (PU)", v: pu(a), ch: ch(pu(a), pu(b), `${pct(bagi(pu(a), a.jkk))} dari total`), kv: kv((r) => `${nf(pu(r))} (${pct(bagi(pu(r), r.jkk))})`),
      txt: "TK aktif JKK yang didaftarkan pemberi kerja." },
    { c: "cyan", ic: "users", lb: "Bukan Penerima Upah (BPU)", v: a.seg("jkk")[1], ch: ch(a.seg("jkk")[1], b.seg("jkk")[1], `${pct(bagi(a.seg("jkk")[1], a.jkk))} dari total`),
      kv: kv((r) => `${nf(r.seg("jkk")[1])} (${pct(bagi(r.seg("jkk")[1], r.jkk))})`), txt: "Pekerja mandiri atau informal yang mendaftar sendiri atau lewat wadah." },
    { c: "kuning", ic: "grow", lb: "Pekerja Migran Indonesia (PMI)", v: a.seg("jkk")[2], ch: ch(a.seg("jkk")[2], b.seg("jkk")[2], `${pct(bagi(a.seg("jkk")[2], a.jkk))} dari total`),
      kv: kv((r) => nf(r.seg("jkk")[2])), txt: "Pekerja migran yang terdaftar (kode segmen TKI di data kantor)." },
    { c: "pink", ic: "pct", lb: `Paket lengkap (${PAKET[0]})`, v: a.paket[0], fmt: pct(bagi(a.paket[0], a.jkk)), ch: ch(a.paket[0], b.paket[0]),
      kv: kv((r) => pct(bagi(r.paket[0], r.jkk))), txt: "Porsi TK aktif yang ikut keempat program. Sisanya hanya JKK dan JKM, atau ditambah JHT tanpa JP." },
    { c: "oranye", ic: "wal", lb: `${skala[4].nama} dan ${skala[1].nama.toLowerCase()}`, v: mikro(a), fmt: `${pct(bagi(mikro(a), pu(a)), 0)} : ${pct(bagi(besar(a), pu(a)), 0)}`,
      ch: { text: `${short(mikro(a))} mikro, ${short(besar(a))} besar`, bad: false }, kv: kv((r) => `${pct(bagi(mikro(r), pu(r)), 0)} : ${pct(bagi(besar(r), pu(r)), 0)}`),
      txt: "Porsi TK aktif PU di usaha mikro dibanding usaha besar. Rincian lima skala ada di grafik skala usaha." },
  ];
}

export function renderTiles() {
  defs = build();
  const el = $("tiles");
  el.removeAttribute("aria-busy");
  el.innerHTML = defs.map((d, i) => {
    const p = PASTEL[d.c], v = d.fmt ?? short(d.v);
    return `<div class="tile" style="--a:${p.aksen};--t:${p.latar};--n:${i}"><div class="ico">${icon(d.ic)}</div>` +
      `<p class="lb">${esc(d.lb)}</p><button class="num" data-t="${i}" aria-haspopup="dialog" title="${esc(nf(d.v))} orang">${esc(v)}</button>` +
      `<span class="ch${d.ch.bad ? " dn" : ""}">${esc(d.ch.text)}</span></div>`;
  }).join("");
}

export function initTiles() {
  $("tiles").addEventListener("click", (e) => {
    const t = e.target.closest(".tile");
    if (!t) return;
    const d = defs[Number(t.querySelector(".num").dataset.t)];
    openDialog({
      icon: d.ic, accent: PASTEL[d.c], title: d.lb, subtitle: state.kw || state.kl ? "Sesuai filter halaman" : "Seluruh kantor",
      html: `<div class="big">${esc(d.fmt ?? nf(d.v))}</div><p class="unit">${esc(nf(d.v))} orang, posisi Desember ${perLabel()}</p>` +
        `<div class="kvs">${d.kv.map((x) => `<div><small>${esc(x.k)}</small><b>${esc(x.v)}</b></div>`).join("")}</div><p>${esc(d.txt)}</p>`,
    });
  });
}
