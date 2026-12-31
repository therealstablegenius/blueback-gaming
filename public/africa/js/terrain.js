// [BUILD-COMPLETED: dedicated module split from the Africa monolith
//  (2026-12-30) so script-src 'self' authorizes it — the page CSP
//  stays strict, no inline scripts anywhere. Howard's code and data
//  are preserved verbatim inside; only import/export glue is new.]
import * as THREE from 'https://esm.sh/three@0.170.0';
import RAPIER from 'https://esm.sh/@dimforge/rapier3d-compat@0.17.3';


// =========================================================================
// 5. TERRAIN & DYNAMIC HEIGHTFIELD COLLIDER STREAMER
// =========================================================================
function buildFallbackSavannaTerrain(scene) {
  const size = 2400;
  const segs = 140;
  const geom = new THREE.PlaneGeometry(size, size, segs, segs);
  geom.rotateX(-Math.PI / 2);
  const pos = geom.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const cGrass = new THREE.Color(0x6b7c3c);
  const cSand = new THREE.Color(0xb89758);
  const cRock = new THREE.Color(0x6e6459);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const h =
      Math.sin(x * 0.008) * Math.cos(z * 0.008) * 9.5 +
      Math.sin(x * 0.025 + z * 0.018) * 2.2 +
      Math.max(0, (Math.hypot(x, z) - 320) * 0.06);
    pos.setY(i, h);
    const c = h > 14 ? cRock : h > 2.5 ? cGrass : cSand;
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }
  geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geom.computeVertexNormals();
  const mesh = new THREE.Mesh(geom, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 }));
  mesh.receiveShadow = true;
  const trunkGeom = new THREE.CylinderGeometry(0.25, 0.4, 4.2, 7);
  const canopyGeom = new THREE.CylinderGeometry(3.8, 1.8, 1.1, 10);
  const acaciaGroup = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4a3728 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x4b632a });
  for (let i = 0; i < 140; i++) {
    const angle = Math.random() * Math.PI * 2;
    const r = 28 + Math.random() * 550;
    const tx = Math.cos(angle) * r;
    const tz = Math.sin(angle) * r;
    const ty =
      Math.sin(tx * 0.008) * Math.cos(tz * 0.008) * 9.5 +
      Math.sin(tx * 0.025 + tz * 0.018) * 2.2 +
      Math.max(0, (Math.hypot(tx, tz) - 320) * 0.06);
    const t = new THREE.Mesh(trunkGeom, trunkMat);
    t.position.set(tx, ty + 2.1, tz);
    const l = new THREE.Mesh(canopyGeom, leafMat);
    l.position.set(tx, ty + 4.4, tz);
    acaciaGroup.add(t, l);
  }
  const group = new THREE.Group();
  group.add(mesh, acaciaGroup);
  scene.add(group);
  return group;
}

class TileHeightfieldStreamer {
  constructor({ physicsWorld, terrainGroup, chunkSize = 240, segments = 60 }) {
    this.world = physicsWorld;
    this.terrainGroup = terrainGroup;
    this.chunkSize = chunkSize;
    this.segments = segments;
    this.cellSize = chunkSize / segments;
    this.collider = null;
    this.lastCX = Infinity;
    this.lastCZ = Infinity;
    this.lastY = 0;
    this._ray = new THREE.Raycaster();
    this._down = new THREE.Vector3(0, -1, 0);
  }

  update(pos, force = false) {
    const cx = Math.floor(pos.x / (this.chunkSize * 0.4));
    const cz = Math.floor(pos.z / (this.chunkSize * 0.4));
    if (!force && cx === this.lastCX && cz === this.lastCZ) return;
    const centerX = cx * (this.chunkSize * 0.4);
    const centerZ = cz * (this.chunkSize * 0.4);
    const rows = this.segments + 1;
    const cols = this.segments + 1;
    const heights = new Float32Array(rows * cols);
    const half = this.chunkSize * 0.5;
    let hitsCount = 0;
    for (let col = 0; col < cols; col++) {
      const x = centerX - half + col * this.cellSize;
      for (let row = 0; row < rows; row++) {
        const z = centerZ - half + row * this.cellSize;
        this._ray.set(new THREE.Vector3(x, 4000, z), this._down);
        const hits = this._ray.intersectObject(this.terrainGroup, true);
        if (hits.length > 0) {
          this.lastY = hits[0].point.y;
          hitsCount++;
        }
        heights[col * rows + row] = this.lastY;
      }
    }
    if (hitsCount < rows) return;
    if (this.collider) this.world.removeCollider(this.collider, true);
    this.collider = this.world.createCollider(
      RAPIER.ColliderDesc.heightfield(
        this.segments,
        this.segments,
        heights,
        new RAPIER.Vector3(this.chunkSize, 1, this.chunkSize)
      ).setTranslation(centerX, 0, centerZ).setFriction(0.95)
    );
    this.lastCX = cx;
    this.lastCZ = cz;
  }
}

export { buildFallbackSavannaTerrain, TileHeightfieldStreamer };

// [BUILD-COMPLETED: per-module load breadcrumb]
if (window.__bootMark) window.__bootMark('module loaded: terrain.js');
