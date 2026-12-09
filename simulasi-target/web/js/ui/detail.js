// Dialog bergaya dasbor utama: ikon dan warna kepala mengikuti aksen.
import { icon, PASTEL, setAccent } from "./icons.js";

const $ = (id) => document.getElementById(id);

export function openDialog({ icon: ic = "clip", accent = PASTEL.ungu, title, subtitle = "", html }) {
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

export function initDialog() {
  $("dx").addEventListener("click", close);
  $("dlg").addEventListener("click", (e) => { if (e.target === $("dlg")) close(); });
  $("dlg").addEventListener("close", () => setAccent(PASTEL.ungu));
}
