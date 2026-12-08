// Kotak cari kantor di bar atas, bergaya sama dengan pencarian indikator di dasbor utama.
import { ringkas, bagi } from "../calc.js";
import { esc, nf, pct } from "../fmt.js";
import { state, kanwilName, perLabel } from "../state.js";
import { icon } from "./icons.js";
import { openKantor } from "./detail.js";

const $ = (id) => document.getElementById(id);
let hits = [], sel = 0;

const norm = (s) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

function find(q) {
  const t = norm(q.trim());
  if (!t) return [];
  return state.data.kantor
    .map((k) => {
      const name = norm(`${k.k} ${k.n} ${kanwilName(k.w)}`);
      const score = norm(k.k) === t ? 3 : norm(k.n).startsWith(t) ? 2 : name.includes(t) ? 1 : 0;
      return { k, score, r: ringkas(k.v[state.per]) };
    })
    .filter((x) => x.score > 0)
    .sort((x, y) => y.score - x.score || y.r.jkk - x.r.jkk)
    .slice(0, 8);
}

function render() {
  const res = $("sres"), q = $("sq").value;
  hits = find(q);
  sel = Math.min(sel, Math.max(0, hits.length - 1));
  res.hidden = !q.trim();
  $("sq").setAttribute("aria-expanded", String(!res.hidden));
  if (res.hidden) return;
  if (!hits.length) {
    res.innerHTML = `<li class="none">Tidak ada kantor yang cocok dengan "${esc(q)}"</li>`;
    return;
  }
  res.innerHTML = `<li class="gh">Kantor, TK aktif dan porsi PU ${perLabel()}</li>` + hits.map((h, i) => {
    const pu = bagi(h.r.seg("jkk")[0], h.r.jkk) ?? 0, k = "#8b74e8";
    return `<li role="option" data-i="${i}" aria-selected="${i === sel}" style="--a:${k};--k:${k}">` +
      `<span class="ico">${icon("bld", 18)}</span><span><b>${esc(h.k.n)}</b><small>${esc(h.k.k)} · ${esc(kanwilName(h.k.w))} · ${nf(h.r.jkk)} TK · PU ${pct(pu)}</small></span>` +
      `<span class="sc"><i style="width:${Math.round(pu * 100)}%"></i></span></li>`;
  }).join("");
}

function choose(i) {
  const h = hits[i];
  if (!h) return;
  $("sres").hidden = true;
  $("sq").setAttribute("aria-expanded", "false");
  openKantor(h.k.k);
}

export function initSearch() {
  const q = $("sq");
  q.addEventListener("input", () => { sel = 0; render(); });
  q.addEventListener("focus", render);
  q.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      sel = (sel + (e.key === "ArrowDown" ? 1 : -1) + hits.length) % Math.max(1, hits.length);
      render();
    } else if (e.key === "Enter") {
      e.preventDefault();
      choose(sel);
    } else if (e.key === "Escape") {
      $("sres").hidden = true;
    }
  });
  $("sres").addEventListener("mousedown", (e) => {
    const li = e.target.closest("li[data-i]");
    if (li) { e.preventDefault(); choose(Number(li.dataset.i)); }
  });
  document.addEventListener("click", (e) => {
    if (!e.target.closest(".search")) $("sres").hidden = true;
  });
}
