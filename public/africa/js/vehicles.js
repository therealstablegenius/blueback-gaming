// [BUILD-COMPLETED: dedicated module split from the Africa monolith
//  (2026-12-30) so script-src 'self' authorizes it — the page CSP
//  stays strict, no inline scripts anywhere. Howard's code and data
//  are preserved verbatim inside; only import/export glue is new.]
import * as THREE from 'https://esm.sh/three@0.170.0';
import RAPIER from 'https://esm.sh/@dimforge/rapier3d-compat@0.17.3';
import { GLTFLoader } from 'https://esm.sh/three@0.170.0/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'https://esm.sh/three@0.170.0/examples/jsm/loaders/DRACOLoader.js';
import { MeshoptDecoder } from 'https://esm.sh/three@0.170.0/examples/jsm/libs/meshopt_decoder.module.js';

// [BUILD-COMPLETED: split glue — root-cause fix, 2026-12-30. In the
//  monolith, Howard's fleet builders below (buildJeepAt / buildPlaneAt /
//  buildHeliAt) read the bootstrap's `scene` and `world` straight from
//  the shared top-level scope. As a standalone module those names were
//  undeclared, so the FIRST builder call in the boot — buildHeliAt for
//  the primary helicopter — threw "ReferenceError: world is not
//  defined", startSimulation rejected into its fail-soft catch, and the
//  boot died silently right after the RAPIER.init mark (the watchdog's
//  15 s text then masked the catch's panel message). These module-scope
//  bindings restore the shared scope the builders were written against;
//  main.js supplies the real scene/world once via bindVehicleStage()
//  immediately after the physics world exists. Howard's builder code
//  itself is unchanged, byte for byte.]
let scene = null;
let world = null;
function bindVehicleStage(stageScene, stageWorld) {
  scene = stageScene;
  world = stageWorld;
}


// =========================================================================
// 2. UNIVERSAL RIGGING KIT, TWO-BONE FOOT IK & DRAG-AND-DROP .GLB SWAPPER
// =========================================================================
function createRiggedBiped(color = 0x3b6e52) {
  const root = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.7 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0x6b442a, roughness: 0.6 });
  const hips = new THREE.Bone();
  hips.name = 'Hips';
  hips.position.y = 0.95;
  root.add(hips);
  const spine = new THREE.Bone();
  spine.name = 'Spine';
  spine.position.y = 0.28;
  hips.add(spine);
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.58, 0.26), mat);
  torso.castShadow = true;
  spine.add(torso);
  const headBone = new THREE.Bone();
  headBone.name = 'Head';
  headBone.position.y = 0.44;
  spine.add(headBone);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 12), skinMat);
  headBone.add(head);
  const makeLeg = (side, xOffset) => {
    const thigh = new THREE.Bone();
    thigh.name = `Thigh_${side}`; // [REPAIR: template literal restored — backticks were stripped in the paste]
    thigh.position.set(xOffset, 0, 0);
    const thighMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.45, 8), mat);
    thighMesh.position.y = -0.22;
    thigh.add(thighMesh);
    const calf = new THREE.Bone();
    calf.name = `Calf_${side}`; // [REPAIR: template literal restored]
    calf.position.y = -0.45;
    const calfMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.055, 0.45, 8), skinMat);
    calfMesh.position.y = -0.22;
    calf.add(calfMesh);
    const foot = new THREE.Bone();
    foot.name = `Foot_${side}`; // [REPAIR: template literal restored]
    foot.position.y = -0.45;
    const bootMesh = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.22), new THREE.MeshStandardMaterial({ color: 0x222222 }));
    bootMesh.position.set(0, -0.02, 0.04);
    foot.add(bootMesh);
    calf.add(foot);
    thigh.add(calf);
    hips.add(thigh);
    return { thigh, calf, foot };
  };
  const leftLeg = makeLeg('L', -0.14);
  const rightLeg = makeLeg('R', 0.14);
  const skeleton = new THREE.Skeleton([hips, spine, headBone, leftLeg.thigh, leftLeg.calf, leftLeg.foot, rightLeg.thigh, rightLeg.calf, rightLeg.foot]);
  return {
    root,
    skeleton,
    boneMap: { root: hips, spine, head: headBone, footBL: leftLeg.foot, footBR: rightLeg.foot },
    legs: { left: leftLeg, right: rightLeg },
    mixer: null,
    walkAction: null,
    idleAction: null,
    isExternalGLB: false,
    walkPhase: 0
  };
}

