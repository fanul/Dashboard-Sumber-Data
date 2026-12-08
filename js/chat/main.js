// Widget Asisten Data: tombol melayang di kanan bawah yang membuka panel chat dengan tool calling.
// Dipasang di setiap halaman dengan <script type="module" src=".../js/chat/main.js">.
import { SARAN, MODEL } from "./config.js";
import { apiKey, unlock, forgetSandi, savedSandi } from "./secret.js";
import { ask, resetHistory, dropLast } from "./agent.js";
import { TOOL_LABEL } from "./tools.js";
import { md, esc } from "./render.js";

const ICON = {
  bot: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="8" width="16" height="12" rx="4"/><path d="M12 4v4M9 14h.01M15 14h.01M9.5 17.5h5"/><circle cx="12" cy="3.5" r="1.2"/></svg>',
  send: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6"/></svg>',
  stop: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="7" y="7" width="10" height="10" rx="2.5"/></svg>',
  x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  baru: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
};

let busy = null;
const $ = (s) => document.querySelector(s);

function mount() {
  const wrap = document.createElement("div");
  wrap.className = "cb";
  wrap.innerHTML = `<button class="cb-fab" id="cb-fab" aria-label="Buka asisten data" aria-expanded="false" aria-controls="cb-panel">${ICON.bot}<span>Asisten</span></button>
  <section class="cb-panel clay" id="cb-panel" role="dialog" aria-label="Asisten data" hidden>
    <header class="cb-h"><div class="ico">${ICON.bot}</div><div><b>Asisten Data</b><small>${esc(MODEL)} · mengumpulkan data lewat tool</small></div>
      <button class="cb-ib" id="cb-new" title="Percakapan baru" aria-label="Percakapan baru">${ICON.baru}</button>
      <button class="cb-ib" id="cb-x" aria-label="Tutup asisten">${ICON.x}</button></header>
    <div class="cb-log" id="cb-log" aria-live="polite"></div>
    <form class="cb-lock" id="cb-lock" hidden><b>Buka asisten</b><p>Masukkan kata sandi asisten sekali saja. Kata sandi membuka API key yang tersimpan terenkripsi dan diingat di browser ini.</p>
      <input type="password" id="cb-pw" autocomplete="current-password" placeholder="Kata sandi asisten" aria-label="Kata sandi asisten"><p class="cb-err" id="cb-err" role="alert"></p>
      <button class="cb-go" type="submit">Buka</button></form>
    <form class="cb-in" id="cb-in"><textarea id="cb-q" rows="1" placeholder="Tanya tentang data dasbor, misalnya rasio grace Jawa Barat" aria-label="Pertanyaan"></textarea>
      <button class="cb-send" id="cb-send" type="submit" aria-label="Kirim">${ICON.send}</button></form>
    <footer class="cb-f"><span>Jawaban AI bisa keliru, cocokkan dengan angka di dasbor.</span><button type="button" id="cb-forget">Lupakan kata sandi</button></footer>
  </section>`;
  document.body.append(wrap);
}

function bubble(cls, html) {
  const el = document.createElement("div");
  el.className = `cb-m ${cls}`;
  el.innerHTML = html;
  $("#cb-log").append(el);
  $("#cb-log").scrollTop = $("#cb-log").scrollHeight;
  return el;
}

function welcome() {
  $("#cb-log").innerHTML = "";
  bubble("cb-a", `<p>Halo, saya Asisten Data. Saya bisa mencari angka LPP 2014 sampai 2025 dan data internal TK grace BPU per kanwil dan kantor, lalu merangkumnya dengan sumbernya.</p>` +
    `<div class="cb-sug">${SARAN.map((s) => `<button type="button" data-s="${esc(s)}">${esc(s)}</button>`).join("")}</div>`);
}

async function showLock(show) {
  $("#cb-lock").hidden = !show;
  $("#cb-in").hidden = show;
  if (show) setTimeout(() => $("#cb-pw").focus(), 50);
}

