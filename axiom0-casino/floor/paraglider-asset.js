/**
 * SKY RUN — the procedural paraglider wing (Howard's ProceduralParagliderAsset spec).
 * A 38-cell elliptical ram-air wing: reflexed NACA-style airfoil, cells that balloon between the ribs, anhedral arc,
 * swept tips, a shark-nose intake on the lower surface, ripstop weave normal map and sheen on the cloth.
 * Dyneema A/B/C lines and red brake lines cascade from the ribs to the risers. The trailing edge pulls down with
 * the brakes (each side on its own), the leading edge twists with the speed bar, and the wing breathes in the air.
 *  Notes: the wing faces −z in its own space (forward); Sky Run turns it to face the rig's +z.
 *  The cloth's light-through (transmission) is left off: it renders the whole world a second time each frame.
 */
import * as THREE from './three.module.js';

const LIVERY = [0xf5b942, 0x1d3f8f, 0xf5f5f7]; // Blueback gold, blue and white cells

export class ProceduralParagliderAsset {
  constructor(options = {}) {
    this.span = options.span || 11.8; this.centerChord = options.chord || 2.65; this.cellCount = options.cells || 38;
    this.low = options.detail === 'low'; this.lineLength = options.lineLength || 7.2; this.archRadius = options.archRadius || 6.8;
    this.root = new THREE.Group(); this.canopyGroup = new THREE.Group(); this.linesGroup = new THREE.Group(); this.harnessGroup = new THREE.Group();
    this.root.add(this.canopyGroup, this.linesGroup, this.harnessGroup);
    this.wingGeometry = null; this.basePositions = null; this.t = 0;
    this._initMaterials(); this._buildCanopy(); this._buildLineCascade(); if (options.pod !== false) this._buildPodHarness();
  }
  _initMaterials() {
    const size = this.low ? 128 : 512, c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d');
    x.fillStyle = '#8080ff'; x.fillRect(0, 0, size, size); x.strokeStyle = '#9898ff'; x.lineWidth = 2;
    for (let i = 0; i <= size; i += 16) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, size); x.stroke(); x.beginPath(); x.moveTo(0, i); x.lineTo(size, i); x.stroke(); }
    const ripstop = new THREE.CanvasTexture(c); ripstop.wrapS = ripstop.wrapT = THREE.RepeatWrapping; ripstop.repeat.set(24, 8);
    this.canopyMaterial = new THREE.MeshPhysicalMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.38, metalness: 0.02, normalMap: ripstop, normalScale: new THREE.Vector2(0.35, 0.35), sheen: 0.65, sheenRoughness: 0.4, sheenColor: new THREE.Color(0xffaa77), side: THREE.DoubleSide });
    if (this.low) { this.canopyMaterial.dispose(); ripstop.dispose(); this.canopyMaterial = new THREE.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.48,metalness:.02,side:THREE.DoubleSide}); }
    this.lineMaterial = new THREE.LineBasicMaterial({ color: 0xd8e0e8, transparent: true, opacity: 0.78 });
    this.brakeLineMaterial = new THREE.LineBasicMaterial({ color: 0xff2a2a, transparent: true, opacity: 0.85 });
    this.carbonMaterial = new THREE.MeshStandardMaterial({ color: 0x16181d, roughness: 0.25, metalness: 0.6 });
  }
  /** Airfoil at chord station u (0 leading edge … 1 trailing edge), span station v (−1…1), with cell ballooning. */
  _sampleAirfoil(u, v, cellPhase) {
    const chord = this.centerChord * Math.sqrt(Math.max(0.04, 1 - (v * 0.96) ** 2)), x = (u - 0.25) * chord, t = 0.165;
    const yt = 5 * t * chord * (0.2969 * Math.sqrt(u) - 0.126 * u - 0.3516 * u * u + 0.2843 * u ** 3 - 0.1015 * u ** 4);
    const balloon = 1 + 0.28 * Math.abs(Math.sin(cellPhase * Math.PI)) * Math.sin(u * Math.PI);
    const yc = 0.045 * chord * Math.sin(u * Math.PI) - 0.012 * chord * u ** 3; // reflexed near the trailing edge
    return { upperY: yc + yt * balloon, lowerY: yc - yt * 0.45 * balloon, x, chord };
  }
  _arc(v) { const a = v * (this.span / (2 * this.archRadius)); return { x: Math.sin(a) * this.archRadius, drop: (Math.cos(a) - 1) * this.archRadius, sweep: Math.abs(v) ** 2.2 * 0.85 }; }
  _buildCanopy() {
    const spanSegments = this.cellCount * (this.low ? 2 : 4), chordSegments = this.low ? 14 : 28, positions = [], uvs = [], colors = [], indices = [], chordPos = [], spanPos = [];
    for (let surf = 0; surf < 2; surf++) {
      const upper = surf === 0, base = positions.length / 3;
      for (let i = 0; i <= spanSegments; i++) {
        const v = i / spanSegments * 2 - 1, cellPhase = i / spanSegments * this.cellCount, arc = this._arc(v), cell = Math.min(this.cellCount - 1, Math.floor(cellPhase));
        const col = new THREE.Color(LIVERY[Math.floor(cell / 2) % 3]); if (!upper) col.multiplyScalar(0.72);
        for (let j = 0; j <= chordSegments; j++) {
          let u = j / chordSegments; if (!upper && u < 0.08) u = 0.08; // the shark-nose intake: the lower skin starts behind the opening
          const f = this._sampleAirfoil(u, v, cellPhase);
          positions.push(arc.x, this.lineLength + arc.drop + (upper ? f.upperY : f.lowerY), f.x + arc.sweep);
          uvs.push(i / spanSegments, u); colors.push(col.r, col.g, col.b); chordPos.push(u); spanPos.push(v);
        }
      }
      const row = chordSegments + 1;
      for (let i = 0; i < spanSegments; i++) for (let j = 0; j < chordSegments; j++) {
        const a = base + i * row + j, b = base + (i + 1) * row + j, c = base + (i + 1) * row + j + 1, d = base + i * row + j + 1;
        if (upper) indices.push(a, d, b, b, d, c); else indices.push(a, b, d, b, c, d);
      }
    }
    const g = this.wingGeometry = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    g.setIndex(indices); g.computeVertexNormals(); g.computeBoundingSphere(); g.boundingSphere.radius += .55; g.attributes.position.setUsage(THREE.DynamicDrawUsage);
    this.basePositions = new Float32Array(positions); this.chordPos = new Float32Array(chordPos); this.spanPos = new Float32Array(spanPos);
    const m = new THREE.Mesh(g, this.canopyMaterial); m.castShadow = true; m.receiveShadow = true; this.canopyGroup.add(m); this.canopy = m;
  }
  _buildLineCascade() {
    const stations = [0.12, 0.36, 0.62, 0.98], ribs = 14, main = [], brake = [], anchors = [[],[]];
    for (const side of [-1, 1]) {
      const carabiner = new THREE.Vector3(side * 0.24, 0.45, 0);
      for (let r = 1; r <= ribs; r++) {
        const v = side * (r / (ribs + 0.5)), arc = this._arc(v);
        stations.forEach((u, k) => {
          const f = this._sampleAirfoil(u, v, 0), at = new THREE.Vector3(arc.x, this.lineLength + arc.drop + f.lowerY, f.x + arc.sweep);
          const mid = new THREE.Vector3().lerpVectors(carabiner, at, 0.62); mid.z += (u - 0.4) * 0.18; // the cascade splits about two-thirds of the way up
          const out = k === 3 ? brake : main; anchors[k === 3 ? 1 : 0].push({u,v,mid,at}); out.push(carabiner.x, carabiner.y, carabiner.z, mid.x, mid.y, mid.z, mid.x, mid.y, mid.z, at.x, at.y, at.z);
        });
      }
    }
    this.lineAnchors = [];
    for (const [i,[arr, mat]] of [[main,this.lineMaterial],[brake,this.brakeLineMaterial]].entries()) {
      const g = new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(arr,3).setUsage(THREE.DynamicDrawUsage));g.computeBoundingSphere();g.boundingSphere.radius+=.55;
      this.linesGroup.add(new THREE.LineSegments(g,mat));this.lineAnchors.push({geometry:g,anchors:anchors[i]});
    }
  }
  _buildPodHarness() {
    const pod = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 1.35, 12, 24), this.carbonMaterial); pod.geometry.rotateX(Math.PI * 0.44); pod.position.set(0, 0.05, 0.15);
    const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.14, 20, 20), new THREE.MeshPhysicalMaterial({ color: 0xffffff, clearcoat: 1, clearcoatRoughness: 0.08 })); helmet.position.set(0, 0.34, -0.42);
    this.harnessGroup.add(pod, helmet);
  }
  /** Brakes pull the trailing edge down (each side), the speed bar twists the leading edge down, and the wing breathes. */
  updateAeroelasticDeformation(leftBrake, rightBrake, speedbar, dynamicPressure, elapsed = 1/30, still = false) {
    if (!still) this.t += elapsed * 30;
    const phase = still ? 0 : Math.sin(dynamicPressure*.05+this.t*.07)*.008;
    const displacement=[0,0];
    const def = (u,v) => {
      const brakeDef = u > .72 ? (v < 0 ? leftBrake : rightBrake)*Math.min(1,Math.abs(v)*1.4)*(((u-.72)/.28)**1.6)*.42 : 0;
      displacement[0]=-brakeDef+(u<.35 ? -speedbar*(.35-u)*.25 : 0)+phase*(1-Math.abs(v));displacement[1]=-brakeDef*.35;return displacement;
    }; const pos = this.wingGeometry.attributes.position.array, base = this.basePositions;
    for (let i = 0, n = base.length / 3; i < n; i++) {
      const k = i * 3, u = this.chordPos[i], v = this.spanPos[i];
      const [dy,dz] = def(u,v);
      pos[k+1]=base[k+1]+dy;pos[k+2]=base[k+2]+dz;
    }
    // The visible line endpoints and their cascade junctions follow the same airfoil displacement.
    for(const {geometry,anchors} of this.lineAnchors){
      const p=geometry.attributes.position;
      anchors.forEach(({u,v,mid,at},i)=>{const [dy,dz]=def(u,v);const k=i*4;
        p.setXYZ(k+1,mid.x,mid.y+dy*.62,mid.z+dz*.62);p.setXYZ(k+2,mid.x,mid.y+dy*.62,mid.z+dz*.62);p.setXYZ(k+3,at.x,at.y+dy,at.z+dz);
      });p.needsUpdate=true;
    }
    this.wingGeometry.attributes.position.needsUpdate = true; this.wingGeometry.computeVertexNormals();
  }
}

