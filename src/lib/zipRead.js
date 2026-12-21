/* Reading a zip on the device (owner request 2026-12-21, docs/plans/import-history.md "Zip files"). Clue (and Flo)
   hand her data over as a password-protected zip; this opens it in the browser so she doesn't have to unzip first.
   Pure: no React, no storage, no network. The bytes come from a file input (components/ImportHistory.jsx), the
   password from a field on the same screen; neither is kept, logged or sent anywhere, and nothing here writes a file.

   What it reads: the classic zip layout (central directory, no zip64, one disk), entries stored (method 0) or
   deflated (method 8), plain or encrypted with the traditional PKWARE cipher ("ZipCrypto": three 32-bit keys, a
   12-byte header whose last byte must equal the CRC's top byte, or the mod-time's top byte when bit 3 says the
   sizes follow the data). Inflating uses the platform's DecompressionStream("deflate-raw"); where that is missing
   (older web views) the answer is "no-inflate" and the app falls back to "unzip it first".
   What it refuses, by name: AES-encrypted zips (method 99) and strong encryption ("aes"), zip64 and multi-disk
   archives ("unsupported"), unsafe entry names ("unsupported"), anything past the limits ("too-big"), and data
   whose CRC-32 does not match ("corrupt", or "bad-password" when the entry was encrypted).

   Only entries whose name ends in a text extension this app can read are opened; the rest are counted and skipped.
   Written for the iOS 15.0 web view as well: no Array.prototype.at, findLast, Object.hasOwn or structuredClone. */

export const ZIP_LIMITS = Object.freeze({
  maxEntries: 200,                  // entries listed in the archive
  maxEntryBytes: 20 * 1024 * 1024,  // one entry, inflated
  maxTotalBytes: 40 * 1024 * 1024,  // every entry opened, inflated
});
/** The entries worth opening: the text formats lib/importHistory.js reads. */
export const ZIP_TEXT = /\.(json|cluedata|csv|txt)$/i;

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; }
  return t;
})();
const crcStep = (crc, b) => (CRC_TABLE[(crc ^ b) & 0xff] ^ (crc >>> 8)) >>> 0;
/** CRC-32 (the zip and PNG one) of a byte array. */
export function crc32(bytes) {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) c = crcStep(c, bytes[i]);
  return (c ^ 0xffffffff) >>> 0;
}

/* The traditional PKWARE stream cipher. keys() returns { next(): the keystream byte, feed(plainByte) }. */
export function zipCryptoKeys(passwordBytes) {
  let k0 = 0x12345678, k1 = 0x23456789, k2 = 0x34567890;
  const feed = (b) => {
    k0 = crcStep(k0, b);
    k1 = (k1 + (k0 & 0xff)) >>> 0;
    k1 = (Math.imul(k1, 134775813) + 1) >>> 0;
    k2 = crcStep(k2, k1 >>> 24);
  };
  for (let i = 0; i < passwordBytes.length; i++) feed(passwordBytes[i]);
  const next = () => { const t = (k2 | 2) >>> 0; return (Math.imul(t, t ^ 1) >>> 8) & 0xff; };
  return { next, feed };
}
/** Decrypts in place-free: → a new Uint8Array of the plain bytes (header included). */
function zipDecrypt(data, passwordBytes) {
  const k = zipCryptoKeys(passwordBytes);
  const out = new Uint8Array(data.length);
  for (let i = 0; i < data.length; i++) { const p = data[i] ^ k.next(); k.feed(p); out[i] = p; }
  return out;
}