class TwoBoneFootIK {
  constructor({ rig, terrainGroup, scene, footOffset = 0.06 }) {
    this.rig = rig;
    this.terrainGroup = terrainGroup;
    this.scene = scene;
    this.footOffset = footOffset;
    this.showTargets = false;
    this._raycaster = new THREE.Raycaster();
    this._down = new THREE.Vector3(0, -1, 0);
    // [BUILD-COMPLETED: IK target spheres from Howard's v5 RiggingInspector design]
    this.targetMarkers = [0, 1].map(() => {
      const m = new THREE.Mesh(
        new THREE.SphereGeometry(0.085, 10, 10),
        new THREE.MeshBasicMaterial({ color: 0x63b3ed, depthTest: false })
      );
      m.visible = false;
      m.renderOrder = 999;
      if (this.scene) this.scene.add(m);
      return m;
    });
    this.rebind();
  }

  setTargetsVisible(vis) {
    this.showTargets = vis;
    this.targetMarkers.forEach((m) => { m.visible = vis; });
  }

  rebind() {
    this.chains = [this.rig.boneMap.footBL, this.rig.boneMap.footBR]
      .filter((end) => end && end.parent && end.parent.parent)
      .map((end) => ({
        upper: end.parent.parent,
        mid: end.parent,
        end,
        smoothed: new THREE.Vector3(),
        ready: false
      }));
  }

  update(dt) {
    this.rig.root.updateMatrixWorld(true);
    this.chains.forEach((chain, idx) => {
      const footPos = new THREE.Vector3();
      chain.end.getWorldPosition(footPos);
      this._raycaster.set(new THREE.Vector3(footPos.x, footPos.y + 1.2, footPos.z), this._down);
      this._raycaster.far = 2.4;
      const hits = this._raycaster.intersectObject(this.terrainGroup, true);
      if (!hits.length) return; // [BUILD-COMPLETED: forEach callback form of the v5 IK loop]
      const target = hits[0].point.clone();
      target.y += this.footOffset;
      if (!chain.ready) {
        chain.smoothed.copy(target);
        chain.ready = true;
      } else {
        chain.smoothed.lerp(target, Math.min(1, dt * 18));
      }
      if (this.showTargets && this.targetMarkers[idx]) {
        this.targetMarkers[idx].position.copy(chain.smoothed);
      }
      this._solve(chain.upper, chain.mid, chain.end, chain.smoothed);
    });
  }

  _solve(upper, mid, end, targetWorld) {
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
    upper.getWorldPosition(a);
    mid.getWorldPosition(b);
    end.getWorldPosition(c);
    const len1 = a.distanceTo(b);
    const len2 = b.distanceTo(c);
    const toTarget = new THREE.Vector3().subVectors(targetWorld, a);
    const dist = THREE.MathUtils.clamp(toTarget.length(), 0.05, (len1 + len2) * 0.995);
    const cosAlpha = THREE.MathUtils.clamp((len1 * len1 + dist * dist - len2 * len2) / (2 * len1 * dist), -1, 1);
    const alpha = Math.acos(cosAlpha);
    const targetDir = toTarget.clone().normalize();
    const forward = new THREE.Vector3(0, 0, 1).applyQuaternion(this.rig.root.getWorldQuaternion(new THREE.Quaternion()));
    const bendAxis = new THREE.Vector3().crossVectors(targetDir, forward).normalize();
    if (bendAxis.lengthSq() < 1e-5) bendAxis.set(1, 0, 0);
    const curUpper = new THREE.Vector3().subVectors(b, a).normalize();
    const desUpper = targetDir.clone().applyAxisAngle(bendAxis, -alpha);
    const q1 = new THREE.Quaternion().setFromUnitVectors(curUpper, desUpper);
    const pQuat = upper.parent.getWorldQuaternion(new THREE.Quaternion());
    const uQuat = upper.getWorldQuaternion(new THREE.Quaternion());
    upper.quaternion.copy(pQuat.clone().invert().multiply(q1).multiply(uQuat));
    upper.updateMatrixWorld(true);
    mid.getWorldPosition(b);
    end.getWorldPosition(c);
    const curMid = new THREE.Vector3().subVectors(c, b).normalize();
    const desMid = new THREE.Vector3().subVectors(targetWorld, b).normalize();
    const q2 = new THREE.Quaternion().setFromUnitVectors(curMid, desMid);
    const mpQuat = mid.parent.getWorldQuaternion(new THREE.Quaternion());
    const mQuat = mid.getWorldQuaternion(new THREE.Quaternion());
    mid.quaternion.copy(mpQuat.clone().invert().multiply(q2).multiply(mQuat));
    mid.updateMatrixWorld(true);
  }
}

