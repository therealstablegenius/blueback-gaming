'use strict';
/**
 * CRYPTO-LITE — pure-JS SHA-256, HMAC-SHA256, SHA-512, Ed25519.
 *
 * Why: the phone-first floor runs in a browser, where node:crypto does
 * not exist and WebCrypto is async-only (and Ed25519 support is still
 * uneven). The settlement gate must not weaken to fit the browser, so
 * the browser gets the same primitives, synchronously:
 *   - SHA-256 / HMAC-SHA256 for the evidence chain + reel derivation
 *   - Ed25519 for verdicts (checkpoint digest in -> signed verdict out)
 *
 * Constants are DERIVED, not memorized: SHA-2 round constants are the
 * fractional parts of cube roots of the first primes, initial hashes
 * the fractional parts of square roots — computed here with BigInt
 * integer roots, then verified against node:crypto in the test suite.
 * Ed25519 follows RFC 8032 with extended coordinates; signatures are
 * interoperable with node:crypto (also test-verified).
 *
 * Zero dependencies. Works in browser (window.Axiom0Crypto) and Node.
 */
(function (global) {
  // ---------- byte helpers ----------
  function utf8(str) {
    if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(str);
    const out = [];
    for (let i = 0; i < str.length; i++) {
      let c = str.charCodeAt(i);
      if (c < 0x80) out.push(c);
      else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 63));
      else if (c >= 0xd800 && c < 0xdc00 && i + 1 < str.length) {
        c = 0x10000 + ((c - 0xd800) << 10) + (str.charCodeAt(++i) - 0xdc00);
        out.push(0xf0 | (c >> 18), 0x80 | ((c >> 12) & 63), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
      } else out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
    }
    return Uint8Array.from(out);
  }
  function bytesToHex(b) {
    let s = '';
    for (const x of b) s += x.toString(16).padStart(2, '0');
    return s;
  }
  function hexToBytes(hex) {
    if (typeof hex !== 'string' || hex.length % 2 || /[^0-9a-fA-F]/.test(hex)) {
      throw new TypeError('invalid hex');
    }
    const out = new Uint8Array(hex.length / 2);
    for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.substr(i * 2, 2), 16);
    return out;
  }
  function bytesToBase64(b) {
    const abc = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
    let s = '';
    for (let i = 0; i < b.length; i += 3) {
      const n = (b[i] << 16) | ((b[i + 1] || 0) << 8) | (b[i + 2] || 0);
      s += abc[(n >> 18) & 63] + abc[(n >> 12) & 63] +
        (i + 1 < b.length ? abc[(n >> 6) & 63] : '=') +
        (i + 2 < b.length ? abc[n & 63] : '=');
    }
    return s;
  }
  function base64ToBytes(s) {
    const abc = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
    const clean = String(s).replace(/=+$/, '');
    const out = [];
    let acc = 0, bits = 0;
    for (const ch of clean) {
      const v = abc.indexOf(ch);
      if (v < 0) throw new TypeError('invalid base64');
      acc = (acc << 6) | v; bits += 6;
      if (bits >= 8) { bits -= 8; out.push((acc >> bits) & 0xff); }
    }
    return Uint8Array.from(out);
  }
  function randomBytes(n) {
    const out = new Uint8Array(n);
    if (global.crypto && global.crypto.getRandomValues) {
      global.crypto.getRandomValues(out);
      return out;
    }
    // Node fallback (tests). Browsers always have getRandomValues.
    return Uint8Array.from(require('node:crypto').randomBytes(n));
  }

  // ---------- derived SHA-2 constants ----------
  function firstPrimes(n) {
    const primes = [];
    for (let c = 2; primes.length < n; c++) {
      if (primes.every((p) => c % p !== 0)) primes.push(c);
    }
    return primes;
  }
  // floor(nthRoot(value)) for BigInt via Newton iteration.
  function intRoot(value, n) {
    if (value < 2n) return value;
    const bn = BigInt(n);
    let x = 1n << BigInt(Math.ceil(value.toString(2).length / n) + 1);
    let y = ((bn - 1n) * x + value / (x ** (bn - 1n))) / bn;
    while (y < x) {
      x = y;
      y = ((bn - 1n) * x + value / (x ** (bn - 1n))) / bn;
    }
    while (x ** bn > value) x -= 1n;
    while ((x + 1n) ** bn <= value) x += 1n;
    return x;
  }
  // frac(root(p)) scaled to `bits` bits: root(p * 2^(bits*n)) mod 2^bits.
  function fracRoot(p, n, bits) {
    const scaled = intRoot(BigInt(p) << BigInt(bits * n), n);
    return scaled & ((1n << BigInt(bits)) - 1n);
  }
  const PRIMES = firstPrimes(80);
  const K256 = PRIMES.slice(0, 64).map((p) => Number(fracRoot(p, 3, 32)));
  const H256_INIT = PRIMES.slice(0, 8).map((p) => Number(fracRoot(p, 2, 32)));
  const K512 = PRIMES.map((p) => fracRoot(p, 3, 64));
  const H512_INIT = PRIMES.slice(0, 8).map((p) => fracRoot(p, 2, 64));

  // ---------- SHA-256 ----------
  function sha256(bytes) {
    const H = H256_INIT.slice();
    const bitLen = bytes.length * 8;
    const padded = new Uint8Array((((bytes.length + 9 + 63) >> 6) << 6));
    padded.set(bytes);
    padded[bytes.length] = 0x80;
    const dv = new DataView(padded.buffer);
    dv.setUint32(padded.length - 4, bitLen >>> 0);
    dv.setUint32(padded.length - 8, Math.floor(bitLen / 4294967296));
    const w = new Uint32Array(64);
    const rotr = (x, n) => (x >>> n) | (x << (32 - n));
    for (let off = 0; off < padded.length; off += 64) {
      for (let i = 0; i < 16; i++) w[i] = dv.getUint32(off + i * 4);
      for (let i = 16; i < 64; i++) {
        const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
        const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
      }
      let [a, b, c, d, e, f, g, h] = H;
      for (let i = 0; i < 64; i++) {
        const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
        const ch = (e & f) ^ (~e & g);
        const t1 = (h + S1 + ch + K256[i] + w[i]) | 0;
        const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
        const maj = (a & b) ^ (a & c) ^ (b & c);
        const t2 = (S0 + maj) | 0;
        h = g; g = f; f = e; e = (d + t1) | 0;
        d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0;
      H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
    }
    const out = new Uint8Array(32);
    const odv = new DataView(out.buffer);
    H.forEach((v, i) => odv.setUint32(i * 4, v >>> 0));
    return out;
  }
  function sha256hex(text) { return bytesToHex(sha256(utf8(text))); }

  function hmacSha256(keyBytes, msgBytes) {
    let key = keyBytes;
    if (key.length > 64) key = sha256(key);
    const ipad = new Uint8Array(64), opad = new Uint8Array(64);
    for (let i = 0; i < 64; i++) {
      const k = i < key.length ? key[i] : 0;
      ipad[i] = k ^ 0x36; opad[i] = k ^ 0x5c;
    }
    const inner = new Uint8Array(64 + msgBytes.length);
    inner.set(ipad); inner.set(msgBytes, 64);
    const innerHash = sha256(inner);
    const outer = new Uint8Array(96);
    outer.set(opad); outer.set(innerHash, 64);
    return sha256(outer);
  }

  // ---------- SHA-512 (BigInt words) ----------
  const M64 = (1n << 64n) - 1n;
  function sha512(bytes) {
    const H = H512_INIT.slice();
    const bitLen = BigInt(bytes.length) * 8n;
    const total = ((bytes.length + 17 + 127) >> 7) << 7;
    const padded = new Uint8Array(total);
    padded.set(bytes);
    padded[bytes.length] = 0x80;
    const dv = new DataView(padded.buffer);
    dv.setBigUint64(total - 8, bitLen);
    const w = new Array(80);
    const rotr = (x, n) => ((x >> BigInt(n)) | (x << BigInt(64 - n))) & M64;
    for (let off = 0; off < total; off += 128) {
      for (let i = 0; i < 16; i++) w[i] = dv.getBigUint64(off + i * 8);
      for (let i = 16; i < 80; i++) {
        const s0 = rotr(w[i - 15], 1) ^ rotr(w[i - 15], 8) ^ (w[i - 15] >> 7n);
        const s1 = rotr(w[i - 2], 19) ^ rotr(w[i - 2], 61) ^ (w[i - 2] >> 6n);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) & M64;
      }
      let [a, b, c, d, e, f, g, h] = H;
      for (let i = 0; i < 80; i++) {
        const S1 = rotr(e, 14) ^ rotr(e, 18) ^ rotr(e, 41);
        const ch = (e & f) ^ (~e & g);
        const t1 = (h + S1 + ch + K512[i] + w[i]) & M64;
        const S0 = rotr(a, 28) ^ rotr(a, 34) ^ rotr(a, 39);
        const maj = (a & b) ^ (a & c) ^ (b & c);
        const t2 = (S0 + maj) & M64;
        h = g; g = f; f = e; e = (d + t1) & M64;
        d = c; c = b; b = a; a = (t1 + t2) & M64;
      }
      H[0] = (H[0] + a) & M64; H[1] = (H[1] + b) & M64; H[2] = (H[2] + c) & M64; H[3] = (H[3] + d) & M64;
      H[4] = (H[4] + e) & M64; H[5] = (H[5] + f) & M64; H[6] = (H[6] + g) & M64; H[7] = (H[7] + h) & M64;
    }
    const out = new Uint8Array(64);
    const odv = new DataView(out.buffer);
    H.forEach((v, i) => odv.setBigUint64(i * 8, v));
    return out;
  }

  // ---------- Ed25519 (RFC 8032, extended coordinates) ----------
  const Q = (1n << 255n) - 19n;
  const L = (1n << 252n) + 27742317777372353535851937790883648493n;
  const mod = (x) => ((x % Q) + Q) % Q;
  function modPow(base, exp) {
    let r = 1n, b = mod(base), e = exp;
    while (e > 0n) {
      if (e & 1n) r = (r * b) % Q;
      b = (b * b) % Q;
      e >>= 1n;
    }
    return r;
  }
  const modInv = (x) => modPow(x, Q - 2n);
  const D = mod(-121665n * modInv(121666n));
  const I = modPow(2n, (Q - 1n) / 4n);
  function xRecover(y) {
    const xx = mod((y * y - 1n) * modInv(D * y * y + 1n));
    let x = modPow(xx, (Q + 3n) / 8n);
    if (mod(x * x - xx) !== 0n) x = mod(x * I);
    if (x & 1n) x = Q - x;
    return x;
  }
  const BY = mod(4n * modInv(5n));
  const BX = xRecover(BY);
  const B_POINT = [BX, BY, 1n, mod(BX * BY)];
  const IDENTITY = [0n, 1n, 1n, 0n];

  function pointAdd(P, R) {
    const [X1, Y1, Z1, T1] = P, [X2, Y2, Z2, T2] = R;
    const A = mod((Y1 - X1) * (Y2 - X2));
    const Bb = mod((Y1 + X1) * (Y2 + X2));
    const C = mod(2n * D * T1 * T2);
    const Dd = mod(2n * Z1 * Z2);
    const E = mod(Bb - A), F = mod(Dd - C), G = mod(Dd + C), H = mod(Bb + A);
    return [mod(E * F), mod(G * H), mod(F * G), mod(E * H)];
  }
  function pointDouble(P) {
    const [X1, Y1, Z1] = P;
    const A = mod(X1 * X1), Bb = mod(Y1 * Y1), C = mod(2n * Z1 * Z1);
    const Dd = mod(-A);
    const E = mod((X1 + Y1) * (X1 + Y1) - A - Bb);
    const G = mod(Dd + Bb), F = mod(G - C), H = mod(Dd - Bb);
    return [mod(E * F), mod(G * H), mod(F * G), mod(E * H)];
  }
  function scalarMult(P, e) {
    let result = IDENTITY.slice();
    let addend = P;
    let scalar = e;
    while (scalar > 0n) {
      if (scalar & 1n) result = pointAdd(result, addend);
      addend = pointDouble(addend);
      scalar >>= 1n;
    }
    return result;
  }
  function encodePoint(P) {
    const zInv = modInv(P[2]);
    const x = mod(P[0] * zInv), y = mod(P[1] * zInv);
    const out = new Uint8Array(32);
    let v = y;
    for (let i = 0; i < 32; i++) { out[i] = Number(v & 0xffn); v >>= 8n; }
    if (x & 1n) out[31] |= 0x80;
    return out;
  }
  function decodePoint(bytes) {
    if (bytes.length !== 32) throw new TypeError('bad point length');
    const sign = (bytes[31] & 0x80) !== 0;
    const copy = Uint8Array.from(bytes);
    copy[31] &= 0x7f;
    let y = 0n;
    for (let i = 31; i >= 0; i--) y = (y << 8n) | BigInt(copy[i]);
    if (y >= Q) throw new TypeError('point y out of range');
    let x = xRecover(y);
    if (((x & 1n) !== 0n) !== sign) x = Q - x;
    return [x, y, 1n, mod(x * y)];
  }
  function pointsEqual(P, R) {
    return mod(P[0] * R[2] - R[0] * P[2]) === 0n &&
           mod(P[1] * R[2] - R[1] * P[2]) === 0n;
  }
  function hashToInt(bytes) {
    const h = sha512(bytes);
    let v = 0n;
    for (let i = 63; i >= 0; i--) v = (v << 8n) | BigInt(h[i]);
    return v;
  }
  function clampScalar(h) {
    let a = 1n << 254n;
    for (let i = 3; i < 254; i++) {
      if ((h[i >> 3] >> (i & 7)) & 1) a += 1n << BigInt(i);
    }
    return a;
  }
  /** seed: 32 random bytes. Returns {seed, publicKey} as Uint8Array. */
  function ed25519Keypair(seed) {
    const s = seed || randomBytes(32);
    if (s.length !== 32) throw new TypeError('ed25519 seed must be 32 bytes');
    const h = sha512(s);
    const publicKey = encodePoint(scalarMult(B_POINT, clampScalar(h)));
    return { seed: Uint8Array.from(s), publicKey };
  }
  function ed25519Sign(messageBytes, seed, publicKey) {
    const h = sha512(seed);
    const a = clampScalar(h);
    const prefix = h.slice(32);
    const rInput = new Uint8Array(32 + messageBytes.length);
    rInput.set(prefix); rInput.set(messageBytes, 32);
    const r = hashToInt(rInput) % L;
    const R = encodePoint(scalarMult(B_POINT, r));
    const kInput = new Uint8Array(64 + messageBytes.length);
    kInput.set(R); kInput.set(publicKey, 32); kInput.set(messageBytes, 64);
    const k = hashToInt(kInput) % L;
    let S = (r + k * a) % L;
    const sig = new Uint8Array(64);
    sig.set(R);
    for (let i = 0; i < 32; i++) { sig[32 + i] = Number(S & 0xffn); S >>= 8n; }
    return sig;
  }
  function ed25519Verify(signature, messageBytes, publicKey) {
    try {
      if (signature.length !== 64 || publicKey.length !== 32) return false;
      const Rbytes = signature.slice(0, 32);
      let S = 0n;
      for (let i = 63; i >= 32; i--) S = (S << 8n) | BigInt(signature[i]);
      if (S >= L) return false;
      const R = decodePoint(Rbytes);
      const A = decodePoint(publicKey);
      const kInput = new Uint8Array(64 + messageBytes.length);
      kInput.set(Rbytes); kInput.set(publicKey, 32); kInput.set(messageBytes, 64);
      const k = hashToInt(kInput) % L;
      return pointsEqual(scalarMult(B_POINT, S), pointAdd(R, scalarMult(A, k)));
    } catch {
      return false;
    }
  }

  const api = {
    utf8, bytesToHex, hexToBytes, bytesToBase64, base64ToBytes, randomBytes,
    sha256, sha256hex, hmacSha256, sha512,
    ed25519Keypair, ed25519Sign, ed25519Verify,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.Axiom0Crypto = api;
})(typeof window !== 'undefined' ? window : globalThis);