const u16 = (b, o) => b[o] | (b[o + 1] << 8);
const u32 = (b, o) => (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0;
const fail = (reason) => ({ ok: false, reason });

/** True when the bytes start like a zip (a local file header, or the end record of an empty archive). */
export const looksLikeZip = (b) => !!b && b.length >= 4 && b[0] === 0x50 && b[1] === 0x4b && ((b[2] === 3 && b[3] === 4) || (b[2] === 5 && b[3] === 6));

/* An entry name this app will open: relative, no "..", no backslash, drive letter or control character. A directory
   (a name ending in "/") is skipped by the caller, never opened. */
const hasControl = (n) => { for (let i = 0; i < n.length; i++) { const c = n.charCodeAt(i); if (c < 32 || c === 127) return true; } return false; };
const safeName = (n) => n.length > 0 && n.length <= 240 && !/^[/\\]/.test(n) && !/^[A-Za-z]:/.test(n) && !/\\/.test(n) && !/(^|\/)\.\.(\/|$)/.test(n) && !hasControl(n);

function directory(b) {
  // The end-of-central-directory record: 22 bytes plus a comment of up to 65,535, searched from the end.
  let at = -1;
  for (let i = b.length - 22, stop = Math.max(0, b.length - 22 - 65535); i >= stop; i--) {
    if (b[i] === 0x50 && b[i + 1] === 0x4b && b[i + 2] === 5 && b[i + 3] === 6) { at = i; break; }
  }
  if (at < 0) return fail("corrupt");
  const disk = u16(b, at + 4), cdDisk = u16(b, at + 6), here = u16(b, at + 8), total = u16(b, at + 10);
  const size = u32(b, at + 12), start = u32(b, at + 16);
  if (disk !== 0 || cdDisk !== 0 || here !== total) return fail("unsupported");
  if (total === 0xffff || size === 0xffffffff || start === 0xffffffff) return fail("unsupported"); // zip64
  if (total > ZIP_LIMITS.maxEntries) return fail("too-big");
  if (start + size > at) return fail("corrupt");
  const dec = new TextDecoder("utf-8");
  const entries = [];
  let p = start;
  for (let i = 0; i < total; i++) {
    if (p + 46 > at || u32(b, p) !== 0x02014b50) return fail("corrupt");
    const flags = u16(b, p + 8), method = u16(b, p + 10), time = u16(b, p + 12);
    const crc = u32(b, p + 16), csize = u32(b, p + 20), usize = u32(b, p + 24);
    const nlen = u16(b, p + 28), xlen = u16(b, p + 30), clen = u16(b, p + 32), local = u32(b, p + 42);
    if (p + 46 + nlen + xlen + clen > at) return fail("corrupt");
    const name = dec.decode(b.subarray(p + 46, p + 46 + nlen));
    if (csize === 0xffffffff || usize === 0xffffffff || local === 0xffffffff) return fail("unsupported");
    entries.push({ name, flags, method, time, crc, csize, usize, local });
    p += 46 + nlen + xlen + clen;
  }
  return { ok: true, entries };
}

/* The platform's inflate. → Uint8Array, or throws; stops (throws "too-big") past `max` bytes, so a small entry that
   claims a small size but inflates without end is cut off. */
async function inflateRaw(data, max) {
  const ds = new DecompressionStream("deflate-raw");
  const writer = ds.writable.getWriter();
  const reader = ds.readable.getReader();
  const fed = writer.write(data).then(() => writer.close()).catch(() => {});
  const parts = [];
  let n = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    n += value.length;
    if (n > max) { try { await reader.cancel(); } catch { /* already closed */ } await fed; throw new Error("too-big"); }
    parts.push(value);
  }
  await fed;
  const out = new Uint8Array(n);
  let o = 0;
  for (const part of parts) { out.set(part, o); o += part.length; }
  return out;
}
/** Whether this platform can inflate a zip entry at all. */
export const canInflate = () => typeof DecompressionStream === "function";

/**
 * The bytes of a zip → the text files inside it. Never throws.
 * → { ok: true, files: [{ name, bytes: Uint8Array }], skipped: n (entries not opened: folders and other file kinds) }
 * | { ok: false, reason: "password-needed" | "bad-password" | "aes" | "unsupported" | "too-big" | "corrupt" | "no-inflate" | "empty" }
 * password: a string (encoded as UTF-8), or null/"" when none has been given yet. `inflate` is for tests.
 */
export async function readZip(bytes, { password = null, inflate = null, want = ZIP_TEXT } = {}) {
  try {
    if (!(bytes instanceof Uint8Array) || !looksLikeZip(bytes)) return fail("corrupt");
    const dir = directory(bytes);
    if (!dir.ok) return dir;
    for (const e of dir.entries) if (!safeName(e.name)) return fail("unsupported");
    const open = dir.entries.filter((e) => !e.name.endsWith("/") && want.test(e.name));
    const skipped = dir.entries.length - open.length;
    if (!open.length) return fail("empty");
    // Refusals that hold for the whole archive come before anything is decrypted or inflated.
    for (const e of open) {
      if (e.method === 99 || (e.flags & 0x40)) return fail("aes");
      if (e.method !== 0 && e.method !== 8) return fail("unsupported");
      if (e.usize > ZIP_LIMITS.maxEntryBytes) return fail("too-big");
    }
    if (open.reduce((s, e) => s + e.usize, 0) > ZIP_LIMITS.maxTotalBytes) return fail("too-big");
    const locked = open.some((e) => e.flags & 1);
    if (locked && (typeof password !== "string" || password === "")) return fail("password-needed");
    const run = inflate || (canInflate() ? inflateRaw : null);
    if (!run && open.some((e) => e.method === 8)) return fail("no-inflate");
    const pw = locked ? new TextEncoder().encode(password) : null;
    const files = [];
    let total = 0;
    for (const e of open) {
      const h = e.local;
      if (h + 30 > bytes.length || u32(bytes, h) !== 0x04034b50) return fail("corrupt");
      const from = h + 30 + u16(bytes, h + 26) + u16(bytes, h + 28);
      if (from + e.csize > bytes.length) return fail("corrupt");
      let data = bytes.subarray(from, from + e.csize);
      const enc = (e.flags & 1) === 1;
      if (enc) {
        if (data.length < 12) return fail("corrupt");
        const plain = zipDecrypt(data, pw);
        const check = e.flags & 8 ? (e.time >>> 8) & 0xff : (e.crc >>> 24) & 0xff;
        if (plain[11] !== check) return fail("bad-password");
        data = plain.subarray(12);
      }
      let out;
      if (e.method === 0) out = data;
      else {
        try { out = await run(data, Math.min(e.usize, ZIP_LIMITS.maxEntryBytes)); }
        catch (err) { return fail(err && err.message === "too-big" ? "too-big" : enc ? "bad-password" : "corrupt"); }
      }
      // A wrong password passes the one-byte check once in 256 tries; the CRC then gives it away.
      if (out.length !== e.usize || crc32(out) !== e.crc) return fail(enc ? "bad-password" : "corrupt");
      total += out.length;
      if (total > ZIP_LIMITS.maxTotalBytes) return fail("too-big");
      files.push({ name: e.name, bytes: out });
    }
    return { ok: true, files, skipped };
  } catch {
    return fail("corrupt");
  }
}
