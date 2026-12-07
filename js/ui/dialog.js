// Satu dialog untuk semua pop up: detail angka, komposisi, catatan, dan export.
import { $, setAccent } from "./dom.js";
import { iconSvg } from "./icons.js";

const dlg = () => $("dlg");

/**
 * Tampilkan dialog. `body` boleh string HTML (sudah di-escape) atau Node.
 * `accent` adalah { aksen, latar } untuk warna kepala dialog.
 */
export function showDialog({ icon, title, subtitle, body, accent }) {
  if (accent) setAccent(accent);
  $("di").innerHTML = iconSvg(icon);
  $("dt").textContent = title;
  $("dp").textContent = subtitle;
  const db = $("db");
  if (typeof body === "string") db.innerHTML = body;
  else db.replaceChildren(body);
  try {
    dlg().showModal();
  } catch {
    dlg().setAttribute("open", "");
  }
  $("dx").focus();
}

export function closeDialog() {
  try {
    dlg().close();
  } catch {
    dlg().removeAttribute("open");
  }
}

/** Pasang tombol tutup, klik latar, dan pemulih warna saat dialog ditutup. */
export function initDialog(onClose) {
  $("dx").addEventListener("click", closeDialog);
  dlg().addEventListener("click", (e) => {
    if (e.target === dlg()) closeDialog();
  });
  dlg().addEventListener("close", onClose);
}