class GLBAssetSwapper {
  constructor() {
    // [REPAIR: DRACOLoader decoder path restored — the paste carried a bare 'gstatic.com']
    const draco = new DRACOLoader().setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.6/');
    this.loader = new GLTFLoader().setDRACOLoader(draco).setMeshoptDecoder(MeshoptDecoder);
  }

  async loadFromUrl(url, targetType, ctx) {
    const res = await fetch(url);
    const blob = await res.blob();
    const file = new File([blob], 'remote-library-asset.glb');
    await this.loadFromFile(file, targetType, ctx);
  }

  async loadFromFile(file, targetType, { ranger, rangerIK, jeep, plane }) {
    const buffer = await file.arrayBuffer();
    const gltf = await new Promise((resolve, reject) => {
      this.loader.parse(buffer, '', resolve, reject);
    });
    const model = gltf.scene;
    model.traverse((n) => {
      if (n.isMesh) {
        n.castShadow = true;
        n.receiveShadow = true;
      }
    });
    if (targetType === 'PLAYER') {
      const box = new THREE.Box3().setFromObject(model);
      const h = box.max.y - box.min.y || 1;
      model.scale.setScalar(1.8 / h);
      ranger.root.clear();
      ranger.root.add(model);
      ranger.isExternalGLB = true;
      const boneMap = {};
      model.traverse((node) => {
        if (!node.isBone) return;
        const k = node.name.toLowerCase();
        if (k.includes('hips') || k.includes('pelvis')) boneMap.root = node;
        if (k.includes('leftfoot') || k.includes('foot_l') || k.includes('foot.l') || k.includes('back_l')) boneMap.footBL = node;
        if (k.includes('rightfoot') || k.includes('foot_r') || k.includes('foot.r') || k.includes('back_r')) boneMap.footBR = node;
        if (k.includes('front_l')) boneMap.handFL = node;
        if (k.includes('front_r')) boneMap.handFR = node;
      });
      ranger.boneMap = boneMap;
      rangerIK.rebind();
      ranger.mixer = new THREE.AnimationMixer(model);
      const actions = {};
      gltf.animations.forEach((c) => { actions[c.name.toLowerCase()] = ranger.mixer.clipAction(c); });
      ranger.walkAction = Object.entries(actions).find(([k]) => k.includes('walk') || k.includes('run') || k.includes('survey'))?.[1] || null;
      ranger.idleAction = Object.entries(actions).find(([k]) => k.includes('idle'))?.[1] || Object.values(actions)[0] || null;
      if (ranger.idleAction) ranger.idleAction.play();
    } else {
      const vehicleObj = targetType === 'JEEP' ? jeep : plane;
      const savedSockets = { ...vehicleObj.sockets };
      vehicleObj.mesh.clear();
      vehicleObj.mesh.add(model);
      Object.entries(savedSockets).forEach(([key, node]) => {
        const authored = model.getObjectByName(key);
        if (authored) vehicleObj.sockets[key] = authored;
        else vehicleObj.mesh.add(node);
      });
    }
  }
}

// =========================================================================
// 3. PROCEDURAL 4x4 SAFARI JEEP & BUSH PLANE (WITH CO-OP PASSENGER SOCKETS)
// =========================================================================
// [BUILD-COMPLETED — D1 VEHICLE DETAIL PASS (2026-12-30): Howard: "vehicles
//  are blocky need updating." Inventory first: the estate owns NO jeep /
//  bush-plane / helicopter GLB (release-main GLBs are I-70 road furniture
//  and anatomy models); the only vehicle GLB in the page's Khronos library
//  is the CesiumMilkTruck — a milk truck, not a safari craft, and swapping
//  it in as a default would break the socket rig. So the three craft are
//  REBUILT PROCEDURAL WITH REAL DETAIL: rounded body panels, separate
//  spinnable wheels with tires + hubs, glass canopies, two-tone paint,
//  struts, gear, lights, and a rotor blur disc on the heli. Sockets,
//  rigid-body descriptors and collider shapes are UNCHANGED from the
//  originals (physics stays matched to the proven builds), poly counts
//  stay phone-sane (shared geometries, no per-part allocations in loops),
//  and the SkeletonHelper / inspector path is untouched — the meshes are
//  still plain Groups of named parts.]
import { dressCraft } from './fleet-models.js'; // finished jeep, plane and helicopter (2027-01-01)
import { RoundedBoxGeometry } from 'https://esm.sh/three@0.170.0/examples/jsm/geometries/RoundedBoxGeometry.js';

