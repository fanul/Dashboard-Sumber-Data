// Pemilih roda serbaguna dengan kotak cari, tampilan dan perilakunya sama dengan pemilih Tahun (picker.js).
// Dipakai untuk semua dropdown di semua halaman: jangan memakai <select> bawaan.
//
// const p = wheelPick(host, { label, icon, variant: "pill" | "inline", options: () => [{ value, label, cari }], get, set });
// p.render() menyegarkan teks tombol dan daftar pilihan setelah keadaan berubah.

const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[m]);
const SEARCH = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>';
const CHEV = '<svg class="cv" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
let seq = 0;

export function wheelPick(host, cfg) {
  const id = `wp${++seq}`;
  host.classList.add("yp", `yp-${cfg.variant || "pill"}`);
  host.innerHTML = `<button class="ypb" aria-haspopup="listbox" aria-expanded="false" aria-controls="${id}p">` +
    `${cfg.icon || ""}<small>${esc(cfg.label)}</small><span class="ypv"></span>${CHEV}</button>` +
    `<div class="ypp" id="${id}p" hidden><div class="yps">${SEARCH}<input type="search" autocomplete="off" ` +
    `placeholder="${esc(cfg.placeholder || `Ketik ${cfg.label.toLowerCase()}`)}" aria-label="Cari ${esc(cfg.label)}"></div>` +
    `<div class="wheel"><ul class="wl" role="listbox" tabindex="0" aria-label="${esc(cfg.label)}"></ul><div class="lens"></div><div class="wnone" hidden></div></div>` +
    `<p class="yph">Gulir atau ketik, lalu tekan Enter</p></div>`;
  const btn = host.querySelector(".ypb"), pop = host.querySelector(".ypp"), q = host.querySelector("input");
  const wl = host.querySelector(".wl"), none = host.querySelector(".wnone"), val = host.querySelector(".ypv");
  let opts = [], active = 0;
  const items = () => [...wl.querySelectorAll("li:not([hidden])")];

  function mark() {
    const mid = wl.scrollTop + wl.clientHeight / 2;
    let best = null, bestDist = Infinity;
    for (const li of items()) {
      const center = li.offsetTop + li.offsetHeight / 2, dist = Math.abs(center - mid);
      if (dist < bestDist) [best, bestDist] = [li, dist];
      const k = Math.min(1, dist / 100);
      li.style.opacity = 1 - k * 0.6;
      li.style.transform = `perspective(300px) rotateX(${(center < mid ? 1 : -1) * k * 22}deg) scale(${1 - k * 0.12})`;
    }
    for (const li of wl.children) li.setAttribute("aria-selected", li === best);
    if (best) { active = Number(best.dataset.j); wl.setAttribute("aria-activedescendant", best.id); }
  }

  function scrollTo(j, smooth = false) {
    const li = wl.children[j];
    if (!li || li.hidden) return;
    wl.scrollTo({ top: li.offsetTop - wl.clientHeight / 2 + li.offsetHeight / 2, behavior: smooth && !reduced() ? "smooth" : "auto" });
    active = j;
    mark();
  }

  /** Jaga popover tetap di dalam layar: rata kanan bila tombol dekat tepi kanan. */
  function fit() {
    pop.style.left = pop.style.right = "";
    const r = pop.getBoundingClientRect();
    if (r.right > innerWidth - 8) Object.assign(pop.style, { left: "auto", right: "0" });
    else if (r.left < 8) Object.assign(pop.style, { left: "0", right: "auto" });
  }

  const current = () => Math.max(0, opts.findIndex((o) => String(o.value) === String(cfg.get())));

  function toggle(open) {
    pop.hidden = !open;
    btn.setAttribute("aria-expanded", open);
    if (!open) return;
    fit();
    q.value = "";
    for (const li of wl.children) li.hidden = false;
    none.hidden = true;
    scrollTo(current());
    requestAnimationFrame(() => { scrollTo(current()); q.focus(); });
  }

  function choose(j) {
    toggle(false);
    btn.focus();
    if (opts[j] && String(opts[j].value) !== String(cfg.get())) cfg.set(opts[j].value);
  }

  function filter() {
    const t = q.value.trim().toLowerCase();
    let first = null, exact = null;
    for (const li of wl.children) {
      const ok = !t || li.dataset.cari.includes(t);
      li.hidden = !ok;
      if (ok && first == null) first = Number(li.dataset.j);
      if (ok && li.dataset.lbl === t) exact = Number(li.dataset.j);
    }
    none.hidden = first != null;
    if (first != null) scrollTo(exact ?? first);
  }

  function onKey(e) {
    const list = items(), k = list.findIndex((li) => Number(li.dataset.j) === active);
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const next = list[Math.max(0, Math.min(list.length - 1, k + (e.key === "ArrowDown" ? 1 : -1)))];
      if (next) scrollTo(Number(next.dataset.j), true);
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (list.length) choose(active);
    } else if (e.key === "Escape") {
      e.preventDefault();
      toggle(false);
      btn.focus();
    }
  }

  btn.addEventListener("click", () => toggle(pop.hidden));
  wl.addEventListener("scroll", mark, { passive: true });
  wl.addEventListener("click", (e) => {
    const li = e.target.closest("li");
    if (!li) return;
    const j = Number(li.dataset.j);
    if (j === active) choose(j);
    else scrollTo(j, true);
  });
  q.addEventListener("input", filter);
  q.addEventListener("keydown", onKey);
  wl.addEventListener("keydown", onKey);
  document.addEventListener("pointerdown", (e) => { if (!pop.hidden && !host.contains(e.target)) toggle(false); });

  function render() {
    opts = cfg.options();
    wl.innerHTML = opts.map((o, j) => `<li role="option" id="${id}o${j}" data-j="${j}" data-lbl="${esc(String(o.label).toLowerCase())}" ` +
      `data-cari="${esc(`${o.label} ${o.cari || ""}`.toLowerCase())}" aria-selected="false">${esc(o.label)}</li>`).join("");
    none.textContent = cfg.empty || "Tidak ada pilihan yang cocok.";
    const cur = opts[current()];
    val.textContent = cur ? (cur.short || cur.label) : "";
    btn.classList.toggle("set", cfg.isDefault ? !cfg.isDefault(cfg.get()) : false);
  }

  render();
  return { render, close: () => toggle(false) };
}
