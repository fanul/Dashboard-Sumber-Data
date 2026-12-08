// Enkripsi API key asisten dengan kata sandi (AES-GCM 256, kunci dari PBKDF2-SHA256).
// Pemakaian (Node 18+, tanpa paket tambahan):
//   ASISTEN_KEY="sk-..." ASISTEN_SANDI="kata sandi" node scripts/enkripsi_key.mjs
// Salin JSON keluarannya ke KEY_TERENKRIPSI di js/chat/config.js. Key asli tidak pernah ditulis ke file.
import { webcrypto as c } from "node:crypto";

const key = process.env.ASISTEN_KEY, sandi = process.env.ASISTEN_SANDI;
if (!key || !sandi) {
  console.error("Isi variabel lingkungan ASISTEN_KEY dan ASISTEN_SANDI.");
  process.exit(1);
}
const ITER = 250000;
const enc = new TextEncoder();
const salt = c.getRandomValues(new Uint8Array(16)), iv = c.getRandomValues(new Uint8Array(12));
const base = await c.subtle.importKey("raw", enc.encode(sandi), "PBKDF2", false, ["deriveKey"]);
const aes = await c.subtle.deriveKey({ name: "PBKDF2", salt, iterations: ITER, hash: "SHA-256" }, base,
  { name: "AES-GCM", length: 256 }, false, ["encrypt"]);
const ct = new Uint8Array(await c.subtle.encrypt({ name: "AES-GCM", iv }, aes, enc.encode(key)));
const b64 = (u) => Buffer.from(u).toString("base64");
console.log(JSON.stringify({ v: 1, iter: ITER, salt: b64(salt), iv: b64(iv), ct: b64(ct) }));
