// Garis waktu animasi SVG bergaya Manim. Adegan dibangun sekali (sinkron) dengan memanggil langkah di sini:
// muncul, hilang, gambar, tumbuh, tunggu, bersama, bab. Setiap langkah dicatat sebagai segmen waktu per elemen,
// lalu dirakit menjadi satu Web Animation per elemen dan properti dengan durasi total yang sama. Karena semua
// animasi berbagi durasi, pemutar bisa memutar, menjeda, menggeser ke detik mana pun, dan mengubah kecepatan.
import { clayDefs } from "./clay.js";

const NS = "http://www.w3.org/2000/svg";
export const W = 960, H = 540;
const EASE = "cubic-bezier(.45,0,.2,1)";
// Pegas ringan (melewati sedikit lalu kembali), untuk kartu dan benda yang "mendarat".
export const PEGAS = "cubic-bezier(.34,1.5,.64,1)";

export class Lini {
  constructor(svg) {
    this.svg = svg;
    this.svg.innerHTML = clayDefs("pg");
    this.t = 0;
    this.trek = new Map();
    this.babs = [];
    this.isyarat = [];
    this.skala = 1;
  }

  /** Kecepatan langkah berikutnya: 1 normal, di bawah 1 lebih cepat (bagian yang hanya informasi, atau banyak komponen). */
  tempo(f) { this.skala = f; return this; }

  _d(dur) { return dur * this.skala; }

  /** Efek suara pendek (bunyi.js) pada detik saat ini; tidak memajukan waktu. nada menggeser tinggi nada. */
  bunyi(jenis, nada = 0) { this.isyarat.push({ t: this.t, jenis, nada }); return this; }

