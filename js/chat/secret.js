// Buka API key terenkripsi dengan kata sandi asisten (AES-GCM, PBKDF2-SHA256), memakai WebCrypto browser.
import { KEY_TERENKRIPSI as E } from "./config.js";

const STORE = "asisten.sandi";
let cached = null;

const unb64 = (s) => Uint8Array.from(atob(s), (ch) => ch.charCodeAt(0));

async function decrypt(sandi) {
  const enc = new TextEncoder();
  const base = await crypto.subtle.importKey("raw", enc.encode(sandi), "PBKDF2", false, ["deriveKey"]);
  const aes = await crypto.subtle.deriveKey({ name: "PBKDF2", salt: unb64(E.salt), iterations: E.iter, hash: "SHA-256" },
    base, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
  const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(E.iv) }, aes, unb64(E.ct));
  return new TextDecoder().decode(pt);
}

/** Kata sandi yang diingat browser ini, atau null. */
export function savedSandi() {
  try { return localStorage.getItem(STORE); } catch { return null; }
}

export function forgetSandi() {
  cached = null;
  try { localStorage.removeItem(STORE); } catch { /* penyimpanan tidak tersedia */ }
}

/** Coba buka key dengan kata sandi; simpan sandinya bila berhasil. Lempar galat bila salah. */
export async function unlock(sandi) {
  try {
    cached = await decrypt(sandi.trim());
  } catch {
    throw new Error("Kata sandi asisten salah.");
  }
  try { localStorage.setItem(STORE, sandi.trim()); } catch { /* tetap jalan tanpa mengingat */ }
  return true;
}

/** API key untuk permintaan, atau null bila belum dibuka. */
export async function apiKey() {
  if (cached) return cached;
  const s = savedSandi();
  if (!s) return null;
  try { await unlock(s); } catch { forgetSandi(); return null; }
  return cached;
}
