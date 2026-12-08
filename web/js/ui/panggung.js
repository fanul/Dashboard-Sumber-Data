// Panggung animasi SVG bergaya Manim untuk pop up naskah. Adegan ditulis sebagai fungsi async yang memanggil langkah
// di sini (muncul, gambar, tumbuh, tunggu); setiap langkah memakai Web Animations API, jadi bisa dijeda, dilanjutkan,
// dan diulang tanpa merender video. Gradasi dan bayangan memakai clay.js agar sama dengan grafik dasbor.
import { clayDefs } from "./clay.js";
import { esc } from "../core/fmt.js";

const NS = "http://www.w3.org/2000/svg";
export const W = 960, H = 540;
const EASE = "cubic-bezier(.45,0,.2,1)";

class Batal extends Error {}

export class Panggung {
  constructor(host, judul, adegan) {
    host.innerHTML = `<div class="pg"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(judul)}"></svg>` +
      `<div class="pg-ctl"><button type="button" data-pg="jeda">Jeda</button><button type="button" data-pg="ulang">Ulangi</button>` +
      `<span class="pg-st"></span></div></div>`;
    this.svg = host.querySelector("svg");
    this.btn = host.querySelector('[data-pg="jeda"]');
    this.st = host.querySelector(".pg-st");
    this.adegan = adegan;
    this.anims = new Set();
    this.gen = 0;
    this.btn.addEventListener("click", () => (this.jalan ? this.jeda() : this.lanjut()));
    host.querySelector('[data-pg="ulang"]').addEventListener("click", () => this.mulai());
  }

  async mulai() {
    this.berhenti();
    const gen = this.gen;
    this.svg.innerHTML = clayDefs("pg");
    this.jalan = true;
    this.btn.textContent = "Jeda";
    this.st.textContent = "";
    try {
      await this.adegan(this);
      if (gen === this.gen) this.st.textContent = "Selesai. Tekan Ulangi untuk memutar lagi.";
    } catch (err) {
      if (!(err instanceof Batal) && err?.name !== "AbortError") throw err;
    }
  }

  berhenti() {
    this.gen += 1;
    for (const a of this.anims) a.cancel();
    this.anims.clear();
  }

  jeda() { this.jalan = false; this.btn.textContent = "Lanjut"; this.anims.forEach((a) => a.pause()); }
  lanjut() { this.jalan = true; this.btn.textContent = "Jeda"; this.anims.forEach((a) => a.play()); }

  /** Elemen SVG baru; html diisi sebagai isi (misalnya hasil tube() dari clay.js). */
  el(tag, attrs = {}, html = "", induk = this.svg) {
    const e = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) if (v != null) e.setAttribute(k, v);
    if (html) e.innerHTML = html;
    induk.append(e);
    return e;
  }

  teks(x, y, s, { uk = 16, kelas = "", warna, tebal = false, anchor = "start" } = {}, induk) {
    const t = this.el("text", { x, y, "font-size": uk * 1.2, "font-weight": tebal ? 800 : 500, "text-anchor": anchor, class: kelas || null,
      fill: warna || null }, "", induk);
    t.textContent = s;
    return t;
  }

  async _anim(el, frames, dur, opsi = {}) {
    const gen = this.gen;
    const a = el.animate(frames, { duration: dur, easing: EASE, fill: "forwards", ...opsi });
    this.anims.add(a);
    if (!this.jalan) a.pause();
    try { await a.finished; } catch { throw new Batal(); }
    this.anims.delete(a);
    if (gen !== this.gen) throw new Batal();
    if (el.isConnected) { a.commitStyles(); a.cancel(); }
  }

  /** Muncul memudar; geser = jarak awal (px) dari bawah. */
  muncul(el, dur = 450, geser = 0) {
    el.style.opacity = 0;
    return this._anim(el, [{ opacity: 0, transform: `translateY(${geser}px)` }, { opacity: 1, transform: "translateY(0)" }], dur);
  }

  async hilang(el, dur = 300) {
    await this._anim(el, [{ opacity: getComputedStyle(el).opacity }, { opacity: 0 }], dur);
    el.remove();
  }

  /** Menggambar garis atau kurva dari awal ke akhir (semua path di dalam el). */
  gambar(el, dur = 900) {
    const ps = el.tagName === "path" ? [el] : [...el.querySelectorAll("path")];
    return Promise.all(ps.map((p) => {
      p.setAttribute("pathLength", "1");
      p.style.strokeDasharray = "1";
      return this._anim(p, [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], dur).then(() => { if (p.isConnected) p.style.strokeDasharray = ""; });
    }));
  }

  /** Tumbuh dari sisi kiri (batang mendatar) atau dari bawah (kolom). */
  tumbuh(el, dur = 700, dari = "kiri") {
    el.style.transformBox = "fill-box";
    el.style.transformOrigin = dari === "kiri" ? "left center" : "center bottom";
    const s = dari === "kiri" ? "scaleX" : "scaleY";
    return this._anim(el, [{ transform: `${s}(0)` }, { transform: `${s}(1)` }], dur);
  }

  tunggu(ms) {
    const d = this.el("g");
    return this._anim(d, [{ opacity: 1 }, { opacity: 1 }], ms).finally(() => d.remove());
  }

  /** Ganti isi teks dengan kedip singkat. */
  async ganti(t, s, dur = 220) {
    await this._anim(t, [{ opacity: 1 }, { opacity: 0 }], dur / 2);
    t.textContent = s;
    await this._anim(t, [{ opacity: 0 }, { opacity: 1 }], dur / 2);
  }
}
