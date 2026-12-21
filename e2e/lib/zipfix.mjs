/* A small zip writer for tests only (unit: src/lib/zipRead.test.mjs; browser: e2e/import-history*.spec.mjs). It
   writes the classic layout, stored or deflated, plain or encrypted with the traditional PKWARE cipher, and can lie
   on purpose (crc, usize, method, flags) so the reader's refusals can be tested. Everything built with it is
   synthetic. */
import { deflateRawSync } from "node:zlib";
import { crc32, zipCryptoKeys } from "../../src/lib/zipRead.js";

const enc = (s) => new TextEncoder().encode(s);
const le = (n, bytes) => Array.from({ length: bytes }, (_, i) => (n >>> (8 * i)) & 0xff);
function encrypt(data, password, check) {
  const k = zipCryptoKeys(enc(password));
  const head = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, check];
  const out = new Uint8Array(12 + data.length);
  [...head, ...data].forEach((p, i) => { out[i] = p ^ k.next(); k.feed(p); });
  return out;
}
/* files: [{ name, text | bytes, store?, password?, descriptor?, method?, crc?, usize?, flags? }] */
export function makeZip(files, { comment = "" } = {}) {
  const local = [], central = [];
  let offset = 0;
  for (const f of files) {
    const plain = f.bytes || enc(f.text ?? "");
    const crc = f.crc ?? crc32(plain);
    const method = f.method ?? (f.store ? 0 : 8);
    let data = f.store || f.method === 99 ? plain : new Uint8Array(deflateRawSync(plain));
    const time = 0x6c2f;
    let flags = f.flags ?? 0;
    if (f.password) { flags |= 1; if (f.descriptor) flags |= 8; data = encrypt(data, f.password, f.descriptor ? time >>> 8 : crc >>> 24); }
    const name = enc(f.name);
    const usize = f.usize ?? plain.length;
    const sizes = f.descriptor ? [...le(0, 4), ...le(0, 4), ...le(0, 4)] : [...le(crc, 4), ...le(data.length, 4), ...le(usize, 4)];
    const lh = [...le(0x04034b50, 4), ...le(20, 2), ...le(flags, 2), ...le(method, 2), ...le(time, 2), ...le(0x5a21, 2), ...sizes, ...le(name.length, 2), ...le(0, 2), ...name, ...data];
    if (f.descriptor) lh.push(...le(0x08074b50, 4), ...le(crc, 4), ...le(data.length, 4), ...le(usize, 4));
    central.push([...le(0x02014b50, 4), ...le(20, 2), ...le(20, 2), ...le(flags, 2), ...le(method, 2), ...le(time, 2), ...le(0x5a21, 2), ...le(crc, 4), ...le(data.length, 4), ...le(usize, 4), ...le(name.length, 2), ...le(0, 2), ...le(0, 2), ...le(0, 2), ...le(0, 2), ...le(0, 4), ...le(offset, 4), ...name]);
    local.push(lh);
    offset += lh.length;
  }
  const cd = central.flat();
  const c = enc(comment);
  return new Uint8Array([...local.flat(), ...cd, ...le(0x06054b50, 4), ...le(0, 2), ...le(0, 2), ...le(files.length, 2), ...le(files.length, 2), ...le(cd.length, 4), ...le(offset, 4), ...le(c.length, 2), ...c]);
}

