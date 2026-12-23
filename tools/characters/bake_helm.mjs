// Bakes one Blueback base human, standing at River Run's wheel, into axiom0-casino/floor/river-captain.js: one small mesh, no skeleton, no textures.
// The body, clothes, skin and hair are the shared kit's own (truth-ave-humans.js + kc3d/humans.js); this only poses them and keeps the result.
// npm run build:casino && CHROMIUM_EXECUTABLE_PATH=… PLAYWRIGHT_MODULE=… node tools/characters/bake_helm.mjs
import { resolve } from 'node:path'; import { writeFile } from 'node:fs/promises';
import { localServer, openStore } from '../../local.mjs'; import { MachineCore } from '../../src/machine.ts';
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright'), s = localServer(new MachineCore(openStore()), { assetsDir: resolve('dist-casino') }); await new Promise((r) => s.listen(0, '127.0.0.1', r));
const at = 'http://127.0.0.1:' + s.address().port, b = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage(); p.on('pageerror', (e) => console.error(e.message)); p.on('console', (m) => /warn|error/.test(m.type()) && console.error(m.text().slice(0, 300)));
await p.goto(at + '/casino-floor/riverboat.html?quality=high');
const data = await p.evaluate(async () => {
  const THREE = await import('/casino-floor/three.module.js'), { buildHuman, RUNNERS } = await import('/casino-floor/truth-ave-humans.js'), V = (...a) => new THREE.Vector3(...a);
  // a person of 1.80 m on the helm deck: feet at y 0, the wheel's hub 0.98 up and 0.49 ahead (river-boat.js draws it there)
  const opts = { ...RUNNERS.marcus, extra: null, jacket: 0xb8792c, top: 0x23272f, legs: 0x35435c, shoes: 0xc9c7c0 }, man = buildHuman(opts); if (!await man.userData.humanReady) throw Error('no body'); const r = man.userData.rig, [R, L] = r.arms, [RL, LL] = r.legs;
  r.hips.position.y -= 0.045; r.hips.position.z -= 0.03; r.hips.rotation.set(0.05, -0.06, 0); r.spine.rotation.set(0.1, 0.02, 0.015); r.chestJ.rotation.set(0.07, 0.05, 0); r.neck.rotation.set(-0.08, 0.02, 0); r.head.rotation.set(-0.09, 0.04, -0.02);
  /** Two bones reach a point; pole: which way the middle joint points. */
  const reach = (a, m, end, goal, pole) => { man.updateMatrixWorld(true); const A = a.getWorldPosition(V()), M = m.getWorldPosition(V()), E = m.localToWorld(end.clone()), l1 = A.distanceTo(M), l2 = M.distanceTo(E), d = goal.clone().sub(A), D = Math.min(d.length(), (l1 + l2) * 0.995), dir = d.normalize(), c = (l1 * l1 + D * D - l2 * l2) / (2 * l1 * D), up = pole.clone().addScaledVector(dir, -pole.dot(dir)).normalize(), K = A.clone().addScaledVector(dir, l1 * c).addScaledVector(up, l1 * Math.sqrt(Math.max(0, 1 - c * c))), G = A.clone().addScaledVector(dir, D);
    const aim = (j, from, to) => { const q = new THREE.Quaternion().setFromUnitVectors(from.normalize(), to.normalize()), w = j.getWorldQuaternion(new THREE.Quaternion()), pw = j.parent.getWorldQuaternion(new THREE.Quaternion()); j.quaternion.copy(pw.invert().multiply(q).multiply(w)); man.updateMatrixWorld(true); };
    aim(a, M.clone().sub(A), K.clone().sub(A)); const M2 = m.getWorldPosition(V()); aim(m, m.localToWorld(end.clone()).sub(M2), G.clone().sub(M2)); };
  const hub = V(0, 0.98, 0.49), rim = (t) => V(Math.cos(t) * 0.2, Math.sin(t) * 0.172, Math.sin(t) * 0.1).add(hub);
  for (const [arm, t, i] of [[L, 0.35, 1], [R, Math.PI - 0.5, 0]]) { const hand = r.hands[i], g = rim(t); g.x += Math.sign(g.x) * 0.03; const palm = hand.position.clone(); palm.y -= 0.075; reach(arm.sh, arm.elbow, palm, g, V(Math.sign(g.x) * 0.75, -1, -0.35)); hand.rotation.set(-0.25, 0, 0); }
  for (const [leg, x, z] of [[LL, 0.15, 0.1], [RL, -0.17, -0.09]]) { const ankle = leg.ankle.position.clone(), y = leg.ankle.getWorldPosition(V()).y; reach(leg.hip, leg.knee, ankle, V(x, 0.119, z), V(Math.sign(x) * 0.25, 0, 1)); const w = leg.knee.getWorldQuaternion(new THREE.Quaternion()).invert(); leg.ankle.quaternion.copy(w.multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), Math.sign(x) * 0.22))); }
  man.updateMatrixWorld(true);
  const pixels = async (name) => { const i = new Image(); i.src = `/casino-floor/kc3d/human_${name}.webp`; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d'); g.drawImage(i, 0, 0); const d = g.getImageData(0, 0, c.width, c.height); return (u, v) => { const x = Math.min(c.width - 1, (u % 1 + 1) % 1 * c.width | 0), y = Math.min(c.height - 1, (1 - (v % 1 + 1) % 1) * c.height | 0), o = (y * c.width + x) * 4; return [0, 1, 2].map((k) => { const n = d.data[o + k] / 255; return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4; }); }; }, skin = await pixels('skin_male'), eye = await pixels('eye');
  const sway = { hips: 0.12, spine: 0.45, chest: 1, neck: 1, head: 1, jaw: 1, eyeL: 1, eyeR: 1, upperArm: 0.72, foreArm: 0.2, hand: 0 }, turn = { neck: 0.45, head: 1, jaw: 1, eyeL: 1, eyeR: 1 }, out = [];
  let minY = 9; for (const lod of [1, 2]) { const P = [], N = [], C = [], W = [], I = [];
    man.traverse((m) => { if (!m.isSkinnedMesh || !m.name.endsWith('_' + lod)) return; const part = m.name.split('_')[1], g = m.geometry, base = P.length / 3, a = g.attributes, n = a.position.count, v = V(), q = V(), info = a.aInfo, col = m.material.color, names = m.skeleton.bones.map((x) => x.name), rows = m.skeleton.bones.map((x, i) => new THREE.Matrix4().multiplyMatrices(x.matrixWorld, m.skeleton.boneInverses[i])); m.skeleton.update();
      for (let i = 0; i < n; i++) { m.getVertexPosition(i, v); q.set(0, 0, 0); const n0 = V().fromBufferAttribute(a.normal, i); let sw = 0, tn = 0; for (let k = 0; k < 4; k++) { const b = a.skinIndex.getComponent(i, k), w = a.skinWeight.getComponent(i, k); if (!w) continue; q.addScaledVector(n0.clone().transformDirection(rows[b]), w); const id = names[b] === undefined ? '' : (Object.entries({ hips: r.hips, spine: r.spine, chest: r.chestJ, neck: r.neck, head: r.head, upperArmR: R.sh, upperArmL: L.sh, foreArmR: R.elbow, foreArmL: L.elbow }).find(([, j]) => j === m.skeleton.bones[b])?.[0] ?? names[b]).replace(/[LR]$/, (c) => /^eye/.test(names[b]) ? c : ''); sw += w * (sway[id] ?? 0); tn += w * (turn[id] ?? 0); }
        q.normalize(); minY = Math.min(minY, v.y); P.push(v.x, v.y, v.z); N.push(q.x, q.y, q.z); W.push(sw, tn); const ao = info ? info.getX(i) : 1, uv = [a.uv.getX(i), a.uv.getY(i)], c = part === 'skin' ? skin(...uv).map((s, k) => s * [col.r, col.g, col.b][k] * (0.1 + 0.9 * ao ** [0.75, 1.1, 1.2][k])) : part === 'eyes' ? eye(...uv) : [col.r, col.g, col.b].map((s) => s * (part === 'hair' ? ao * 0.9 : (0.1 + 0.9 * ao) * 0.9)); C.push(...c); }
      const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { if (part === 'hair' && (info.getW(ix[i]) + info.getW(ix[i + 1]) + info.getW(ix[i + 2])) / 3 > 0.45) continue; I.push(base + ix[i], base + ix[i + 1], base + ix[i + 2]); } });
    out.push({ P, N, C, W, I }); }
  return { out, minY }; });
