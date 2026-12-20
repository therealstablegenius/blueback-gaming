/**
 * Optional Truth Ave V2 appearance upgrade. Nothing here owns gameplay,
 * colliders, hit targets, world timing, network, audio, or animation state.
 * Install complete visual replacements only, otherwise retain the originals.
 */
import * as THREE from './three.module.js';
import { landmarkFit } from './oracle-visual-fit.js';

const ROOT = '/media/truth-ave-v2/';
const MODEL_LIMITS = Object.freeze({ maxTriangles: 100000, maxMeshes: 40 });
const materialCache = new Map();
const textureLoader = new THREE.TextureLoader();

function assetUrl(name) {
  if (!/^[a-zA-Z0-9_.-]+$/.test(name) || name.includes('..')) throw new Error('Invalid asset name');
  return ROOT + name;
}
async function getHeadData() {
  const response = await fetch(assetUrl('howard-head.json'));
  if (!response.ok) throw new Error('Howard head unavailable');
  const data = await response.json();
  if (!Array.isArray(data.parts) || data.parts.length !== 2 || data.parts.filter(p => p.face).length !== 1) throw new Error('Invalid head parts');
  for (const p of data.parts) {
    const n = p.positions?.length / 3;
    if (!Number.isInteger(n) || n < 3 || n > 20000 || p.normals?.length !== n * 3 || p.uv?.length !== n * 2 ||
        !Array.isArray(p.indices) || !p.indices.length || p.indices.length % 3 ||
        !p.indices.every(i => Number.isInteger(i) && i >= 0 && i < n) ||
        ![p.positions,p.normals,p.uv,p.color].every(a => Array.isArray(a) && a.every(Number.isFinite)) ||
        !Number.isFinite(p.roughness)) throw new Error('Invalid head geometry');
  }
  return data;
}
function texture(name, srgb = false, repeat = false) {
  const key = name + '/' + srgb + '/' + repeat;
  if (materialCache.has(key)) return materialCache.get(key);
  const pending = textureLoader.loadAsync(assetUrl(name)).then(t => {
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 2); }
    t.anisotropy = 2;
    t.needsUpdate = true;
    return t;
  }).catch(error => { materialCache.delete(key); throw error; });
  materialCache.set(key, pending);
  return pending;
}
async function applyPBR(targets, id) {
  if (!targets?.length || targets.some(m => !m?.isMeshStandardMaterial)) return false;
  // Load all maps first: no half-installed materials.
  const [map, normalMap, orm] = await Promise.all([
    texture(id + '-basecolor.jpg', true, true),
    texture(id + '-normal.png', false, true),
    texture(id + '-orm.png', false, true),
  ]);
  for (const material of targets) {
    material.map = map; material.normalMap = normalMap;
    material.roughnessMap = material.metalnessMap = orm;
    material.color.setHex(0xffffff); material.normalScale.set(.55, .55);
    material.roughness = 1; material.metalness = 1;
    material.needsUpdate = true;
  }
  return true;
}
async function installHoward(target) {
  if (!target?.headPivot || !target?.fallbackHead?.length) return false;
  const [data, face] = await Promise.all([getHeadData(), texture('howard-face.jpg', true)]);
  face.flipY = false; face.needsUpdate = true;
  const detailed = new THREE.Group(); detailed.name = 'Truth Ave Howard head';
  for (const p of data.parts) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p.positions, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(p.normals, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(p.uv, 2));
    g.setIndex(p.indices); g.computeBoundingBox(); g.computeBoundingSphere();
    const material = new THREE.MeshStandardMaterial({
      map: p.face ? face : null,
      color: p.face ? new THREE.Color(0xffffff) : new THREE.Color().setRGB(...p.color),
      roughness: p.roughness, metalness: 0,
    });
    detailed.add(new THREE.Mesh(g, material));
  }
  // All resources have resolved. Attach to the *existing* animated head pivot;
  // the old head remains in the scene, hidden, so IK, speech, and gestures are intact.
  target.headPivot.add(detailed);
  target.fallbackHead.forEach(o => { o.visible = false; });
  return true;
}

