// Pemutar animasi naskah, mirip pemutar video: ikon play/pause, garis waktu yang bisa digeser dengan tanda bab,
// tombol lompat per bab, kecepatan, klik layar untuk jeda, dan layar ulangi saat selesai. Isi animasi dibangun
// oleh fungsi adegan(lini) dari lini.js; durasi tiap adegan berbeda dan dibaca dari hasil rakitannya.
import { Lini, W, H } from "./lini.js";
import { esc } from "../core/fmt.js";
import { bunyi, setSuara, suaraAktif } from "./bunyi.js";
import { bisaRekam, rekam } from "./rekam.js";

const IKON = {
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.2v13.6a1 1 0 0 0 1.5.86l10.6-6.8a1 1 0 0 0 0-1.72L9.5 4.34A1 1 0 0 0 8 5.2z"/></svg>',
  pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="4.5" width="4.2" height="15" rx="1.4"/><rect x="13.8" y="4.5" width="4.2" height="15" rx="1.4"/></svg>',
  suara: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  bisu: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16.5 9.5l5 5M21.5 9.5l-5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  layar: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/></svg>',
  kecil: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5"/></svg>',
  unduh: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11M7 10.5l5 5 5-5M5 19.5h14"/></svg>',
  ulang: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4.5a7.5 7.5 0 1 1-7.1 5.1" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><path d="M3.2 4.2l1.9 5.9 5.7-2.2z"/></svg>',
};
const KEC = [1, 1.5, 2, 0.75];
const mmss = (ms) => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, "0")}`;

export class Pemutar {
  constructor(host, judul, adegan) {
    host.innerHTML = `<div class="pm"><div class="pm-layar"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(judul)}"></svg>` +
      `<button type="button" class="pm-ov" aria-label="Putar"></button><button type="button" class="pm-penuh" aria-label="Layar penuh">${IKON.layar}</button></div>` +
      `<div class="pm-ctl"><button type="button" class="pm-pp" aria-label="Jeda">${IKON.pause}</button>` +
      `<span class="pm-wkt">0:00</span><div class="pm-jalur"><input type="range" class="pm-geser" min="0" step="10" value="0" aria-label="Posisi animasi"><div class="pm-tanda"></div></div>` +
      `<button type="button" class="pm-suara"></button><button type="button" class="pm-kec" aria-label="Kecepatan">1×</button>` +
      `<button type="button" class="pm-unduh" title="Unduh video MP4 dari awal sampai akhir, pada kecepatan yang dipilih (suara ikut)">${IKON.unduh}<span>Unduh video</span></button></div><div class="pm-bab"></div></div>`;
    const q = (s) => host.querySelector(s);
    Object.assign(this, { root: q(".pm"), pp: q(".pm-pp"), ov: q(".pm-ov"), wkt: q(".pm-wkt"), geser: q(".pm-geser"),
      kec: q(".pm-kec"), suara: q(".pm-suara"), babEl: q(".pm-bab"), tanda: q(".pm-tanda"), k: 0 });
    let r;
    try {
      const lini = new Lini(q("svg"));
      adegan(lini);
      r = lini.rakit();
    } catch (err) {
      host.innerHTML = `<p>Animasi tidak bisa dibuat: ${esc(err.message)}</p>`;
      return;
    }
    Object.assign(this, r);
    this.geser.max = this.durasi;
    this.tanda.innerHTML = this.babs.map((b) => `<i style="left:${(100 * b.t) / this.durasi}%"></i>`).join("");
    this.babEl.innerHTML = this.babs.map((b, i) => `<button type="button" data-t="${b.t}">${i + 1}. ${esc(b.judul)}</button>`).join("");
    this.pp.addEventListener("click", () => this.toggle());
    this.ov.addEventListener("click", () => this.toggle());
    q("svg").addEventListener("click", () => this.toggle());
    this.geser.addEventListener("input", () => this.ke(Number(this.geser.value)));
    this.kec.addEventListener("click", () => this.setKec((this.k + 1) % KEC.length));
    this.suara.addEventListener("click", () => { setSuara(!suaraAktif()); this.ikonSuara(); });
    this.ikonSuara();
    this.judul = judul;
    const unduh = q(".pm-unduh");
    if (bisaRekam()) unduh.addEventListener("click", () => this.rekam(unduh)); else unduh.hidden = true;
    const penuh = q(".pm-penuh");
    penuh.addEventListener("click", (e) => {
      e.stopPropagation();
      if (document.fullscreenElement) document.exitFullscreen(); else this.root.requestFullscreen?.();
    });
    document.addEventListener("fullscreenchange", () => {
      const on = document.fullscreenElement === this.root;
      penuh.innerHTML = on ? IKON.kecil : IKON.layar;
      penuh.setAttribute("aria-label", on ? "Keluar layar penuh" : "Layar penuh");
    });
    this.babEl.addEventListener("click", (e) => {
      const b = e.target.closest("[data-t]");
      if (b) { this.ke(Number(b.dataset.t)); this.main(); }
    });
    this.main();
  }

  /** Tombol unduh: rekam dari awal sampai akhir; klik lagi saat merekam untuk membatalkan. */
  async rekam(btn) {
    const isi = btn.querySelector("span");
    if (this.rek) { this.rek.batal(); return; }
    this.root.classList.add("merekam");
    isi.textContent = "Menyiapkan…";
    const kepala = this.root.querySelector(".pm-layar > svg text")?.textContent || this.judul;
    const nama = kepala.replace(/[^\w\s-]+/g, "").trim().replace(/\s+/g, "-").toLowerCase() || "animasi";
    try {
      this.rek = await rekam(this, nama, KEC[this.k], (f) => { isi.textContent = `Membuat video ${Math.round(f * 100)}% · klik untuk batal`; });
      await this.rek.selesai;
    } catch (err) {
      alert(`Video tidak bisa dibuat: ${err.message}`);
    }
    this.rek = null;
    this.root.classList.remove("merekam");
    this.ke(0);
    isi.textContent = "Unduh video";
  }

  get waktu() { return this.anims[0]?.currentTime ?? 0; }

  main() {
    if (this.waktu >= this.durasi - 1) this.ke(0);
    this.anims.forEach((a) => a.play());
    this.jalan = true;
    this.lalu = this.waktu;
    this.status();
    const loop = () => {
      if (!this.jalan) return;
      if (this.waktu >= this.durasi - 1) { this.jeda(); return; }
      this.bunyikan();
      this.perbarui();
      this.raf = requestAnimationFrame(loop);
    };
    cancelAnimationFrame(this.raf);
    this.raf = requestAnimationFrame(loop);
  }

  /** Bunyikan isyarat suara yang terlewati sejak bingkai sebelumnya (paling banyak 3 sekaligus). */
  bunyikan() {
    const t = this.waktu, lewat = (this.isyarat || []).filter((c) => c.t > this.lalu && c.t <= t);
    lewat.slice(-3).forEach((c) => bunyi(c.jenis, c.nada));
    this.lalu = t;
  }

  ikonSuara() {
    const on = suaraAktif();
    this.suara.innerHTML = on ? IKON.suara : IKON.bisu;
    this.suara.setAttribute("aria-label", on ? "Matikan suara" : "Nyalakan suara");
  }

  jeda() { this.anims.forEach((a) => a.pause()); this.jalan = false; this.perbarui(); this.status(); }
  toggle() { if (this.jalan) this.jeda(); else this.main(); }
  berhenti() { this.jalan = false; cancelAnimationFrame(this.raf); this.anims?.forEach((a) => a.cancel()); }

  ke(t) {
    const v = Math.max(0, Math.min(this.durasi, t));
    this.anims.forEach((a) => { a.currentTime = v; });
    this.lalu = v;
    this.perbarui();
    this.status();
  }

  setKec(i) {
    this.k = i;
    this.anims.forEach((a) => a.updatePlaybackRate(KEC[i]));
    this.kec.textContent = `${KEC[i]}×`.replace(".", ",");
  }

  perbarui() {
    const t = this.waktu;
    this.geser.value = t;
    this.geser.style.setProperty("--p", `${(100 * t) / this.durasi}%`);
    this.wkt.textContent = `${mmss(t)} / ${mmss(this.durasi)}`;
    const aktif = this.babs.reduce((n, b, i) => (b.t <= t + 1 ? i : n), 0);
    this.babEl.querySelectorAll("button").forEach((b, i) => b.classList.toggle("on", i === aktif));
  }

  status() {
    const selesai = !this.jalan && this.waktu >= this.durasi - 1;
    this.root.classList.toggle("jeda", !this.jalan && !selesai);
    this.root.classList.toggle("selesai", selesai);
    this.pp.innerHTML = this.jalan ? IKON.pause : selesai ? IKON.ulang : IKON.play;
    this.pp.setAttribute("aria-label", this.jalan ? "Jeda" : selesai ? "Ulangi" : "Putar");
    this.ov.innerHTML = selesai ? `${IKON.ulang}<span>Putar ulang</span>` : IKON.play;
    this.ov.setAttribute("aria-label", selesai ? "Putar ulang" : "Putar");
  }
}
