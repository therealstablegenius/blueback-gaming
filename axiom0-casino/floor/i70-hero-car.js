// I-70 hero vehicle. Original procedural mesh, metre scale, +Z forward.
// Only presentation: the highway still owns its original drive/collision state.
// No texture fetches, transparency pass, per-frame mesh allocations or random draws.
import * as THREE from './three.module.js';

// A swept, closed eight-sided cross-section with bevels and smooth normals.
// Cross-sections run rear to front; corners share vertices along the sweep.
function loft(sections) {
  const positions = [], indices = [], N = 8;
  for (let i = 0; i < sections.length; i++) {
    const [z, w, low, high, shoulder = 0.86] = sections[i];
    const e = Math.min(0.11, (high - low) * 0.28);
    const ring = [[-w * .76, low], [-w * .98, low + e], [-w, high - e], [-w * shoulder, high],
      [w * shoulder, high], [w, high - e], [w * .98, low + e], [w * .76, low]];
    for (const [x, y] of ring) positions.push(x, y, z);
    if (i) for (let j = 0; j < N; j++) {
      const a = (i - 1) * N + j, b = i * N + j;
      const an = (i - 1) * N + (j + 1) % N, bn = i * N + (j + 1) % N;
      indices.push(a, b, bn, a, bn, an);
    }
  }
  const last = (sections.length - 1) * N;
  for (let j = 1; j < N - 1; j++) indices.push(0, j, j + 1, last, last + j + 1, last + j);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices); geo.computeVertexNormals(); return geo;
}

// Batch rigid details of the same material; only positions/normals are needed.
function batch(parts) {
  const positions = [], normals = [];
  for (const geo of parts) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    positions.push(...g.attributes.position.array); normals.push(...g.attributes.normal.array);
    if (g !== geo) g.dispose();
    geo.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3)); return out;
}
const boxAt = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
const material = (color, roughness, metalness = 0, extra = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });

export function makeHighwayHeroCar(color, night = false, low = false) {
  const root = new THREE.Group(); root.name = 'I70HeroCar';
  const paint = material(color, .32, .28), glass = material(0x25333e, .23, .08),
    trim = material(0x191d22, .73, .05), alloy = material(0x8d9399, .37, .5),
    rubber = material(0x17181a, .9), tail = material(0x721c20, .34, 0, { emissive: 0xff2632, emissiveIntensity: night ? 1.15 : .38 }),
    head = material(0xefe9dd, .27, .02, { emissive: 0xffeed0, emissiveIntensity: night ? 1.8 : .35 });
  const add = (geo, mat, parent = root) => { const mesh = new THREE.Mesh(geo, mat); parent.add(mesh); return mesh; };
  // Rounded bumper ends, rear haunches, wheel-clearance scallops, long hood.
  add(loft([
    [-2.30,.80,.40,.79],[-2.19,.91,.33,.87],[-1.78,.95,.34,.94],
    [-1.46,.96,.65,.99],[-1.12,.95,.35,.94],[-.55,.90,.31,.91],
    [.45,.89,.31,.87],[1.11,.95,.34,.85],[1.45,.96,.64,.84],
    [1.79,.94,.34,.80],[2.17,.89,.34,.74],[2.30,.78,.42,.67]
  ]), paint);
  // Sloped rear and forward glazing, not a black rectangular cabin.
  add(loft([
    [-1.59,.71,.85,.88],[-1.27,.76,.86,1.09,.78],[-.70,.78,.87,1.42,.76],
    [-.36,.78,.87,1.46,.76],[.16,.76,.86,1.45,.75],[.83,.71,.84,.91,.82]
  ]), glass);
  add(loft([
    [-.91,.55,1.31,1.34],[-.70,.59,1.41,1.46],[-.36,.60,1.44,1.50],
    [.16,.57,1.43,1.49],[.33,.55,1.32,1.35]
  ]), paint);
  add(batch([
    boxAt(1.49,.20,.055,0,.66,-2.31), boxAt(1.48,.16,.10,0,.38,-2.29),
    boxAt(1.43,.17,.075,0,.56,2.30), boxAt(1.57,.06,.21,0,.27,2.24),
    boxAt(.11,.055,1.58,-.88,.36,-.05), boxAt(.11,.055,1.58,.88,.36,-.05)
  ]), trim);
  add(batch([-1,1].map(s => boxAt(.52,.10,.035,s*.46,.71,-2.333))), tail);
  add(batch([-1,1].map(s => boxAt(.42,.105,.035,s*.56,.61,2.331))), head);
  add(batch([
    boxAt(.29,.14,.025,0,.54,-2.338),
    ...[-1,1].map(s=>new THREE.CylinderGeometry(.064,.064,.13,12).rotateX(Math.PI/2).translate(s*.63,.32,-2.26))
  ]), alloy);
  const tireGeo = low ? new THREE.CylinderGeometry(.38,.38,.30,14).rotateZ(Math.PI/2) : new THREE.LatheGeometry([[.23,-.13],[.31,-.15],[.365,-.12],[.38,-.075],[.38,.075],[.365,.12],[.31,.15],[.23,.13],[.23,-.13]].map(p=>new THREE.Vector2(...p)), 18).rotateZ(Math.PI/2);
  const rimParts = [];
  // Simpler alloy discs on low-tier/mobile; the body silhouette and lighting stay intact.
  // Full tier: visible five-spoke alloy wheels with a recessed centre and raised rim lip.
  if (low) rimParts.push(new THREE.CylinderGeometry(.23,.23,.308,12).rotateZ(Math.PI/2));
  else for (const s of [-1,1]) {
    rimParts.push(new THREE.LatheGeometry([[.21,s*.105],[.235,s*.12],[.235,s*.14],[.209,s*.14]].map(p=>new THREE.Vector2(...p)),18).rotateZ(Math.PI/2));
    rimParts.push(new THREE.CylinderGeometry(.067,.067,.035,12).rotateZ(Math.PI/2).translate(s*.119,0,0));
    for(let i=0;i<5;i++){
      const angle=i*Math.PI*2/5;
      rimParts.push(new THREE.BoxGeometry(.026,.16,.047).translate(s*.122,.13,0).rotateX(angle));
    }
  }
  const rimGeo = batch(rimParts);
  // Four repeated assemblies are two draw calls (one per material), not eight.
  // The four scratch transforms are created once and reused for wheel animation.
  const tires = new THREE.InstancedMesh(tireGeo,rubber,4);
  const rims = new THREE.InstancedMesh(rimGeo,alloy,4);
  root.add(tires,rims);
  const wheels = [];
  for (const x of [-.94,.94]) for(const z of [-1.45,1.45]){
    const pivot = new THREE.Object3D(); pivot.position.set(x,.38,z); pivot.updateMatrix();
    const i=wheels.length; tires.setMatrixAt(i,pivot.matrix); rims.setMatrixAt(i,pivot.matrix); wheels.push(pivot);
  }
  for (const m of [tires,rims]) { m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.instanceMatrix.needsUpdate=true; m.computeBoundingSphere(); }
  root.userData.visualQuality = low ? 'low' : 'full';
  root.userData.visualWheels = wheels;
  root.userData.visualWheelBatches = [tires,rims];
  root.userData.disposeVisual = () => {
    const geos = new Set(), mats = new Set();
    root.traverse(o=>{if(o.isMesh){geos.add(o.geometry);mats.add(o.material);if(o.isInstancedMesh)o.dispose();}});
    for(const g of geos)g.dispose(); for(const m of mats)m.dispose();
  };
  return root;
}

// Display-only rotation: never changes acceleration, grip, braking or wheel radius in physics.
export function rollHighwayHeroWheels(car, metres) {
  if (!car.userData.visualWheels || metres === 0) return;
  const [tires,rims] = car.userData.visualWheelBatches;
  for (let i=0;i<car.userData.visualWheels.length;i++) {
    const wheel=car.userData.visualWheels[i];
    wheel.rotation.x = (wheel.rotation.x + metres/.38) % (Math.PI*2); wheel.updateMatrix();
    tires.setMatrixAt(i,wheel.matrix); rims.setMatrixAt(i,wheel.matrix);
  }
  tires.instanceMatrix.needsUpdate=true; rims.instanceMatrix.needsUpdate=true;
}