function visualBounds(root) {
  const bounds = new THREE.Box3().setFromObject(root);
  const size = bounds.getSize(new THREE.Vector3());
  if (bounds.isEmpty() || ![size.x,size.y,size.z].every(s => Number.isFinite(s) && s > 0)) throw new Error('Invalid model dimensions');
  let triangles = 0, meshes = 0, mapped = 0;
  root.traverse(o => { if (!o.isMesh) return;
    meshes++;
    triangles += (o.geometry.index?.count ?? o.geometry.attributes.position?.count ?? 0) / 3;
    const materials = Array.isArray(o.material) ? o.material : [o.material];
    mapped += materials.filter(m => m?.map && m?.normalMap && m?.roughnessMap).length;
  });
  if (!meshes || meshes > MODEL_LIMITS.maxMeshes || triangles > MODEL_LIMITS.maxTriangles || !mapped) throw new Error('Model incomplete or exceeds visual budget');
  return { bounds, size };
}
function fitModel(scene, root, {x,z,radius,height,uniform = false}) {
  const {bounds,size} = visualBounds(root);
  const center = bounds.getCenter(new THREE.Vector3());
  const container = new THREE.Group();
  container.position.set(x,0,z);
  container.scale.set(...landmarkFit(size,radius,height,uniform));
  root.position.x -= center.x; root.position.y -= bounds.min.y; root.position.z -= center.z;
  container.add(root); scene.add(container);
  return container;
}
async function replaceTower(loader, world, x,z,name,height,uniform) {
  const tower = world.towers.find(t => t.x === x && t.z === z);
  if (!tower?.group || !Number.isFinite(tower.r)) return false;
  const gltf = await loader.loadAsync(assetUrl(name + '.gltf'));
  fitModel(world.world, gltf.scene, {x,z,radius:tower.r*.88,height,uniform});
  // Commit only after complete successful load, validation and placement.
  // Original towers and obstacle radii are not removed or mutated.
  tower.group.visible = false;
  return true;
}
async function installSkyline(loader, world) {
  const gltf = await loader.loadAsync(assetUrl('skyline_sculpture_original.gltf'));
  // Visual-only diorama annex beyond the existing walking boundary (r=120).
  // This cannot block a portal or a data-disk path. No collider or hit target.
  const x=111,z=-96,radius=12,height=16;
  if (Math.hypot(x,z)-radius <= 120) throw new Error('Skyline encroaches on playable terrain');
  const group = fitModel(world.world,gltf.scene,{x,z,radius,height,uniform:true});
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(radius,radius,.8,12),
    new THREE.MeshStandardMaterial({color:0x302b29,roughness:.83,metalness:.05}));
  plinth.position.set(x,-.4,z);
  world.world.add(plinth);
  return group;
}
async function attempt(id, fn) {
  try { return {id, loaded: !!(await fn())}; }
  catch (error) { console.warn('[Oracle visuals] retained fallback:', id, error?.message); return {id,loaded:false}; }
}
export async function upgradeOracleVisuals({world,sanctum,LOW=false}) {
  // Sequential bounded work avoids startup pressure on phones and never blocks
  // the main render loop. Each independent upgrade can fail safely.
  const t=sanctum?.howard?.visualTargets;
  const result=[];
  result.push(await attempt('Howard head',()=>installHoward(t)));
  result.push(await attempt('Tailored wool',()=>applyPBR(t?.suit,'charcoal_wool')));
  result.push(await attempt('Walnut console',()=>applyPBR(sanctum?.visualTargets?.walnut,'warm_wood')));
  let loader;
  try { const {GLTFLoader}=await import('./oracle-gltf.js'); loader=new GLTFLoader(); }
  catch (error) { console.warn('[Oracle visuals] landmark loader unavailable',error?.message); return result; }
  result.push(await attempt('KCMO City Hall',()=>replaceTower(loader,world,23.5,-20,'kcmo_city_hall',44,false)));
  result.push(await attempt("Ruby Jean's Juicery",()=>replaceTower(loader,world,54,25,'ruby_jeans_juicery',14,true)));
  // The distant sculpture is deliberately omitted on the low tier; its geometry
  // does not improve a close-up mobile session enough to justify the draw calls.
  if (!LOW) result.push(await attempt('KC skyline sculpture',()=>installSkyline(loader,world)));
  return result;
}
