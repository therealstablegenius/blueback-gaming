// Converts BodyParts3D 4.0 (PART-OF and IS-A trees, OBJ) into one compact .glb per
// body system plus a manifest of every named structure, for the Blueback
// Institute anatomy explorer.
//
//   node tools/anatomy/build.mjs <bp3d dir> <out dir>
//
// <bp3d dir> holds partof_*.txt / isa_*.txt and folders containing
// partof_BP3D_4.0_obj_99/ and isa_BP3D_4.0_obj_99/.
// Source: BodyParts3D, © The Database Center for Life Science, CC BY 4.0.
import fs from 'node:fs';
import path from 'node:path';
import { Document, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions';
import { weld, simplify, reorder, quantize, dedup, prune } from '@gltf-transform/functions';
import { MeshoptSimplifier, MeshoptEncoder } from 'meshoptimizer';
import { classify, SYSTEMS } from './classify.mjs';

const [src, out] = process.argv.slice(2);
if (!src || !out) { console.error('usage: build.mjs <bp3d dir> <out dir>'); process.exit(2); }
const RATIO = Number(process.env.ANATOMY_RATIO || 0.2);    // keep ~20% of triangles (the source is already reduced)
// Thin structures lose their shape fastest, so vessels and nerves keep more.
const RATIO_BY_SYSTEM = { arteries: 0.35, veins: 0.35, nerves: 0.35, skin: 0.3, muscles: 0.17 }; // muscles: 443 structures, kept under the 2 MB per-file budget
const ERROR = Number(process.env.ANATOMY_ERROR || 0.008);  // max error, as a fraction of each structure's size

const tsv = f => fs.readFileSync(path.join(src, f), 'utf8').replace(/^\uFEFF/, '').trim().split(/\r?\n/).slice(1).map(l => l.split('\t'));

// Ancestor names for every concept, from the PART-OF and IS-A inclusion lists.
const parents = new Map();
for (const list of ['partof_inclusion_relation_list.txt', 'isa_inclusion_relation_list.txt']) {
  if (!fs.existsSync(path.join(src, list))) continue;
  for (const [pid, pname, cid] of tsv(list)) {
    if (!parents.has(cid)) parents.set(cid, []);
    if (!parents.get(cid).some(p => p.id === pid)) parents.get(cid).push({ id: pid, name: pname });
  }
}
function ancestors(id, seen = new Set()) {
  const out = [];
  for (const p of parents.get(id) || []) {
    if (seen.has(p.id)) continue;
    seen.add(p.id);
    out.push(p.name, ...ancestors(p.id, seen));
  }
  return out;
}

// One OBJ = one element file. Header comments carry its concept and name.
function readObj(file) {
  const text = fs.readFileSync(file, 'utf8');
  const meta = {};
  const pos = [], idx = [];
  for (const line of text.split(/\r?\n/)) {
    if (line.startsWith('#')) {
      const m = line.match(/^#\s*([^:]+?)\s*:\s*(.+)$/);
      if (m) meta[m[1].toLowerCase()] = m[2].trim();
    } else if (line.startsWith('v ')) {
      const [, x, y, z] = line.split(/\s+/).map(Number);
      // BodyParts3D: millimetres, Z up, -Y toward the front. Explorer: metres, Y up, +Z toward the viewer.
      pos.push(x / 1000, z / 1000, -y / 1000);
    } else if (line.startsWith('f ')) {
      const vs = line.trim().split(/\s+/).slice(1).map(t => parseInt(t, 10) - 1);
      for (let i = 1; i + 1 < vs.length; i++) idx.push(vs[0], vs[i], vs[i + 1]);
    }
  }
  return { meta, pos: new Float32Array(pos), idx: new Uint32Array(idx) };
}

// Both trees ship their own OBJ folder (partof_BP3D_*, isa_BP3D_*). Many files
// are in both; each element file is read once, PART-OF copy first.
const objRoots = [];
for (const d of fs.readdirSync(src).map(d => path.join(src, d)).filter(d => fs.statSync(d).isDirectory())) {
  for (const sub of fs.readdirSync(d)) {
    if (/^(partof|isa)_BP3D/i.test(sub) && fs.statSync(path.join(d, sub)).isDirectory()) objRoots.push(path.join(d, sub));
  }
}
objRoots.sort((a, b) => /partof/i.test(path.basename(b)) - /partof/i.test(path.basename(a)));
if (!objRoots.length) objRoots.push(path.join(src, 'obj'));
const seenFiles = new Set();
const files = [];
for (const root of objRoots) {
  for (const f of fs.readdirSync(root).filter(f => f.endsWith('.obj')).sort()) {
    if (seenFiles.has(f)) continue;
    seenFiles.add(f);
    files.push(path.join(root, f));
  }
}
console.log(`Reading ${files.length} structures from ${objRoots.join(', ')}`);

await MeshoptSimplifier.ready;
await MeshoptEncoder.ready;
fs.mkdirSync(out, { recursive: true });

const docs = Object.fromEntries(SYSTEMS.map(s => {
  const doc = new Document();
  doc.createBuffer();
  const scene = doc.createScene(s.id);
  const material = doc.createMaterial(s.id).setBaseColorFactor([...s.color, 1]).setRoughnessFactor(0.55).setMetallicFactor(0);
  return [s.id, { doc, scene, material, count: 0 }];
}));

const parts = [];
const unclassified = [];
for (const f of files) {
  const { meta, pos, idx } = readObj(f);
  if (!pos.length || !idx.length) continue;
  const id = meta['file id'] || path.basename(f, '.obj');
  const name = meta['english name'] || id;
  const concept = meta['concept id'] || '';
  const within = ancestors(concept);
  const system = classify(name, within);
  if (system === 'organs' && !/\b(heart|lung|liver|kidney|stomach|intestin|colon|spleen|pancrea|bladder|esophag|oesophag|trachea|bronch|gall|eye|thyroid|laryn|brain|tongue|uterus|ovary|testis|prostate|rectum|duoden|jejun|ileum|cecum|caecum|appendix|pharyn|adrenal|ureter|urethra)/i.test(name)) unclassified.push(name);
  const d = docs[system];
  const buffer = d.doc.getRoot().listBuffers()[0];
  const prim = d.doc.createPrimitive()
    .setAttribute('POSITION', d.doc.createAccessor().setType('VEC3').setArray(pos).setBuffer(buffer))
    .setIndices(d.doc.createAccessor().setType('SCALAR').setArray(idx).setBuffer(buffer))
    .setMaterial(d.material);
  const mesh = d.doc.createMesh(id).addPrimitive(prim);
  d.scene.addChild(d.doc.createNode(id).setMesh(mesh));
  d.count++;
  const b = (meta['bounds(mm)'] || '').match(/-?[\d.]+/g)?.map(Number);
  const center = b && b.length === 6 ? [(b[0] + b[3]) / 2000, (b[2] + b[5]) / 2000, -(b[1] + b[4]) / 2000].map(v => +v.toFixed(4)) : null;
  parts.push({ id, name, concept, system, within: [...new Set(within)].slice(0, 6), center, volumeCm3: meta['volume(cm3)'] ? +(+meta['volume(cm3)']).toFixed(2) : null });
}

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
const manifestSystems = [];
for (const s of SYSTEMS) {
  const d = docs[s.id];
  if (!d.count) continue;
  const before = d.doc.getRoot().listMeshes().reduce((n, m) => n + m.listPrimitives().reduce((k, p) => k + (p.getIndices()?.getCount() || 0) / 3, 0), 0);
  await d.doc.transform(
    dedup(),
    weld(),                          // normals are computed in the browser, so vertices stay shared
    simplify({ simplifier: MeshoptSimplifier, ratio: RATIO_BY_SYSTEM[s.id] || RATIO, error: ERROR, lockBorder: false }),
    reorder({ encoder: MeshoptEncoder }),
    quantize(),
    prune(),
  );
  d.doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.FILTER });
  const file = `${s.id}.glb`;
  await io.write(path.join(out, file), d.doc);
  const tris = d.doc.getRoot().listMeshes().reduce((n, m) => n + m.listPrimitives().reduce((k, p) => k + (p.getIndices()?.getCount() || 0) / 3, 0), 0);
  const bytes = fs.statSync(path.join(out, file)).size;
  manifestSystems.push({ id: s.id, name: s.name, file, color: s.color, structures: d.count, triangles: Math.round(tris), bytes });
  console.log(`${s.name}: ${d.count} structures, ${Math.round(before)} -> ${Math.round(tris)} triangles, ${(bytes / 1048576).toFixed(2)} MB`);
}

parts.sort((a, b) => a.name.localeCompare(b.name));
fs.writeFileSync(path.join(out, 'manifest.json'), JSON.stringify({
  source: 'BodyParts3D 4.0 (PART-OF and IS-A trees, 99% reduction), further simplified for the web',
  credit: 'BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International',
  license: 'https://creativecommons.org/licenses/by/4.0/',
  builtAt: new Date().toISOString(),
  units: 'metres, Y up, +Z anterior',
  systems: manifestSystems,
  parts,
}) + '\n');
console.log(`Manifest: ${parts.length} structures. Organs group catch-all sample (check classification): ${unclassified.slice(0, 40).join('; ')}`);
