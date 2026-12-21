// npm run build:assets -- [--in assets/photoreal/models] [--out dist-assets] [--no-lod] [--no-ktx2]
// Dedup/prune/weld -> LODs (meshopt simplifier) -> KTX2 textures (needs KTX-Software `ktx` >= 4.3)
// -> meshopt compression. Source files are never modified.
import { spawnSync } from 'node:child_process';
import { mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, relative, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, meshopt, prune, simplify, textureCompress, weld } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';

export const LODS = [{ level: 0, ratio: 1 }, { level: 1, ratio: 0.5, error: 0.005 }, { level: 2, ratio: 0.2, error: 0.02 }];

export function ktxAvailable() {
  const r = spawnSync('ktx', ['--version'], { encoding: 'utf8' });
  return !r.error && r.status === 0;
}

async function ktx2Transforms() {
  const { toktx, Mode } = await import('@gltf-transform/cli');
  const { default: sharp } = await import('sharp');
  // UASTC keeps normal/packed data accurate; ETC1S is much smaller for colour.
  return [
    // `ktx create` cannot read WebP, which most committed textures use.
    textureCompress({ encoder: sharp, targetFormat: 'png', formats: /webp/ }),
    toktx({ mode: Mode.UASTC, encoder: sharp, slots: /^(normal|occlusion|metallicRoughness)/, level: 2, rdo: true, zstd: 18 }),
    toktx({ mode: Mode.ETC1S, encoder: sharp, slots: /^(baseColor|emissive)/, quality: 192 }),
  ];
}

function glbs(path) {
  if (statSync(path).isFile()) return [path];
  return readdirSync(path, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name)).flatMap((e) =>
    e.isDirectory() ? glbs(join(path, e.name)) : /\.(glb|gltf)$/i.test(e.name) ? [join(path, e.name)] : []);
}

const triangles = (doc) => doc.getRoot().listMeshes().flatMap((m) => m.listPrimitives())
  .filter((p) => p.getMode() === 4)
  .reduce((n, p) => n + (p.getIndices() || p.getAttribute('POSITION')).getCount() / 3, 0);

export async function buildAssets({ input = 'assets/photoreal/models', output = 'dist-assets', lod = true, ktx2 = true, log = console.log } = {}) {
  input = resolve(input); output = resolve(output);
  if (output === input || output.startsWith(input + sep)) throw new Error('--out must not be inside --in');
  await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
  if (ktx2 && !ktxAvailable()) {
    log('KTX2 skipped: `ktx` not found (install KTX-Software 4.3+ from github.com/KhronosGroup/KTX-Software). Textures kept as authored.');
    ktx2 = false;
  }
  const root = statSync(input).isFile() ? dirname(input) : input;
  const manifest = [];
  for (const file of glbs(input)) {
    const rel = relative(root, file).replace(/\.(glb|gltf)$/i, '');
    // Hand-authored _lodN files already are a LOD set: compress them, do not simplify again.
    const authored = /_lod\d+$/.test(rel);
    for (const { level, ratio, error } of authored || !lod ? [LODS[0]] : LODS) {
      const doc = await io.read(file);
      const transforms = [dedup(), prune({ keepLeaves: true, keepAttributes: true }), weld()];
      if (ratio < 1) transforms.push(simplify({ simplifier: MeshoptSimplifier, ratio, error }));
      if (ktx2) transforms.push(...await ktx2Transforms());
      transforms.push(meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
      await doc.transform(...transforms);
      const name = authored || !lod ? rel + '.glb' : `${rel}_lod${level}.glb`;
      const out = join(output, name);
      mkdirSync(dirname(out), { recursive: true });
      await io.write(out, doc);
      const entry = { source: basename(file), file: name.split(sep).join('/'), lod: authored || !lod ? null : level, triangles: Math.round(triangles(doc)), bytes: statSync(out).size, sourceBytes: statSync(file).size, ktx2 };
      manifest.push(entry);
      log(`${entry.file}  ${entry.triangles} tris  ${entry.sourceBytes} -> ${entry.bytes} B`);
    }
  }
  mkdirSync(output, { recursive: true });
  writeFileSync(join(output, 'manifest.json'), JSON.stringify(manifest, null, 1) + '\n');
  return manifest;
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const args = process.argv.slice(2), value = (flag) => { const i = args.indexOf(flag); return i < 0 ? undefined : args[i + 1]; };
  const built = await buildAssets({ input: value('--in'), output: value('--out'), lod: !args.includes('--no-lod'), ktx2: !args.includes('--no-ktx2') });
  console.log(`build:assets wrote ${built.length} files`);
}
