// Kotak cari indikator di bar atas: daftar hasil dengan papan ketik dan skor kemiripan.
import { esc, nf, short } from "../format.js";
import { buildIndex } from "../search/engine.js";
import { state, update } from "../state.js";
import { $, flash, reducedMotion } from "./dom.js";
import { iconSvg } from "./icons.js";

let rank = () => [];
let hits = [];
let hi = 0;

function setOpen(open) {
  $("res").hidden = !open;
  $("q").setAttribute("aria-expanded", String(open));
}

function row(r, n, query, top) {
  const ind = state.model.indikator[r.i];
  const value = short(ind, ind.seri[state.dy].nilai);
  const score = query
    ? `<div class="sc" title="Kemiripan ${nf(r.s * 100, 0)}%"><i style="width:${Math.max(8, (r.s / top) * 100)}%"></i></div>`
    : "<span></span>";
  return `<li role="option" id="o${n}" data-n="${n}" aria-selected="${n === 0}" style="--k:${ind.aksen}">
    <div class="ico" style="--a:${ind.aksen}">${iconSvg(ind.ikon)}</div>
    <div><b>${esc(ind.nama)}</b><small>Dashboard ${esc(state.model.katalog.judul)} · ${state.model.periode[state.dy].label}: ${esc(value)}</small></div>
    ${score}</li>`;
}

function draw() {
  const query = $("q").value.trim();
  hits = query ? rank(query).filter((r) => r.s > 0.05).slice(0, 6) : state.model.indikator.map((_, i) => ({ i, s: 0 }));
  hi = 0;
  const top = hits[0]?.s || 1;
  const head = `<li class="gh" role="presentation">${query ? "Indikator paling relevan" : "Semua indikator"} di dashboard ${esc(state.model.katalog.judul)}</li>`;
  const body = hits.length
    ? hits.map((r, n) => row(r, n, query, top)).join("")
    : '<li class="none" role="presentation">Tidak ada indikator yang cocok. Coba kata lain, misalnya peserta, klaim, dana, atau JMO.</li>';
  $("res").innerHTML = head + body;
  setOpen(true);
  $("q").setAttribute("aria-activedescendant", hits.length ? "o0" : "");
}

function pick(n) {
  const r = hits[n];
  if (!r) return;
  update({ cur: r.i });
  setOpen(false);
  $("q").value = state.model.indikator[r.i].nama;
  const panel = $("bt").closest(".panel");
  panel.scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth", block: "center" });
  flash(panel);
  flash($("tiles").querySelector(`.tile[data-i="${r.i}"]`));
}

function onKey(e) {
  const options = $("res").querySelectorAll("li[role=option]");
  if (e.key === "ArrowDown" || e.key === "ArrowUp") {
    e.preventDefault();
    if ($("res").hidden) draw();
    if (!options.length) return;
    hi = (hi + (e.key === "ArrowDown" ? 1 : -1) + options.length) % options.length;
    options.forEach((o, n) => o.setAttribute("aria-selected", n === hi));
    $("q").setAttribute("aria-activedescendant", `o${hi}`);
    options[hi]?.scrollIntoView({ block: "nearest" });
  } else if (e.key === "Enter") {
    e.preventDefault();
    pick(hi);
  } else if (e.key === "Escape") {
    setOpen(false);
  }
}

export function initSearch() {
  const { indikator, katalog } = state.model;
  rank = buildIndex(indikator.map((ind) => ({
    fields: [[ind.nama, 3], [ind.kata_kunci, 1.6], [ind.deskripsi, 0.8], [katalog.judul, 0.3]],
  })));
  const q = $("q");
  q.addEventListener("input", draw);
  q.addEventListener("focus", draw);
  q.addEventListener("keydown", onKey);
  q.addEventListener("blur", () => setTimeout(() => setOpen(false), 120));
  $("res").addEventListener("mousedown", (e) => {
    const li = e.target.closest("li[role=option]");
    if (li) {
      e.preventDefault();
      pick(Number(li.dataset.n));
    }
  });
}
