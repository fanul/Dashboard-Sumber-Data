// Menu samping ungu yang sama dengan dasbor utama: buka, tutup, dan Escape.
const $ = (id) => document.getElementById(id);

function setMenu(open) {
  $("side").classList.toggle("open", open);
  $("scrim").classList.toggle("open", open);
  $("side").setAttribute("aria-hidden", String(!open));
  $("ham").setAttribute("aria-expanded", String(open));
  if (open) $("side").querySelector("button[aria-pressed=true]")?.focus();
  else $("ham").focus();
}

export function initSidebar() {
  $("ham").addEventListener("click", () => setMenu(true));
  $("scrim").addEventListener("click", () => setMenu(false));
  $("xs").addEventListener("click", () => setMenu(false));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && $("side").classList.contains("open")) setMenu(false);
  });
  $("nav").addEventListener("click", (e) => {
    if (!e.target.closest("button")) return;
    setMenu(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
}