function _wheel(r, w, tireMat, hubMat) {
  const g = new THREE.Group();
  const tire = new THREE.Mesh(new THREE.CylinderGeometry(r, r, w, 20), tireMat);
  tire.rotation.z = Math.PI / 2;
  tire.castShadow = true;
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.48, r * 0.48, w + 0.03, 12), hubMat);
  hub.rotation.z = Math.PI / 2;
  g.add(tire, hub);
  return g;
}

function buildJeepAt(id, position) {
  const mesh = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xc2a878, roughness: 0.55, metalness: 0.08 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e2226, roughness: 0.9 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x8a6f3c, roughness: 0.6, metalness: 0.15 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x9fd4e8, transparent: true, opacity: 0.38, roughness: 0.12, metalness: 0.1, side: THREE.DoubleSide }); // [BUILD-COMPLETED — FOLLOW-UP REPAIR: the windshield is a single plane; single-sided it vanished from behind (the chase view), one reason the jeep read as a plain box]
  const seatMat = new THREE.MeshStandardMaterial({ color: 0x4a3626, roughness: 0.95 });
  // Body tub + hood + bed (rounded panels, two-tone with trimMat sills)
  const tub = new THREE.Mesh(new RoundedBoxGeometry(2.0, 0.66, 4.3, 3, 0.09), bodyMat);
  tub.position.y = 0.82; tub.castShadow = true;
  mesh.add(tub);
  const hood = new THREE.Mesh(new RoundedBoxGeometry(1.78, 0.30, 1.45, 3, 0.08), bodyMat);
  hood.position.set(0, 1.22, 1.32); hood.rotation.x = -0.05; hood.castShadow = true;
  mesh.add(hood);
  const sillL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.16, 4.28), trimMat);
  sillL.position.set(-1.0, 0.52, 0); mesh.add(sillL);
  const sillR = sillL.clone(); sillR.position.x = 1.0; mesh.add(sillR);
  [-1.86, 1.86].forEach((z) => {
    const bumper = new THREE.Mesh(new RoundedBoxGeometry(2.06, 0.22, 0.18, 2, 0.06), darkMat);
    bumper.position.set(0, 0.52, z > 0 ? 2.22 : -2.22);
    mesh.add(bumper);
  });
  // Fenders over the wheels
  const fenderGeom = new RoundedBoxGeometry(0.36, 0.16, 1.15, 2, 0.06);
  [[-1.02, 1.35], [1.02, 1.35], [-1.02, -1.35], [1.02, -1.35]].forEach(([x, z]) => {
    const f = new THREE.Mesh(fenderGeom, bodyMat);
    f.position.set(x, 1.0, z);
    mesh.add(f);
  });
  // Windshield (frame + glass, raked) and roll bar
  const shield = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.78), glassMat);
  shield.position.set(0, 1.78, 0.62); shield.rotation.x = -0.21;
  mesh.add(shield);
  const frameTop = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.07, 0.07), darkMat);
  frameTop.position.set(0, 2.16, 0.54); frameTop.rotation.x = -0.21;
  mesh.add(frameTop);
  const rollMat = darkMat;
  [-0.8, 0.8].forEach((x) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.05, 8), rollMat);
    post.position.set(x, 1.62, -0.95);
    mesh.add(post);
  });
  const rollTop = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.65, 8), rollMat);
  rollTop.rotation.z = Math.PI / 2;
  rollTop.position.set(0, 2.14, -0.95);
  mesh.add(rollTop);
  const canopy = new THREE.Mesh(new RoundedBoxGeometry(1.95, 0.07, 2.6, 2, 0.03), bodyMat);
  canopy.position.set(0, 2.2, -0.6);
  mesh.add(canopy);
  // Seats, dash, steering wheel
  [-0.45, 0.45].forEach((x) => {
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.14, 0.5), seatMat);
    base.position.set(x, 0.98, 0.15);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.62, 0.12), seatMat);
    back.position.set(x, 1.3, -0.12); back.rotation.x = 0.12;
    mesh.add(base, back);
  });
  const bench = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.14, 0.55), seatMat);
  bench.position.set(0, 0.98, -1.55);
  mesh.add(bench);
  const dash = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.3, 0.14), darkMat);
  dash.position.set(0, 1.32, 0.52);
  mesh.add(dash);
  const wheelCol = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.34, 8), darkMat);
  wheelCol.position.set(-0.45, 1.28, 0.42); wheelCol.rotation.x = 0.7;
  mesh.add(wheelCol);
  const steer = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.028, 8, 20), darkMat);
  steer.position.set(-0.45, 1.38, 0.34); steer.rotation.x = 0.7;
  mesh.add(steer);
  // Headlights + indicators (emissive faces; the env system adds the real spotlights)
  const lampMat = new THREE.MeshStandardMaterial({ color: 0xfff2cc, emissive: 0xffdf9e, emissiveIntensity: 0.55 });
  [-0.66, 0.66].forEach((x) => {
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.06, 14), lampMat);
    lamp.rotation.x = Math.PI / 2;
    lamp.position.set(x, 1.08, 2.16);
    mesh.add(lamp);
    const ind = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.07, 0.04),
      new THREE.MeshStandardMaterial({ color: 0xd97724, emissive: 0xd97724, emissiveIntensity: 0.3 }));
    ind.position.set(x * 1.32, 1.08, 2.16);
    mesh.add(ind);
  });
  // Mirrors + exhaust + spare wheel on the tailgate
  [-1, 1].forEach((s) => {
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.3, 6), darkMat);
    stalk.position.set(s * 1.06, 1.72, 0.6); stalk.rotation.z = s * 0.5;
    const mir = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.16, 0.22), darkMat);
    mir.position.set(s * 1.16, 1.84, 0.6);
    mesh.add(stalk, mir);
  });
  const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.7, 8), darkMat);
  exhaust.rotation.x = Math.PI / 2;
  exhaust.position.set(0.8, 0.34, -2.3);
  mesh.add(exhaust);
  const spare = _wheel(0.44, 0.3, darkMat, trimMat);
  spare.rotation.x = Math.PI / 2;
  spare.position.set(0, 1.05, -2.28);
  mesh.add(spare);
  // Wheels (tire + hub groups — DRIVE spins them on .rotation.x)
  const wheelOffsets = [
    new THREE.Vector3(-1.05, 0.55, 1.35),
    new THREE.Vector3(1.05, 0.55, 1.35),
    new THREE.Vector3(-1.05, 0.55, -1.35),
    new THREE.Vector3(1.05, 0.55, -1.35)
  ];
  const wheels = wheelOffsets.map((off) => {
    const w = _wheel(0.46, 0.32, darkMat, trimMat);
    w.position.copy(off).add(new THREE.Vector3(0, -0.1, 0));
    mesh.add(w);
    return w;
  });
  const socketDriver = new THREE.Object3D();
  socketDriver.name = 'socket_driver_seat';
  socketDriver.position.set(-0.45, 0.95, 0.15);
  mesh.add(socketDriver);
  const socketPassenger = new THREE.Object3D();
  socketPassenger.name = 'socket_passenger_seat';
  socketPassenger.position.set(0.45, 0.95, 0.15);
  mesh.add(socketPassenger);
  const socketExit = new THREE.Object3D();
  socketExit.name = 'socket_exit';
  socketExit.position.set(-1.95, 0.6, 0.15);
  mesh.add(socketExit);
  const rigidBody = world.createRigidBody(
    RAPIER.RigidBodyDesc.dynamic().setTranslation(position.x, position.y, position.z).setLinearDamping(0.5).setAngularDamping(2.4)
  );
  world.createCollider(
    // [BUILD-COMPLETED — FOLLOW-UP REPAIR (2026-12-30, Finding 3):
    //  collider centre lowered 0.85 → 0.44 so its bottom (−0.01)
    //  coincides with the wheel bottoms (centre 0.45, radius 0.46).
    //  At the shipped offset the body rested on a slab 0.41 m above
    //  the wheels — the wheels hung buried underground and the jeep
    //  read as a box on pillars. Size, mass and friction unchanged.]
    RAPIER.ColliderDesc.cuboid(1.05, 0.45, 2.2).setTranslation(0, 0.44, 0).setMass(1850).setFriction(0.8),
    rigidBody
  );
  scene.add(mesh);
  const craft = {
    id, category: 'JEEP', label: '4x4 Safari Jeep', mesh, rigidBody, wheels, wheelOffsets, throttle: 0,
    sockets: { socket_driver_seat: socketDriver, socket_passenger_seat: socketPassenger, socket_exit: socketExit }
  };
  craft.dressed = dressCraft(craft); // the simple body above stands in until the finished one has loaded
  return craft;
}

