// Satu tooltip untuk semua grafik. Isi dibangun dengan textContent agar aman.
const $ = (id) => document.getElementById(id);

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}

/**
 * Tampilkan tooltip di dekat titik (x, y) layar.
 * info = { title, rows: [{ color, label, value }], note }
 */
export function showTip(x, y, info) {
  const tip = $("tip");
  tip.replaceChildren(el("b", "", info.title));
  tip.classList.toggle("wide", !!info.wide);
  for (const r of info.rows || []) {
    const row = el("div", "r");
    const lab = el("span");
    if (r.color) {
      const k = el("i", "k");
      k.style.background = r.color;
      lab.append(k);
    }
    lab.append(document.createTextNode(r.label));
    row.append(lab, el("strong", "", r.value));
    tip.append(row);
  }
  for (const n of [].concat(info.note || [])) tip.append(el("p", "n", n));
  tip.hidden = false;
  const w = tip.offsetWidth, h = tip.offsetHeight;
  const left = Math.min(window.innerWidth - w - 8, x + 14);
  const top = y + h + 20 > window.innerHeight ? y - h - 14 : y + 14;
  tip.style.left = `${Math.max(8, left)}px`;
  tip.style.top = `${Math.max(8, top)}px`;
}

export const hideTip = () => { $("tip").hidden = true; };

/** Pasang tooltip pada elemen bertanda data-tip-id; getInfo(id) mengembalikan isi tooltip. */
export function bindTips(root, getInfo, onPick) {
  const at = (e) => e.target.closest("[data-tip]");
  root.onpointermove = (e) => {
    const t = at(e);
    if (t) showTip(e.clientX, e.clientY, getInfo(t.dataset.tip));
    else hideTip();
  };
  root.onpointerleave = hideTip;
  root.onfocusin = (e) => {
    const t = at(e);
    if (!t) return;
    const r = t.getBoundingClientRect();
    showTip(r.left + r.width / 2, r.top, getInfo(t.dataset.tip));
  };
  root.onfocusout = hideTip;
  if (!onPick) return;
  root.onclick = (e) => { const t = at(e); if (t) onPick(t.dataset.tip); };
  root.onkeydown = (e) => {
    const t = at(e);
    if (t && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); onPick(t.dataset.tip); }
  };
}

export const PAY = "#8b74e8";
export const GRACE = "#f0874a";

/** Gradasi clay untuk batang SVG mendatar; id diberi awalan per grafik agar unik. */
export const grads = (px) => `<defs>` +
  `<linearGradient id="${px}p" x1="0" x2="1"><stop offset="0" stop-color="#c3b6f4"/><stop offset="1" stop-color="${PAY}"/></linearGradient>` +
  `<linearGradient id="${px}g" x1="0" x2="1"><stop offset="0" stop-color="#f7c3a2"/><stop offset="1" stop-color="${GRACE}"/></linearGradient>` +
  `<radialGradient id="${px}dp" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#d9d0fa"/><stop offset="1" stop-color="${PAY}"/></radialGradient>` +
  `<radialGradient id="${px}dg" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fad2b8"/><stop offset="1" stop-color="${GRACE}"/></radialGradient>` +
  `<filter id="${px}sh" x="-20%" y="-40%" width="140%" height="200%"><feDropShadow dx="0" dy="3" stdDeviation="2.5" flood-color="#6e5abe" flood-opacity=".22"/></filter></defs>`;
