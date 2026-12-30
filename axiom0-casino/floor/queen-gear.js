/**
 * Arrion's arsenal: Howard's HeroineGearArsenal (2026-12-22) on her sockets. Twin pistols with a slide that kicks back and a
 * muzzle flash, a compound bow whose string and arrow follow the draw, and the wing that opens from the pack on her back.
 */
import * as THREE from './three.module.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z);
export class QueenGear {
  constructor(rig, { low = false } = {}) {
    this.rig = rig; const S = (color, roughness, metalness, more = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...more }); this.m = { gun: S(0x33373e, 0.28, 0.8), grip: S(0x16181a, 0.65, 0.15), carbon: S(0x1b1e22, 0.32, 0.25), gold: S(0xe2ab3c, 0.28, 0.8), cloth: S(0x6b2a86, 0.55, 0.05, { side: THREE.DoubleSide }), trim: S(0xe2ab3c, 0.5, 0.2, { side: THREE.DoubleSide }) };
    this.guns = [this.pistol(), this.pistol()]; rig.sockets.leftHand.add(this.guns[0].root); rig.sockets.rightHand.add(this.guns[1].root); this.bow = this.makeBow(); rig.sockets.leftHand.add(this.bow.root); this.wing = this.makeWing(low); rig.sockets.backPack.add(this.wing.root); this.open = 0; this.t = 0;
  }
  mesh(p, g, m, x, y, z) { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; p.add(o); return o; }
  pistol() {
    const root = new THREE.Group(), g = new THREE.Group(); root.add(g); root.rotation.x = Math.PI / 2; this.mesh(g, new THREE.BoxGeometry(0.028, 0.095, 0.04), this.m.grip, 0, -0.04, -0.015).rotation.x = 0.22; this.mesh(g, new THREE.BoxGeometry(0.03, 0.022, 0.165), this.m.grip, 0, 0.008, 0.045); const slide = this.mesh(g, new THREE.BoxGeometry(0.029, 0.028, 0.168), this.m.gun, 0, 0.027, 0.045); this.mesh(slide, new THREE.BoxGeometry(0.031, 0.006, 0.11), this.m.gold, 0, 0.002, 0.01); const barrel = this.mesh(g, new THREE.CylinderGeometry(0.007, 0.007, 0.175, 12), this.m.gold, 0, 0.026, 0.048); barrel.rotation.x = Math.PI / 2;
    const flash = this.mesh(g, new THREE.ConeGeometry(0.05, 0.2, 8), new THREE.MeshBasicMaterial({ color: 0xffc766, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }), 0, 0.026, 0.23); flash.rotation.x = Math.PI / 2; flash.castShadow = false; return { root, slide, flash, kick: 0 };
  }
  fire(hand) { const g = this.guns[hand]; g.kick = 1; g.flash.material.opacity = 0.95; }
  makeBow() {
    const root = new THREE.Group(); root.rotation.x = Math.PI / 2; const curve = new THREE.CatmullRomCurve3([V(0, -0.58, -0.14), V(0, -0.25, 0.04), V(0, 0, 0.07), V(0, 0.25, 0.04), V(0, 0.58, -0.14)]); this.mesh(root, new THREE.TubeGeometry(curve, 32, 0.014, 8), this.m.carbon, 0, 0, 0); for (const y of [0.58, -0.58]) this.mesh(root, new THREE.CylinderGeometry(0.036, 0.036, 0.012, 16).rotateZ(Math.PI / 2), this.m.gold, 0, y, -0.14);
    const string = new THREE.Line(new THREE.BufferGeometry().setFromPoints([V(0, 0.58, -0.15), V(0, 0, -0.15), V(0, -0.58, -0.15)]), new THREE.LineBasicMaterial({ color: 0xe6ebf2 })); string.frustumCulled = false; const arrow = new THREE.Group(); this.mesh(arrow, new THREE.CylinderGeometry(0.005, 0.005, 0.72, 6), this.m.carbon, 0, 0.02, 0.21).rotation.x = Math.PI / 2; this.mesh(arrow, new THREE.ConeGeometry(0.016, 0.05, 4), this.m.gold, 0, 0.02, 0.59).rotation.x = Math.PI / 2; root.add(string, arrow); root.visible = false; return { root, string, arrow };
  }
  draw(k) { const p = this.bow.string.geometry.attributes.position; p.setXYZ(1, 0, 0.02, -0.15 - k * 0.42); p.needsUpdate = true; this.bow.arrow.position.z = -k * 0.42; this.bow.arrow.visible = k > 0.02; }
  /** A small arched wing on lines from the shoulders. */
  makeWing(low) {
    const root = new THREE.Group(), pivot = new THREE.Group();
    pivot.position.set(0, 0.14, 0); root.add(pivot);
    const span = 4.6, chord = 1.35, nx = low ? 20 : 44, nz = 6;
    const top = (x) => 2.7 - (x / (span / 2)) ** 2 * 0.72;
    const surface = (x, z) => top(x) + Math.cos(z / chord * Math.PI) * 0.13 + Math.abs(Math.sin(x * 5.4)) * 0.035;
    const g = new THREE.PlaneGeometry(span, chord, nx, nz);
    g.rotateX(-Math.PI / 2);
    const p = g.attributes.position, idx = g.index;
    for (let i = 0; i < p.count; i++) p.setY(i, surface(p.getX(i), p.getZ(i)));
    g.computeVertexNormals();
    // The trailing row is the gold fabric itself, not another sheet that
    // can intersect the canopy or hang unsupported beyond its edge.
    const band = nx * 6;
    g.clearGroups();
    g.addGroup(0, idx.count - band, 0);
    g.addGroup(idx.count - band, band, 1);
    this.mesh(pivot, g, [this.m.cloth, this.m.trim], 0, 0, 0);

    // Intersect the actual tessellated canopy once at construction. Analytic
    // arch height alone misses the camber/ripples, and differs at each LOD.
    // All queries are in pivot-local space; the existing animation moves
    // the fabric and both line ends together without per-frame raycasts.
    const ray = new THREE.Ray(V(0, 4, 0), V(0, -1, 0));
    const a = V(), b = V(), c = V(), hit = V();
    const contact = (x, z) => {
      ray.origin.set(x, 4, z);
      for (let i = 0; i < idx.count; i += 3) {
        a.fromBufferAttribute(p, idx.getX(i));
        b.fromBufferAttribute(p, idx.getX(i + 1));
        c.fromBufferAttribute(p, idx.getX(i + 2));
        if (ray.intersectTriangle(a, b, c, false, hit)) return hit.y;
      }
      return surface(x, z);
    };
    const pts = [];
    for (const x of [-1.9, -1.2, -0.5, 0.5, 1.2, 1.9]) {
      for (const z of [0.4, -0.4]) pts.push(V(x < 0 ? -0.16 : 0.16, 0, 0), V(x, contact(x, z), z));
    }
    const lines = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0xd8dee9, transparent: true, opacity: 0.75 }));
    lines.frustumCulled = false; pivot.add(lines); pivot.visible = false;
    return { root, pivot };
  }
  /** s: { aim, bow, draw, glide, speed }. */
  update(dt, s) {
    this.t += dt; for (const g of this.guns) { if (g.kick > 0) { g.kick = Math.max(0, g.kick - dt * 14); g.slide.position.z = 0.045 - Math.sin(g.kick * Math.PI) * 0.032; g.flash.material.opacity = Math.max(0, g.kick - 0.35); } g.root.visible = !s.bow && s.aim; } this.bow.root.visible = !!s.bow; this.draw(s.bow ? s.draw || 0 : 0);
    this.open += ((s.glide ? 1 : 0) - this.open) * Math.min(1, dt * 8); const w = this.wing.pivot; w.visible = this.open > 0.02; w.scale.setScalar(Math.max(0.001, this.open)); w.rotation.z = Math.sin(this.t * 2.2) * 0.04; w.rotation.x = -0.08 - Math.min(0.18, (s.speed || 0) * 0.008);
  }
}
