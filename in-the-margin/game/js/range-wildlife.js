// ============================================================================
// IN THE MARGIN — range-wildlife.js (Howard-supplied module).
// Integrated AS SOURCE TEXT from vendor/MandingoWildlifeSystem.js: 24 instanced Crowned Eagles soaring on thermals with shader wing-flap, 36 Klipspringer antelope that bound away uphill within 38 m.
// STATUS: integrated, NOT run-tested — pending Howard run approval for his
// supplied code. Statically syntax-checked only. See BUILD-REPORT.md.
// ============================================================================
// MandingoWildlifeSystem.js
import * as THREE from './three.module.js';

// Original low-poly, metric approximation. A klipspringer stands about
// 0.50 m at the shoulder and has very small hoof tips (San Diego Zoo).
// General anatomy reference only; no image, mesh or texture was copied.
const HOOF_HEIGHT = 0.034;
const HIP_X = 0.103, HIP_Z = 0.214;
const UP = new THREE.Vector3(0, 1, 0);

// Bake the static animal silhouette into a single vertex-colored PBR mesh.
// Dynamic legs and hoof tips are three separate instanced batches.
function klipspringerBody() {
  const parts = [];
  const ellipsoid = (x, y, z, rx, ry, rz, color, rot = 0, detail = 8) => {
    const g = new THREE.SphereGeometry(1, detail, 5);
    g.scale(rx, ry, rz);
    g.rotateX(rot);
    g.translate(x, y, z);
    parts.push([g, color]);
  };
  ellipsoid(0, .385, -.02, .144, .119, .304, 0x867454); // torso: shoulder crest .504 m
  ellipsoid(0, .382, -.205, .119, .115, .126, 0x776545);
  ellipsoid(0, .463, .206, .094, .141, .090, 0x988363, -.42); // rising neck
  ellipsoid(0, .575, .303, .081, .090, .117, 0xa18a67);
  ellipsoid(0, .541, .393, .057, .052, .060, 0x68563f);
  ellipsoid(0, .545, .441, .036, .024, .021, 0x35312b);
  ellipsoid(0, .391, -.325, .026, .041, .047, 0x645239, .4); // short tail
  for (const side of [-1, 1]) {
    ellipsoid(side * .066, .651, .260, .038, .065, .025, 0x988361);
    ellipsoid(side * .067, .651, .276, .024, .047, .011, 0x5a473a);
    ellipsoid(side * .074, .593, .35, .012, .013, .013, 0x262320, 0, 6);
    ellipsoid(side * .071, .563, .374, .008, .019, .012, 0x514031, 0, 6);
  }
  const positions = [], normals = [], colors = [];
  for (const [part, color] of parts) {
    const g = part.toNonIndexed(), p = g.attributes.position, n = g.attributes.normal;
    const c = new THREE.Color(color);
    for (let i = 0; i < p.count; i++) {
      positions.push(p.getX(i), p.getY(i), p.getZ(i));
      normals.push(n.getX(i), n.getY(i), n.getZ(i));
      colors.push(c.r, c.g, c.b);
    }
    g.dispose(); part.dispose();
  }
  const body = new THREE.BufferGeometry();
  body.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  body.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  body.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  body.computeBoundingSphere();
  return body;
}

export class MandingoWildlifeSystem {
  constructor(scene, terrainField) {
    this.scene = scene;
    this.terrain = terrainField;

    this._initEagles();
    this._initKlipspringers();
  }