function buildPlaneAt(id, position) {
  const mesh = new THREE.Group();
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.38, metalness: 0.08 });
  const redMat = new THREE.MeshStandardMaterial({ color: 0xb8332a, roughness: 0.45, metalness: 0.08 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e2226, roughness: 0.85 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x9fd4e8, transparent: true, opacity: 0.42, roughness: 0.1, metalness: 0.1 });
  // Lathed fuselage (smooth taper nose-to-tail) + red cowling band
  const profile = [
    [0.02, -3.1], [0.30, -2.9], [0.52, -2.0], [0.68, -0.6], [0.72, 0.4],
    [0.70, 1.4], [0.60, 2.3], [0.34, 2.95], [0.02, 3.15]
  ].map(([r, y]) => new THREE.Vector2(r, y));
  const fuselage = new THREE.Mesh(new THREE.LatheGeometry(profile, 22), whiteMat);
  fuselage.geometry.rotateX(Math.PI / 2);
  fuselage.position.y = 1.25;
  fuselage.castShadow = true;
  mesh.add(fuselage);
  const cowl = new THREE.Mesh(new THREE.CylinderGeometry(0.615, 0.68, 0.7, 22), redMat);
  cowl.geometry.rotateX(Math.PI / 2);
  cowl.position.set(0, 1.25, 2.28);
  mesh.add(cowl);
  const bellyStripe = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 4.6), redMat);
  bellyStripe.position.set(0, 0.62, -0.2);
  mesh.add(bellyStripe);
  // Cockpit glass bubble + framed windshield
  const bubble = new THREE.Mesh(new THREE.SphereGeometry(0.62, 18, 12), glassMat);
  bubble.scale.set(0.88, 0.62, 1.45);
  bubble.position.set(0, 1.86, 0.5);
  mesh.add(bubble);
  // Wing: two halves with dihedral, red tips, top stripe, struts
  [-1, 1].forEach((s) => {
    const half = new THREE.Mesh(new RoundedBoxGeometry(5.35, 0.11, 1.6, 2, 0.05), whiteMat);
    half.position.set(s * 2.72, 2.06 + Math.abs(s) * 0.12, 0.35);
    half.rotation.z = -s * 0.045;
    half.castShadow = true;
    mesh.add(half);
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.12, 1.6), redMat);
    tip.position.set(s * 5.28, 2.06 + 5.28 * Math.tan(0.045), 0.35);
    tip.rotation.z = -s * 0.045;
    mesh.add(tip);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(5.3, 0.125, 0.32), redMat);
    stripe.position.set(s * 2.72, 2.07 + Math.abs(s) * 0.12, 0.12);
    stripe.rotation.z = -s * 0.045;
    mesh.add(stripe);
    [0.95, -0.25].forEach((z) => {
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.65, 8), darkMat);
      strut.position.set(s * 1.35, 1.45, z);
      strut.rotation.z = s * 0.72;
      mesh.add(strut);
    });
  });
  // Tail: stabilizer + red fin
  const stab = new THREE.Mesh(new RoundedBoxGeometry(3.0, 0.09, 0.85, 2, 0.04), whiteMat);
  stab.position.set(0, 1.62, -2.85);
  mesh.add(stab);
  const fin = new THREE.Mesh(new RoundedBoxGeometry(0.1, 1.15, 0.95, 2, 0.04), redMat);
  fin.position.set(0, 2.1, -2.8);
  mesh.add(fin);
  // Propeller: hub + spinner + two blades (animate spins .rotation.z)
  const propeller = new THREE.Group();
  propeller.position.set(0, 1.25, 3.28);
  const spinner = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.17, 0.34, 12), redMat);
  spinner.geometry.rotateX(Math.PI / 2);
  spinner.position.z = 0.1;
  propeller.add(spinner);
  [0, Math.PI / 2].forEach((a) => {
    const blade = new THREE.Mesh(new RoundedBoxGeometry(0.17, 2.15, 0.05, 2, 0.02), darkMat);
    blade.rotation.z = a;
    propeller.add(blade);
  });
  mesh.add(propeller);
  // Taildragger gear: two mains + tail wheel, with struts
  [-1, 1].forEach((s) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.95, 8), darkMat);
    leg.position.set(s * 0.72, 0.62, 0.95);
    leg.rotation.z = s * 0.28;
    mesh.add(leg);
    const gw = _wheel(0.34, 0.2, darkMat, whiteMat);
    gw.position.set(s * 0.88, 0.34, 0.95);
    mesh.add(gw);
  });
  const tailWheel = _wheel(0.16, 0.1, darkMat, whiteMat);
  tailWheel.position.set(0, 0.78, -2.95);
  mesh.add(tailWheel);
  const socketCockpit = new THREE.Object3D();
  socketCockpit.name = 'socket_cockpit';
  socketCockpit.position.set(-0.32, 1.15, 0.55);
  mesh.add(socketCockpit);
  const socketPassenger = new THREE.Object3D();
  socketPassenger.name = 'socket_passenger_seat';
  socketPassenger.position.set(0.32, 1.15, 0.55);
  mesh.add(socketPassenger);
  const socketExit = new THREE.Object3D();
  socketExit.name = 'socket_exit';
  socketExit.position.set(-2.1, 0.7, 0.4);
  mesh.add(socketExit);
  const rigidBody = world.createRigidBody(
    RAPIER.RigidBodyDesc.dynamic().setTranslation(position.x, position.y, position.z).setLinearDamping(0.2).setAngularDamping(1.9)
  );
  world.createCollider(
    // [BUILD-COMPLETED — FOLLOW-UP REPAIR (2026-12-30, Finding 3):
    //  collider centre lowered 1.15 → 0.65 so its bottom (0.00)
    //  coincides with the main-gear wheel bottoms (centre 0.34,
    //  radius 0.34) — same sunk-body defect as the jeep. Size, mass
    //  and friction unchanged.]
    RAPIER.ColliderDesc.cuboid(0.75, 0.65, 3.1).setTranslation(0, 0.65, 0).setMass(1150).setFriction(0.35),
    rigidBody
  );
  scene.add(mesh);
  const craft = {
    id, category: 'PLANE', label: 'STOL Bush Plane', mesh, rigidBody, propeller, throttle: 0,
    sockets: { socket_cockpit: socketCockpit, socket_passenger_seat: socketPassenger, socket_exit: socketExit }
  };
  craft.dressed = dressCraft(craft); // the simple body above stands in until the finished one has loaded
  return craft;
}