function toggle(open) {
  $("#cb-panel").hidden = !open;
  $("#cb-fab").setAttribute("aria-expanded", String(open));
  document.querySelector(".cb").classList.toggle("open", open);
  if (!open) return $("#cb-fab").focus();
  apiKey().then((k) => { showLock(!k); if (k) $("#cb-q").focus(); });
}

async function send(text) {
  const q = text.trim();
  if (!q || busy) return;
  $("#cb-log .cb-sug")?.remove();
  bubble("cb-u", `<p>${esc(q)}</p>`);
  $("#cb-q").value = "";
  const work = bubble("cb-a cb-work", `<ul class="cb-steps"></ul><span class="cb-dots" aria-label="Sedang bekerja"><i></i><i></i><i></i></span>`);
  const steps = work.querySelector(".cb-steps");
  busy = new AbortController();
  $("#cb-send").innerHTML = ICON.stop;
  $("#cb-send").setAttribute("aria-label", "Hentikan");
  try {
    const answer = await ask(q, {
      signal: busy.signal,
      onStep: ({ tool, args }) => {
        steps.querySelectorAll("li.run").forEach((li) => li.classList.replace("run", "ok"));
        let a = "";
        try { a = Object.values(JSON.parse(args || "{}")).filter((v) => v !== "").join(", "); } catch { /* argumen tidak terbaca */ }
        steps.insertAdjacentHTML("beforeend", `<li class="run"><b>${esc(TOOL_LABEL[tool] || tool)}</b>${a ? ` <small>${esc(a)}</small>` : ""}</li>`);
        $("#cb-log").scrollTop = $("#cb-log").scrollHeight;
      },
    });
    steps.querySelectorAll("li.run").forEach((li) => li.classList.replace("run", "ok"));
    work.classList.remove("cb-work");
    work.querySelector(".cb-dots").remove();
    work.insertAdjacentHTML("beforeend", md(answer));
  } catch (e) {
    dropLast();
    work.classList.remove("cb-work");
    work.querySelector(".cb-dots")?.remove();
    const msg = e.name === "AbortError" ? "Dihentikan." : e.message;
    work.insertAdjacentHTML("beforeend", `<p class="cb-err">${esc(msg)}</p>`);
    if (e.code === "kunci") showLock(true);
  } finally {
    busy = null;
    $("#cb-send").innerHTML = ICON.send;
    $("#cb-send").setAttribute("aria-label", "Kirim");
    $("#cb-log").scrollTop = $("#cb-log").scrollHeight;
  }
}

function bind() {
  $("#cb-fab").addEventListener("click", () => toggle($("#cb-panel").hidden));
  $("#cb-x").addEventListener("click", () => toggle(false));
  $("#cb-new").addEventListener("click", () => { busy?.abort(); resetHistory(); welcome(); });
  $("#cb-forget").addEventListener("click", () => { forgetSandi(); showLock(true); });
  $("#cb-log").addEventListener("click", (e) => { const b = e.target.closest("[data-s]"); if (b) send(b.dataset.s); });
  $("#cb-in").addEventListener("submit", (e) => { e.preventDefault(); if (busy) busy.abort(); else send($("#cb-q").value); });
  $("#cb-q").addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); $("#cb-in").requestSubmit(); } });
  $("#cb-q").addEventListener("input", (e) => { e.target.style.height = "auto"; e.target.style.height = `${Math.min(140, e.target.scrollHeight)}px`; });
  $("#cb-lock").addEventListener("submit", async (e) => {
    e.preventDefault();
    $("#cb-err").textContent = "Membuka…";
    try {
      await unlock($("#cb-pw").value);
      $("#cb-pw").value = "";
      $("#cb-err").textContent = "";
      showLock(false);
      $("#cb-q").focus();
    } catch (err) {
      $("#cb-err").textContent = err.message;
    }
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !$("#cb-panel").hidden && !document.querySelector("dialog[open]")) toggle(false); });
}

mount();
welcome();
bind();
if (savedSandi()) apiKey();
