// Pemilih tahun: tombol di kanan bar atas membuka roda vertikal dengan kotak cari.
import { state, update } from "../state.js";
import { $, reducedMotion } from "./dom.js";

let active = 0;
const items = () => [...$("wl").querySelectorAll("li:not([hidden])")];

/** Beri efek roda (miring dan pudar) dan tandai tahun yang ada di tengah lensa. */
function mark() {
  const wl = $("wl");
  const mid = wl.scrollTop + wl.clientHeight / 2;
  let best = null;
  let bestDist = Infinity;
  for (const li of items()) {
    const center = li.offsetTop + li.offsetHeight / 2;
    const dist = Math.abs(center - mid);
    if (dist < bestDist) [best, bestDist] = [li, dist];
    const k = Math.min(1, dist / 100);
    li.style.opacity = 1 - k * 0.6;
    li.style.transform = `perspective(300px) rotateX(${(center < mid ? 1 : -1) * k * 22}deg) scale(${1 - k * 0.12})`;
  }
  for (const li of wl.children) li.setAttribute("aria-selected", li === best);
  if (best) {
    active = Number(best.dataset.j);
    wl.setAttribute("aria-activedescendant", best.id);
  }
}

function scrollToYear(j, smooth = false) {
  const wl = $("wl");
  const li = $(`w${j}`);
  if (!li || li.hidden) return;
  const top = li.offsetTop - wl.clientHeight / 2 + li.offsetHeight / 2;
  wl.scrollTo({ top, behavior: smooth && !reducedMotion() ? "smooth" : "auto" });
  active = j;
  mark();
}

function toggle(open) {
  $("ypp").hidden = !open;
  $("ypb").setAttribute("aria-expanded", open);
  if (!open) return;
  $("ypq").value = "";
  for (const li of $("wl").children) li.hidden = false;
  $("wn").hidden = true;
  scrollToYear(state.dy);
  requestAnimationFrame(() => {
    scrollToYear(state.dy);
    $("ypq").focus();
  });
}

function choose(j) {
  toggle(false);
  update({ dy: j });
  $("ypb").focus();
}

function filter() {
  const q = $("ypq").value.trim().toLowerCase();
  let first = null;
  let exact = null;
  for (const li of $("wl").children) {
    const ok = !q || li.dataset.cari.includes(q);
    li.hidden = !ok;
    if (ok && first == null) first = Number(li.dataset.j);
    if (ok && li.dataset.tahun === q) exact = Number(li.dataset.j);
  }
  $("wn").hidden = first != null;
  if (first != null) scrollToYear(exact ?? first);
}

function onKey(e) {
  const list = items();
  const k = list.findIndex((li) => Number(li.dataset.j) === active);
  if (e.key === "ArrowDown" || e.key === "ArrowUp") {
    e.preventDefault();
    const next = list[Math.max(0, Math.min(list.length - 1, k + (e.key === "ArrowDown" ? 1 : -1)))];
    if (next) scrollToYear(Number(next.dataset.j), true);
  } else if (e.key === "Enter") {
    e.preventDefault();
    if (list.length) choose(active);
  } else if (e.key === "Escape") {
    e.preventDefault();
    toggle(false);
    $("ypb").focus();
  }
}

export function renderPicker() {
  const P = state.model.periode;
  const withData = P.filter((p) => !p.kosong);
  $("wl").innerHTML = P.map((p, j) => {
    const text = p.kosong ? `${p.label} · belum ada data` : p.label;
    const cari = `${p.tahun} ${p.label} ${p.panjang} ${p.kosong ? "belum ada data" : ""}`.toLowerCase();
    return `<li role="option" id="w${j}" data-j="${j}" data-tahun="${p.label}" data-cari="${cari}" aria-selected="false"${p.kosong ? ' class="off"' : ""}>${text}</li>`;
  }).join("");
  $("wn").textContent = `Tahun itu tidak ada. Data tersedia ${withData[0].label} sampai ${withData[withData.length - 1].label}.`;
}

export const showYearLabel = () => ($("ypv").textContent = state.model.periode[state.dy].label);

export function initPicker() {
  const wl = $("wl");
  $("ypb").addEventListener("click", () => toggle($("ypp").hidden));
  wl.addEventListener("scroll", mark, { passive: true });
  wl.addEventListener("click", (e) => {
    const li = e.target.closest("li");
    if (!li) return;
    const j = Number(li.dataset.j);
    if (j === active) choose(j);
    else scrollToYear(j, true);
  });
  $("ypq").addEventListener("input", filter);
  $("ypq").addEventListener("keydown", onKey);
  wl.addEventListener("keydown", onKey);
  document.addEventListener("pointerdown", (e) => {
    if (!$("ypp").hidden && !e.target.closest("#yp")) toggle(false);
  });
}
