/**
 * AXIOM asset build: source GLB -> one GLB per quality tier.
 *   geometry: weld + (optional) simplify + EXT_meshopt_compression
 *   textures: KTX2 / Basis Universal, encoded per role so data maps are never treated as colour
 * Outputs are content-addressed in dist/assets, with dist/assets/manifest.json describing every variant.
 * Usage: node tools/build-assets.mjs [--only id,id]
 */
import { readFile, writeFile, mkdir, mkdtemp, rm, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { dirname, join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { Document, NodeIO, getBounds, ImageUtils, Logger } from '@gltf-transform/core';
import { ALL_EXTENSIONS, KHRTextureBasisu, EXTMeshoptCompression, EXTTextureWebP } from '@gltf-transform/extensions';
import { dedup, prune, weld, simplify, reorder, quantize, listTextureSlots } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import { TIERS } from '../src/quality.js';

const run = promisify(execFile);
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const repo = resolve(root, '../..');
const KTX = process.env.KTX_BIN || join(root, '.tools/ktx/bin/ktx');
const out = join(root, 'dist/assets');

/** Colour maps carry sRGB; everything else is linear data. */
export function textureRole(slots) {
  if (slots.some((s) => /normal/i.test(s))) return 'normal';
  if (slots.some((s) => /baseColor|emissive|diffuse|sheenColor|specularColor/i.test(s))) return 'color';
  return 'data';
}
/** Round down to a multiple of 4: KHR_texture_basisu requires block-aligned sizes. */
export const blockAlign = (n) => Math.max(4, Math.floor(n / 4) * 4);

export function fitSize(w, h, max) {
  const k = Math.min(1, max / Math.max(w, h));
  return [blockAlign(Math.round(w * k)), blockAlign(Math.round(h * k))];
}

async function encodeTexture(bytes, role, max, codec, tmp) {
  const meta = await sharp(bytes).metadata();
  const [w, h] = fitSize(meta.width, meta.height, max);
  const png = join(tmp, 'in.png'), ktx = join(tmp, 'out.ktx2');
  await sharp(bytes).resize(w, h, { fit: 'fill', kernel: 'lanczos3' }).ensureAlpha().toColourspace('srgb').png({ compressionLevel: 1 }).toFile(png);
  const srgb = role === 'color';
  const args = ['create', '--format', srgb ? 'R8G8B8A8_SRGB' : 'R8G8B8A8_UNORM', '--assign-tf', srgb ? 'srgb' : 'linear', '--assign-primaries', srgb ? 'bt709' : 'none', '--generate-mipmap'];
  // ETC1S is small but blocky, so it is only ever used for colour. Normals and ORM always get UASTC.
  if (srgb && codec === 'etc1s') args.push('--encode', 'basis-lz', '--clevel', '2', '--qlevel', '170');
  else args.push('--encode', 'uastc', '--uastc-quality', '2', '--uastc-rdo', '--uastc-rdo-l', role === 'normal' ? '0.4' : '0.75', '--uastc-rdo-m', '--zstd', '18');
  args.push(png, ktx);
  await run(KTX, args);
  await run(KTX, ['validate', '--gltf-basisu', ktx]);
  return { bytes: await readFile(ktx), w, h };
}

const triangles = (doc) => doc.getRoot().listMeshes().flatMap((m) => m.listPrimitives())
  .reduce((n, p) => n + (p.getIndices() ? p.getIndices().getCount() : p.getAttribute('POSITION').getCount()) / 3, 0);
const mip = 4 / 3;

/** Wraps a loose basecolor/normal/ORM set as a 1 m plane, so materials use the same path as models. */
async function materialDocument(dir, id) {
  const doc = new Document(), buf = doc.createBuffer(), acc = (type, arr) => doc.createAccessor().setType(type).setArray(arr).setBuffer(buf);
  const tex = async (n) => doc.createTexture(n).setImage(await readFile(join(dir, n + '.webp'))).setMimeType('image/webp');
  const orm = await tex('orm');
  const mat = doc.createMaterial(id).setBaseColorTexture(await tex('basecolor')).setNormalTexture(await tex('normal')).setMetallicRoughnessTexture(orm).setOcclusionTexture(orm);
  const prim = doc.createPrimitive().setMaterial(mat).setIndices(acc('SCALAR', new Uint16Array([0, 1, 2, 0, 2, 3])))
    .setAttribute('POSITION', acc('VEC3', new Float32Array([0, 0, 0, 0, 0, 1, 1, 0, 1, 1, 0, 0]))).setAttribute('NORMAL', acc('VEC3', new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0]))).setAttribute('TEXCOORD_0', acc('VEC2', new Float32Array([0, 0, 0, 1, 1, 1, 1, 0])));
  doc.createExtension(EXTTextureWebP).setRequired(true);
  doc.createScene().addChild(doc.createNode(id).setMesh(doc.createMesh(id).addPrimitive(prim))); return doc;
}