  _initEagles() {
    this.eagleCount = 24;
    // Swept-wing raptor silhouette geometry
    const wingShape = new THREE.Shape();
    wingShape.moveTo(0, 0.3);
    wingShape.lineTo(1.8, 0.1);
    wingShape.lineTo(2.2, -0.35);
    wingShape.lineTo(0.4, -0.25);
    wingShape.lineTo(0, -0.6);
    wingShape.lineTo(-0.4, -0.25);
    wingShape.lineTo(-2.2, -0.35);
    wingShape.lineTo(-1.8, 0.1);
    wingShape.closePath();

    const geo = new THREE.ShapeGeometry(wingShape);
    geo.rotateX(-Math.PI / 2);

    const mat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 } },
      side: THREE.DoubleSide,
      vertexShader: `
        uniform float uTime;
        void main() {
          vec3 pos = position;
          float span = abs(pos.x);
          // Articulated wing flap driven by instance phase
          float flap = sin(uTime * 5.5 + instanceMatrix[3][0] * 0.05) * 0.38 * span;
          pos.y += flap;
          gl_Position = projectionMatrix * viewMatrix * instanceMatrix * vec4(pos, 1.0);
        }
      `,
      fragmentShader: `
        void main() {
          gl_FragColor = vec4(0.16, 0.12, 0.09, 1.0); // Dark crowned eagle plumage
        }
      `
    });
    this.eagleMat = mat;
    this.eagleMesh = new THREE.InstancedMesh(geo, mat, this.eagleCount);

    this.eagles = [];
    for (let i = 0; i < this.eagleCount; i++) {
      this.eagles.push({
        centerX: (Math.sin(i * 19.3) * 0.5) * 900,
        centerZ: (Math.cos(i * 13.7) * 0.5) * 2600,
        radius: 45 + (i % 5) * 18,
        altitude: 340 + (i % 7) * 48,
        speed: 0.28 + (i % 4) * 0.06,
        phase: i * 1.1
      });
    }
    this.scene.add(this.eagleMesh);
  }

  _initKlipspringers() {
    this.herdCount = 36;
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0 });
    this.herdMesh = new THREE.InstancedMesh(klipspringerBody(), mat, this.herdCount);
    const legMat = new THREE.MeshStandardMaterial({ color: 0x817054, roughness: 0.88, metalness: 0 });
    const hoofMat = new THREE.MeshStandardMaterial({ color: 0x353331, roughness: 0.76, metalness: 0 });
    this.upperLegMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(.027,.021,1,6,1), legMat, this.herdCount * 4);
    this.lowerLegMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(.019,.012,1,6,1), legMat, this.herdCount * 4);
    this.hoofMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(.011,.012,HOOF_HEIGHT,8,1), hoofMat, this.herdCount * 4);
    this.herdBatches = [this.herdMesh, this.upperLegMesh, this.lowerLegMesh, this.hoofMesh];
    for (const mesh of this.herdBatches) {
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      // Herd ranges far across the mountain; static instance bounds would
      // become stale after fleeing. Four small batches remain bounded in cost.
      mesh.frustumCulled = false;
      this.scene.add(mesh);
    }
    this.rig = { dummy: new THREE.Object3D(), hip: new THREE.Vector3(),
      knee: new THREE.Vector3(), ankle: new THREE.Vector3(), dir: new THREE.Vector3(),
      root: new THREE.Vector3(), forward: new THREE.Vector3(), lateral: new THREE.Vector3(), normal: new THREE.Vector3(), basis: new THREE.Matrix4(), rotation: new THREE.Quaternion(), sole: new Float64Array(4),
      px: new Float64Array(4), pz: new Float64Array(4) };

    this.herd = [];
    for (let i = 0; i < this.herdCount; i++) {
      const x = Math.sin(i * 31.7) * 450;
      const z = Math.cos(i * 23.1) * 1400;
      this.herd.push({
        x,
        z,
        vx: 0,
        vz: 0,
        yaw: i * 0.8,
        hopPhase: i * 1.7
      });
    }
  }

  _segment(mesh, slot, a, b) {
    const {dummy, dir} = this.rig;
    dir.subVectors(a,b);
    const length = Math.max(.001, dir.length());
    dummy.position.copy(a).lerp(b,.5);
    dummy.quaternion.setFromUnitVectors(UP,dir.normalize());
    dummy.scale.set(1,length,1);
    dummy.updateMatrix();
    mesh.setMatrixAt(slot,dummy.matrix);
  }

  _poseHerd(i, k, groundY, hopY) {
    const {dummy, hip, knee, ankle, root, forward, lateral, normal, basis, rotation, sole, px, pz} = this.rig;
    const sin = Math.sin(k.yaw), cos = Math.cos(k.yaw);
    // Sample each hoof on the same height field as the drawn ground.
    // Preserve the old simulated trajectory and hop; only articulation changes.
    for (let j=0;j<4;j++) {
      const x = j%2===0 ? -HIP_X : HIP_X, z = j<2 ? HIP_Z : -HIP_Z;
      px[j] = k.x + x*cos + z*sin;
      pz[j] = k.z - x*sin + z*cos;
      sole[j] = this.terrain.sample(px[j],pz[j]);
    }
    // Align the torso to the terrain plane inferred from all four soles,
    // preserving heading. This avoids metre-long stretched legs on steep rock.
    const dz=((sole[0]+sole[1])-(sole[2]+sole[3]))/(4*HIP_Z);
    const dx=((sole[1]+sole[3])-(sole[0]+sole[2]))/(4*HIP_X);
    forward.set(sin,dz,cos).normalize();
    lateral.set(cos,dx,-sin).normalize();
    normal.crossVectors(forward,lateral).normalize();
    lateral.crossVectors(normal,forward).normalize();
    basis.makeBasis(lateral,normal,forward);
    rotation.setFromRotationMatrix(basis);
    root.set(k.x,groundY+hopY,k.z);
    dummy.position.copy(root);
    dummy.quaternion.copy(rotation);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    this.herdMesh.setMatrixAt(i,dummy.matrix);
    for(let j=0;j<4;j++) {
      const slot=i*4+j, fore=j<2;
      hip.set(j%2===0?-HIP_X:HIP_X,fore?.39:.37,fore?HIP_Z:-HIP_Z).applyQuaternion(rotation).add(root);
      ankle.set(px[j],sole[j]+hopY+HOOF_HEIGHT,pz[j]);
      // A small backward fore-knee / forward hind-hock silhouette; not a
      // skeletal dynamics solver. Connect both ends, never float the hoof.
      knee.copy(hip).lerp(ankle,.54);
      const bend=fore?-.032:.045;
      knee.x+=sin*bend; knee.z+=cos*bend;
      this._segment(this.upperLegMesh,slot,hip,knee);
      this._segment(this.lowerLegMesh,slot,knee,ankle);
      dummy.position.set(px[j],sole[j]+hopY+HOOF_HEIGHT/2,pz[j]);
      dummy.rotation.set(0,k.yaw,0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      this.hoofMesh.setMatrixAt(slot,dummy.matrix);
    }
  }

  update(dt, elapsed, playerPos) {
    // 1. Update Soaring Crowned Eagles
    this.eagleMat.uniforms.uTime.value = elapsed;
    const dummy = new THREE.Object3D();

    for (let i = 0; i < this.eagleCount; i++) {
      const e = this.eagles[i];
      const angle = elapsed * e.speed + e.phase;
      const x = e.centerX + Math.cos(angle) * e.radius;
      const z = e.centerZ + Math.sin(angle) * e.radius;
      const y = e.altitude + Math.sin(elapsed * 0.7 + e.phase) * 14.0;

      dummy.position.set(x, y, z);
      dummy.rotation.set(0, -angle, 0.28); // Banked into thermal turn
      dummy.scale.setScalar(1.3);
      dummy.updateMatrix();
      this.eagleMesh.setMatrixAt(i, dummy.matrix);
    }
    this.eagleMesh.instanceMatrix.needsUpdate = true;

    // 2. Update Cliff-Dwelling Klipspringers (Flee & Bound when player approaches)
    for (let i = 0; i < this.herdCount; i++) {
      const k = this.herd[i];
      const dx = k.x - playerPos.x;
      const dz = k.z - playerPos.z;
      const dist = Math.hypot(dx, dz);

      if (dist < 38.0 * (k.nerve ?? 1) && dist > 0.1) {
        // Bound away uphill
        k.vx = (dx / dist) * 9.5;
        k.vz = (dz / dist) * 9.5;
        k.yaw = Math.atan2(k.vx, k.vz);
        k.hopPhase += dt * 16.0;
      } else {
        k.vx *= 0.88;
        k.vz *= 0.88;
      }

      k.x += k.vx * dt;
      k.z += k.vz * dt;
      const groundY = this.terrain.sample(k.x, k.z);
      const speed = Math.hypot(k.vx, k.vz);
      const hopY = speed > 0.8 ? Math.abs(Math.sin(k.hopPhase)) * 0.75 : 0;

      this._poseHerd(i,k,groundY,hopY);
    }
    for (const mesh of this.herdBatches) mesh.instanceMatrix.needsUpdate = true;
  }
}
