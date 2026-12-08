// Catatan data dan sumber di bagian bawah halaman.
import { esc } from "../fmt.js";
import { state } from "../state.js";

export function renderNotes() {
  const d = state.data;
  document.getElementById("catatan").innerHTML = d.catatan.map((c) => `<li>${esc(c)}</li>`).join("");
  document.getElementById("sumber").textContent = `Sumber: ${d.sumber}${d.dibuat ? ` Halaman dibuat ${d.dibuat}.` : ""}`;
}