  /** Elemen SVG baru (belum tampil sampai dimunculkan). html diisi sebagai isi, misalnya hasil tube(). */
  el(tag, attrs = {}, html = "", induk = this.svg) {
    const e = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) if (v != null) e.setAttribute(k, v);
    if (html) e.innerHTML = html;
    induk.append(e);
    return e;
  }

  teks(x, y, s, { uk = 16, kelas = "", warna, tebal = false, anchor = "start" } = {}, induk) {
    const t = this.el("text", { x, y, "font-size": uk * 1.2, "font-weight": tebal ? 800 : 500, "text-anchor": anchor,
      class: kelas || null }, "", induk);
    // Warna aksen dipakai sebagai tulisan dicampur dengan warna tinta agar kontrasnya cukup di latar terang maupun gelap.
    if (warna) t.style.fill = /^#f{3}(f{3})?$/i.test(warna) ? warna : `color-mix(in srgb, ${warna} 52%, var(--ink))`;
    t.textContent = s;
    return t;
  }

  _seg(el, prop, dari, ke, dur, easing = EASE, t0 = this.t) {
    if (!this.trek.has(el)) this.trek.set(el, {});
    const tr = this.trek.get(el);
    (tr[prop] ??= []).push({ t0, t1: t0 + dur, dari, ke, easing });
  }

  _maju(dur) { this.t += dur; return this; }

  muncul(el, dur = 450, geser = 0) {
    dur = this._d(dur);
    this._seg(el, "opacity", 0, 1, Math.min(dur, el.dataset?.pop ? 220 : dur));
    // Kartu (data-pop) muncul dengan pegas: membesar dari 92% dan sedikit melewati ukuran akhirnya.
    if (el.dataset?.pop) {
      el.style.transformBox = "fill-box";
      el.style.transformOrigin = "center";
      this._seg(el, "transform", `translateY(${geser}px) scale(.9)`, "translateY(0px) scale(1)", dur * 1.25, PEGAS);
      for (const s of el.querySelectorAll("[data-sorot]")) {
        s.style.transformBox = "fill-box";
        s.style.transformOrigin = "left center";
        this._seg(s, "transform", "scaleX(0)", "scaleX(1)", this._d(450), EASE, this.t + dur * 0.7);
      }
    } else if (geser) this._seg(el, "transform", `translateY(${geser}px)`, "translateY(0px)", dur);
    return this._maju(dur);
  }

  /** Gerak bebas: transform dari `dari` ke `ke` (misalnya dadu dilempar, kotak terbang ke batang). */
  gerak(el, dur, dari, ke = "translate(0px, 0px) rotate(0deg)", easing = PEGAS) {
    dur = this._d(dur);
    el.style.transformBox = "fill-box";
    el.style.transformOrigin = "center";
    this._seg(el, "transform", dari, ke, dur, easing);
    return this._maju(dur);
  }

  hilang(el, dur = 300) { dur = this._d(dur); this._seg(el, "opacity", 1, 0, dur); return this._maju(dur); }

  /** Menggambar garis dari awal ke akhir (semua path di dalam el); elemen ikut dimunculkan. */
  gambar(el, dur = 900) {
    dur = this._d(dur);
    const ps = el.tagName === "path" ? [el] : [...el.querySelectorAll("path")];
    for (const p of ps) {
      p.setAttribute("pathLength", "1");
      p.style.strokeDasharray = "1 1";
      this._seg(p, "strokeDashoffset", 1, 0, dur, "ease-in-out");
    }
    this._seg(el, "opacity", 0, 1, Math.min(150, dur));
    return this._maju(dur);
  }

  /** Tumbuh dari sisi kiri (batang mendatar) atau dari bawah (kolom); elemen ikut dimunculkan. */
  tumbuh(el, dur = 700, dari = "kiri") {
    dur = this._d(dur);
    el.style.transformBox = "fill-box";
    el.style.transformOrigin = dari === "kiri" ? "left center" : "center bottom";
    const s = dari === "kiri" ? "scaleX" : "scaleY";
    this._seg(el, "transform", `${s}(0)`, `${s}(1)`, dur);
    this._seg(el, "opacity", 0, 1, Math.min(120, dur));
    return this._maju(dur);
  }

  tunggu(ms) { return this._maju(this._d(ms)); }

  /** Jalankan beberapa langkah mulai dari detik yang sama; waktu maju ke yang paling akhir selesai. */
  bersama(...fns) {
    const t0 = this.t;
    let akhir = t0;
    for (const f of fns) {
      this.t = t0;
      f(this);
      akhir = Math.max(akhir, this.t);
    }
    this.t = akhir;
    return this;
  }

  /**
   * Tandai awal bab; pemutar menampilkannya sebagai tombol lompat dan tanda di garis waktu. Bab yang hanya informasi
   * (info = true) diputar lebih cepat (tempo 0,65); bab inti diputar normal.
   */
  bab(judul, info = false) { this.skala = info ? 0.65 : 1; this.babs.push({ t: this.t, judul }); return this.bunyi("bab"); }

  /** Rakit semua segmen menjadi animasi yang dijeda di detik 0. */
  rakit() {
    const T = Math.max(this.t, 1), anims = [];
    for (const [el, tr] of this.trek) {
      for (const [prop, segs] of Object.entries(tr)) {
        segs.sort((a, b) => a.t0 - b.t0);
        const fr = [{ offset: 0, [prop]: segs[0].dari }];
        let batas = 0;
        for (const s of segs) {
          const o0 = Math.max(batas, s.t0 / T), o1 = Math.max(o0, Math.min(1, s.t1 / T));
          fr.push({ offset: o0, [prop]: s.dari, easing: s.easing }, { offset: o1, [prop]: s.ke });
          batas = o1;
        }
        fr.push({ offset: 1, [prop]: segs.at(-1).ke });
        const a = el.animate(fr, { duration: T, fill: "both" });
        a.pause();
        anims.push(a);
      }
    }
    return { anims, durasi: T, babs: this.babs, isyarat: this.isyarat.sort((a, b) => a.t - b.t) };
  }
}