async function main() {
  if (!existsSync(KTX)) throw Error('KTX encoder missing. Run: npm run setup');
  await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);
  const quiet = new Logger(Logger.Verbosity.ERROR);
  const io = new NodeIO().setLogger(quiet).registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
  const config = JSON.parse(await readFile(join(root, 'assets.config.json'), 'utf8'));
  const only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1].split(',') : null;
  if (!only) await rm(out, { recursive: true, force: true });
  await mkdir(out, { recursive: true });
  const manifest = { version: 1, assets: {} };
  for (const a of config.assets) {
    if (only && !only.includes(a.id)) continue;
    const src = join(repo, a.src || a.material), entry = { source: a.src || a.material, variants: {} };
    entry.sourceBytes = a.src ? (await stat(src)).size : (await Promise.all(['basecolor', 'normal', 'orm'].map((n) => stat(join(src, n + '.webp'))))).reduce((n, x) => n + x.size, 0);
    const cache = new Map();
    for (const tier of config.tiers) {
      const doc = a.src ? await io.read(src) : await materialDocument(src, a.id), spec = TIERS[tier].assets, tmp = await mkdtemp(join(tmpdir(), 'axiom-'));
      doc.setLogger(quiet);
      const before = triangles(doc);
      await doc.transform(dedup(), prune({ keepAttributes: false, keepExtras: true }), weld());
      const ratio = a.simplify === false ? 1 : spec.meshRatio;
      if (ratio < 1 && before > 200) await doc.transform(simplify({ simplifier: MeshoptSimplifier, ratio, error: a.simplifyError ?? 0.004 }));
      let gpu = 0, rgba = 0; const textures = [];
      for (const t of doc.getRoot().listTextures()) {
        const slots = listTextureSlots(t), role = textureRole(slots), max = Math.min(a.maxSize ?? Infinity, role === 'color' ? spec.colorSize : spec.dataSize);
        const key = createHash('sha1').update(t.getImage()).update(`${role}:${max}:${spec.colorCodec}`).digest('hex');
        if (!cache.has(key)) {
          const file = join(root, '.tools/cache', key + '.ktx2');
          if (!existsSync(file)) { const r = await encodeTexture(t.getImage(), role, max, spec.colorCodec, tmp); await mkdir(dirname(file), { recursive: true }); await writeFile(file, r.bytes); }
          const bytes = await readFile(file); cache.set(key, { bytes, w: bytes.readUInt32LE(20), h: bytes.readUInt32LE(24) }); // size from the KTX2 header
        }
        const r = cache.get(key), orig = ImageUtils.getSize(t.getImage(), t.getMimeType());
        t.setImage(r.bytes).setMimeType('image/ktx2').setURI('');
        gpu += r.w * r.h * mip; // BC7 / ASTC 4x4 / ETC2-RGBA: one byte per pixel
        rgba += orig[0] * orig[1] * 4 * mip;
        textures.push({ role, size: [r.w, r.h], bytes: r.bytes.length });
      }
      for (const e of doc.getRoot().listExtensionsUsed()) if (e.extensionName === EXTTextureWebP.EXTENSION_NAME) e.dispose();
      if (textures.length) doc.createExtension(KHRTextureBasisu).setRequired(true);
      await doc.transform(reorder({ encoder: MeshoptEncoder, target: 'size' }), quantize({ quantizePosition: 14, quantizeNormal: 10, quantizeTexcoord: 14 }));
      doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.FILTER });
      const glb = await io.writeBinary(doc), sha = createHash('sha256').update(glb).digest('hex');
      const file = `${a.id}.${tier}.${sha.slice(0, 10)}.glb`;
      await writeFile(join(out, file), glb);
      const scene = doc.getRoot().getDefaultScene() || doc.getRoot().listScenes()[0];
      entry.bounds ??= getBounds(scene);
      entry.sourceTriangles ??= before; entry.sourceTextureGpuBytes ??= Math.round(rgba);
      entry.variants[tier] = { file, bytes: glb.length, sha256: sha, triangles: triangles(doc), textureGpuBytes: Math.round(gpu), textures };
      await rm(tmp, { recursive: true, force: true });
      console.log(`${a.id.padEnd(26)} ${tier.padEnd(6)} ${(glb.length / 1024).toFixed(0).padStart(6)} KB  tris ${before} -> ${triangles(doc)}  texture memory ${(rgba / 1048576).toFixed(1)} -> ${(gpu / 1048576).toFixed(1)} MB`);
    }
    manifest.assets[a.id] = entry;
  }
  await writeFile(join(out, 'manifest.json'), JSON.stringify(manifest, null, 1));
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