await b.close(); s.close();
const pack = ({ P, N, C, W, I }) => { const n = P.length / 3, used = new Map(), order = []; for (const i of I) if (!used.has(i)) { used.set(i, order.length); order.push(i); } const v = Buffer.alloc(order.length * 14), x = Buffer.alloc(I.length * 2); order.forEach((i, o) => { for (let k = 0; k < 3; k++) { v.writeInt16LE(Math.round((P[i * 3 + k] - (k === 1 ? data.minY : 0)) * 12000), o * 14 + k * 2); v.writeInt8(Math.round(N[i * 3 + k] * 127), o * 14 + 6 + k); v.writeUInt8(Math.round(Math.sqrt(Math.min(1, Math.max(0, C[i * 3 + k]))) * 255), o * 14 + 9 + k); } for (let k = 0; k < 2; k++) v.writeUInt8(Math.round(Math.min(1, W[i * 2 + k]) * 255), o * 14 + 12 + k); }); I.forEach((i, k) => x.writeUInt16LE(used.get(i), k * 2)); return { vertices: order.length, triangles: I.length / 3, all: n, v: v.toString('base64'), i: x.toString('base64') }; };
const [near, far] = data.out.map(pack), out = resolve('axiom0-casino/floor/river-captain.js'); console.log('sole at', data.minY, near.vertices, near.triangles, far.vertices, far.triangles);
if (process.env.NEAR) await writeFile(process.env.NEAR, JSON.stringify(near));
await writeFile(out, `/**
 * RIVER RUN CAPTAIN — the person at the wheel. Baked by tools/characters/bake_helm.mjs from Blueback's own base human "marcus"
 * (sources and licences: docs/graphics-asset-licenses.md), so it is one mesh of ${far.triangles} triangles with no skeleton and no download of its own.
 * ${far.vertices} vertices of 14 bytes: position (int16 / 12000 m), normal (int8), colour (square root, uint8), how much the body leans and the head turns (uint8).
 */
const V = '${far.v}';
const I = '${far.i}';
const bytes = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer;
/** Plain arrays; river-look.js makes the mesh. */
export function captain() {
  const v = new DataView(bytes(V)), n = v.byteLength / 14, position = new Float32Array(n * 3), normal = new Float32Array(n * 3), color = new Float32Array(n * 3), lean = new Float32Array(n * 2), index = new Uint16Array(bytes(I));
  for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) { position[i * 3 + k] = v.getInt16(i * 14 + k * 2, true) / 12000; normal[i * 3 + k] = v.getInt8(i * 14 + 6 + k) / 127; color[i * 3 + k] = (v.getUint8(i * 14 + 9 + k) / 255) ** 2; } for (let k = 0; k < 2; k++) lean[i * 2 + k] = v.getUint8(i * 14 + 12 + k) / 255; }
  return { position, normal, color, lean, index };
}
`);