/** Portable night-launch work lamp. Decorative, fixed to the selected launch field;
 * no collision, moving camera light, changes to sky, or shadow pass. */
export class LaunchWorkLight {
  constructor(scene) {
    this.group = new THREE.Group();
    this.group.name = 'Sky Run portable launch work lamp';
    const metal = new THREE.MeshStandardMaterial({ color: 0x586575, metalness: .55, roughness: .48 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(.34, .42, .10, 12), metal);
    base.position.y = .05;
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(.045, .06, 2.55, 10), metal);
    mast.position.y = 1.275;
    const lensMaterial = new THREE.MeshStandardMaterial({ color: 0xffeed5, emissive: 0xffeed5, emissiveIntensity: 0, roughness: .42 });
    const lens = new THREE.Mesh(new THREE.SphereGeometry(.13, 12, 8), lensMaterial);
    lens.position.y = 2.65;
    this.light = new THREE.PointLight(0xffeed5, 0, 22, 2);
    this.light.position.y = 2.65;
    this.light.castShadow = false;
    this.lensMaterial = lensMaterial;
    this.group.add(base, mast, lens, this.light);
    this.group.visible = false;
    this.placed = false;
    scene.add(this.group);
  }
  place(from) {
    // 4.8 m to the right and 3 m behind the original heading: clear of the initial running line.
    const s = Math.sin(from.hdg), c = Math.cos(from.hdg);
    this.group.position.x = from.x + 4.8*c - 3*s;
    this.group.position.z = from.z + 4.8*s + 3*c;
    this.placed = true;
  }
  update(daylight, phase, playerPosition, ground) {
    const night = 1 - THREE.MathUtils.smoothstep(daylight, .08, .4);
    const dx = playerPosition.x - this.group.position.x, dz = playerPosition.z - this.group.position.z;
    const active = this.placed && (phase === 'fly' || phase === 'paused') && night > 0 && dx*dx + dz*dz < 40*40;
    this.group.visible = active;
    this.light.intensity = active ? 190*night : 0;
    this.lensMaterial.emissiveIntensity = active ? 2*night : 0;
    if (active) this.group.position.y = ground(this.group.position.x, this.group.position.z);
  }
}
