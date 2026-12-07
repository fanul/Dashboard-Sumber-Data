// Pop up "Catatan data": isinya dari katalog.json (catatan.kosong dan catatan.daftar).
import { NEUTRAL_ACCENT } from "../config.js";
import { esc } from "../format.js";
import { state } from "../state.js";
import { showDialog } from "./dialog.js";
import { $ } from "./dom.js";

function openNotes() {
  const { kosong, daftar } = state.model.katalog.catatan;
  const body = `<div class="nt">
    <h4>${esc(kosong.judul)}</h4><p>${esc(kosong.teks)}</p>
    <h4>Catatan data</h4><ol>${daftar.map((t) => `<li>${esc(t)}</li>`).join("")}</ol>
  </div>`;
  const empty = state.model.periode.filter((p) => p.kosong).map((p) => p.label);
  const subtitle = empty.length ? `Penjelasan angka dan kolom ${empty.join(", ")}` : "Penjelasan angka";
  showDialog({ icon: "clip", title: "Catatan data", subtitle, body, accent: NEUTRAL_ACCENT });
}

export function initNotes() {
  $("nb").addEventListener("click", openNotes);
}
