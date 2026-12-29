// Scoped read-only integrity gate for Godot 4.3 unencrypted standalone PCK v2 exports.
// Original parser; layout reference: https://github.com/godotengine/godot/blob/4.3-stable/core/io/file_access_pack.cpp
// Embedded MD5 is checked for corruption only, not authenticity.
export function inspectPack(bytes, digest) {
  if (!(bytes instanceof Uint8Array)) throw new Error("Expected Uint8Array");
  if (bytes.length < 100) throw new Error("Truncated header");
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const u32 = at => view.getUint32(at, true);
  const u64 = at => {
    const n = view.getBigUint64(at, true);
    if (n > BigInt(Number.MAX_SAFE_INTEGER)) throw new Error("Unsafe 64-bit length");
    return Number(n);
  };
  const hex = data => Array.from(data, v => v.toString(16).padStart(2, "0")).join("");
  const ascii = data => {
    if (data.some(v => v > 127)) throw new Error("Non-ASCII path/remap not supported by this scoped checker");
    return Array.from(data, v => String.fromCharCode(v)).join("");
  };
  if (u32(0) !== 0x43504447 || u32(4) !== 2) throw new Error("Not Godot PCK v2");
  if (u32(8) !== 4 || u32(12) !== 3 || u32(20) !== 0) throw new Error("Expected unencrypted standalone Godot 4.3 pack");
  const fileBase = u64(24), count = u32(96);
  if (fileBase < 100 || fileBase > bytes.length || count > Math.floor((fileBase - 100) / 40)) throw new Error("Invalid file directory bounds");
  let pos = 100;
  const entries = [], seen = new Set(), ranges = [];
  for (let i = 0; i < count; i++) {
    if (pos + 4 > fileBase) throw new Error("Missing directory entry");
    const pathLen = u32(pos);
    pos += 4;
    if (pathLen < 1 || pos + pathLen + 36 > fileBase) throw new Error("Invalid path or directory length");
    const path = ascii(bytes.subarray(pos, pos + pathLen)).replace(/\0+$/, "");
    pos += pathLen;
    if (!path.startsWith("res://") || path.includes("\0") || path.includes("\\") || path.slice(6).split("/").some(v => !v || v === "." || v === "..") || seen.has(path)) throw new Error("Invalid or duplicate entry: " + path);
    seen.add(path);
    const relative = u64(pos), size = u64(pos + 8), expected = hex(bytes.subarray(pos + 16, pos + 32)), flags = u32(pos + 32);
    pos += 36;
    if (flags !== 0 || relative > bytes.length - fileBase || size > bytes.length - fileBase - relative) throw new Error("Unsupported flags or invalid range: " + path);
    const start = fileBase + relative;
    const actual = digest(bytes.subarray(start, start + size));
    if (actual !== expected) throw new Error("MD5 mismatch: " + path);
    ranges.push({start, end: start + size, path});
    entries.push({path, start, size, md5: expected});
  }
  ranges.sort((a, b) => a.start - b.start);
  for (let i = 1; i < ranges.length; i++) if (ranges[i].start < ranges[i - 1].end) throw new Error("Overlapping payload: " + ranges[i].path);
  const remaps = entries.filter(e => e.path.endsWith(".remap")).map(e => {
    const target = ascii(bytes.subarray(e.start, e.start + e.size)).match(/^\s*path\s*=\s*"([^"]+)"\s*$/m)?.[1];
    if (!target || !seen.has(target)) throw new Error("Unresolved remap: " + e.path);
    return {path: e.path, target};
  });
  return {version: "4.3." + u32(16), format: 2, packBytes: bytes.length, fileBase, directoryEnd: pos, payloadBytes: entries.reduce((a, e) => a + e.size, 0), entries, remaps};
}