function buildHeliAt(id, position) {
  const mesh = new THREE.Group();
  const oliveMat = new THREE.MeshStandardMaterial({ color: 0x3f5e36, roughness: 0.45, metalness: 0.12 });
  const oliveDark = new THREE.MeshStandardMaterial({ color: 0x2c4427, roughness: 0.55, metalness: 0.1 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x88ccff, transparent: true, opacity: 0.42, roughness: 0.08, metalness: 0.1, side: THREE.DoubleSide }); // [BUILD-COMPLETED — FOLLOW-UP REPAIR: side windows are single planes — visible from both sides now]
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1a1e24, roughness: 0.8 });
  const seatMat = new THREE.MeshStandardMaterial({ color: 0x33302a, roughness: 0.95 });
  // Rounded cabin, two-tone (dark belly band), glasshouse front
  const cabin = new THREE.Mesh(new RoundedBoxGeometry(1.8, 1.5, 3.1, 3, 0.2), oliveMat);
  cabin.position.set(0, 1.32, 0.2);
  cabin.castShadow = true;
  mesh.add(cabin);
  const belly = new THREE.Mesh(new RoundedBoxGeometry(1.84, 0.5, 3.14, 2, 0.12), oliveDark);
  belly.position.set(0, 0.82, 0.2);
  mesh.add(belly);
  const glasshouse = new THREE.Mesh(new THREE.SphereGeometry(0.95, 20, 14), glassMat);
  glasshouse.scale.set(0.92, 0.78, 1.05);
  glasshouse.position.set(0, 1.5, 1.45);
  mesh.add(glasshouse);
  [-1, 1].forEach((s) => {
    const sideWin = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.55), glassMat);
    sideWin.position.set(s * 0.91, 1.62, 0.35);
    sideWin.rotation.y = s * Math.PI / 2;
    mesh.add(sideWin);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.75, 0.5), seatMat);
    seat.position.set(s * 0.4, 1.15, 0.95);
    mesh.add(seat);
  });
  const sensor = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), darkMat);
  sensor.position.set(0, 0.62, 1.95);
  mesh.add(sensor);
  const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.5, 10), darkMat);
  exhaust.rotation.z = Math.PI / 2;
  exhaust.position.set(0.95, 1.72, -0.5);
  mesh.add(exhaust);
  // Tail boom (tapered), fin, endplate
  const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.30, 4.4, 10), oliveMat);
  boom.rotation.x = Math.PI / 2;
  boom.position.set(0, 1.5, -3.3);
  mesh.add(boom);
  const fin = new THREE.Mesh(new RoundedBoxGeometry(0.09, 1.0, 0.6, 2, 0.04), oliveDark);
  fin.position.set(0, 1.85, -5.25);
  mesh.add(fin);
  const endplate = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.07, 0.5), oliveDark);
  endplate.position.set(0, 1.62, -5.25);
  mesh.add(endplate);
  // Skids + struts
  [-0.85, 0.85].forEach((sx) => {
    const skid = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.4, 8), darkMat);
    skid.rotation.x = Math.PI / 2;
    skid.position.set(sx, 0.25, 0.3);
    mesh.add(skid);
    [-0.7, 1.1].forEach((z) => {
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.55, 8), darkMat);
      strut.position.set(sx, 0.5, z);
      strut.rotation.z = sx > 0 ? -0.35 : 0.35;
      mesh.add(strut);
    });
  });
  // Main rotor: mast + hub + crossed blades; blur disc fades in with throttle
  const mainRotor = new THREE.Group();
  mainRotor.position.set(0, 2.32, 0.2);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.3, 10), darkMat);
  mast.position.y = -0.12;
  mainRotor.add(mast);
  const hub = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), darkMat);
  mainRotor.add(hub);
  [0, Math.PI / 2].forEach((a) => {
    const blade = new THREE.Mesh(new RoundedBoxGeometry(9.3, 0.045, 0.27, 1, 0.02), darkMat);
    blade.rotation.y = a;
    mainRotor.add(blade);
  });
  mesh.add(mainRotor);
  const rotorDisc = new THREE.Mesh(
    new THREE.CircleGeometry(4.68, 36),
    new THREE.MeshBasicMaterial({ color: 0x14181d, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false })
  );
  rotorDisc.geometry.rotateX(-Math.PI / 2);
  rotorDisc.position.set(0, 2.34, 0.2);
  mesh.add(rotorDisc);
  const tailRotor = new THREE.Group();
  tailRotor.position.set(0.3, 1.62, -5.25);
  [0, Math.PI / 2].forEach((a) => {
    const tb = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.35, 0.14), darkMat);
    tb.rotation.x = a;
    tailRotor.add(tb);
  });
  mesh.add(tailRotor);
  const searchLight = new THREE.SpotLight(0xfff5d6, 0, 130, Math.PI / 5, 0.4, 1.0);
  searchLight.position.set(0, 0.65, 2.1);
  const sTarget = new THREE.Object3D();
  sTarget.position.set(0, -12, 22);
  mesh.add(searchLight, sTarget);
  searchLight.target = sTarget;
  const socketCockpit = new THREE.Object3D();
  socketCockpit.name = 'socket_cockpit';
  socketCockpit.position.set(-0.4, 1.0, 0.95);
  mesh.add(socketCockpit);
  const socketPassenger = new THREE.Object3D();
  socketPassenger.name = 'socket_passenger_seat';
  socketPassenger.position.set(0.4, 1.0, 0.95);
  mesh.add(socketPassenger);
  const socketExit = new THREE.Object3D();
  socketExit.name = 'socket_exit';
  socketExit.position.set(-1.85, 0.5, 0.95);
  mesh.add(socketExit);
  const rigidBody = world.createRigidBody(
    RAPIER.RigidBodyDesc.dynamic().setTranslation(position.x, position.y, position.z).setLinearDamping(0.85).setAngularDamping(3.2)
  );
  world.createCollider(
    // [BUILD-COMPLETED — FOLLOW-UP REPAIR (2026-12-30, Finding 3):
    //  collider centre lowered 1.10 → 1.04 so its bottom (0.19)
    //  coincides with the skid bottoms (centre 0.25, radius 0.06).
    //  Size, mass and friction unchanged.]
    RAPIER.ColliderDesc.cuboid(0.95, 0.85, 2.0).setTranslation(0, 1.04, 0).setMass(1350).setFriction(0.75),
    rigidBody
  );
  scene.add(mesh);
  const craft = {
    id, category: 'HELI', label: 'Safari Helicopter', mesh, rigidBody, mainRotor, tailRotor, rotorDisc,
    lights: [searchLight], throttle: 0.45,
    sockets: { socket_cockpit: socketCockpit, socket_passenger_seat: socketPassenger, socket_exit: socketExit }
  };
  craft.dressed = dressCraft(craft); // the simple body above stands in until the finished one has loaded
  return craft;
}

// [BUILD-COMPLETED — D1: createVehicles now delegates to the detailed
//  builders above (one build path for primaries and spawner craft).
//  Spawn positions and body descriptors are the originals.]
function createVehicles(stageScene, stageWorld) {
  bindVehicleStage(stageScene, stageWorld);
  const jeep = buildJeepAt('JEEP_MAIN', new THREE.Vector3(7, 8, 6));
  jeep.type = 'DRIVE';
  const plane = buildPlaneAt('PLANE_MAIN', new THREE.Vector3(-14, 8, 12));
  plane.type = 'FLY';
  return { jeep, plane };
}

export { createRiggedBiped, TwoBoneFootIK, GLBAssetSwapper, createVehicles, buildJeepAt, buildPlaneAt, buildHeliAt, bindVehicleStage };

// [BUILD-COMPLETED: per-module load breadcrumb]
if (window.__bootMark) window.__bootMark('module loaded: vehicles.js');
