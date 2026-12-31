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
function createVehicles(scene, world) {
  const jeepMesh = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xc2a878, roughness: 0.65 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e2226, roughness: 0.85 });
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.75, 4.4), bodyMat);
  chassis.position.y = 0.75;
  chassis.castShadow = true;
  jeepMesh.add(chassis);
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.08, 3.1), bodyMat);
  canopy.position.set(0, 1.82, -0.55);
  jeepMesh.add(canopy);
  const wheelOffsets = [
    new THREE.Vector3(-1.05, 0.55, 1.35),
    new THREE.Vector3(1.05, 0.55, 1.35),
    new THREE.Vector3(-1.05, 0.55, -1.35),
    new THREE.Vector3(1.05, 0.55, -1.35)
  ];
  const tireGeom = new THREE.CylinderGeometry(0.45, 0.45, 0.34, 16);
  tireGeom.rotateZ(Math.PI / 2);
  const wheels = wheelOffsets.map((off) => {
    const w = new THREE.Mesh(tireGeom, darkMat);
    w.position.copy(off).add(new THREE.Vector3(0, -0.1, 0));
    jeepMesh.add(w);
    return w;
  });
  const socketDriver = new THREE.Object3D();
  socketDriver.name = 'socket_driver_seat';
  socketDriver.position.set(-0.45, 0.95, 0.15);
  jeepMesh.add(socketDriver);
  const socketPassengerJ = new THREE.Object3D();
  socketPassengerJ.name = 'socket_passenger_seat';
  socketPassengerJ.position.set(0.45, 0.95, 0.15);
  jeepMesh.add(socketPassengerJ);
  const socketExitJ = new THREE.Object3D();
  socketExitJ.name = 'socket_exit';
  socketExitJ.position.set(-1.95, 0.6, 0.15);
  jeepMesh.add(socketExitJ);
  const jeepRB = world.createRigidBody(
    RAPIER.RigidBodyDesc.dynamic().setTranslation(7, 8, 6).setLinearDamping(0.5).setAngularDamping(2.4)
  );
  world.createCollider(
    RAPIER.ColliderDesc.cuboid(1.05, 0.45, 2.2).setTranslation(0, 0.85, 0).setMass(1850).setFriction(0.8),
    jeepRB
  );
  scene.add(jeepMesh);
  const planeMesh = new THREE.Group();
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.4 });
  const redMat = new THREE.MeshStandardMaterial({ color: 0xb8332a, roughness: 0.5 });
  const fuselage = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.35, 6.2), whiteMat);
  fuselage.position.y = 1.25;
  fuselage.castShadow = true;
  planeMesh.add(fuselage);
  const wing = new THREE.Mesh(new THREE.BoxGeometry(11.0, 0.14, 1.65), whiteMat);
  wing.position.set(0, 1.98, 0.4);
  planeMesh.add(wing);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(11.05, 0.15, 0.35), redMat);
  stripe.position.set(0, 1.98, 0.1);
  planeMesh.add(stripe);
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.45, 1.05), redMat);
  tail.position.set(0, 2.15, -2.75);
  planeMesh.add(tail);
  const propeller = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.16, 0.06), darkMat);
  propeller.position.set(0, 1.25, 3.22);
  planeMesh.add(propeller);
  const socketCockpit = new THREE.Object3D();
  socketCockpit.name = 'socket_cockpit';
  socketCockpit.position.set(-0.32, 1.15, 0.55);
  planeMesh.add(socketCockpit);
  const socketPassengerP = new THREE.Object3D();
  socketPassengerP.name = 'socket_passenger_seat';
  socketPassengerP.position.set(0.32, 1.15, 0.55);
  planeMesh.add(socketPassengerP);
  const socketExitP = new THREE.Object3D();
  socketExitP.name = 'socket_exit';
  socketExitP.position.set(-2.1, 0.7, 0.4);
  planeMesh.add(socketExitP);
  const planeRB = world.createRigidBody(
    RAPIER.RigidBodyDesc.dynamic().setTranslation(-14, 8, 12).setLinearDamping(0.2).setAngularDamping(1.9)
  );
  world.createCollider(
    RAPIER.ColliderDesc.cuboid(0.75, 0.65, 3.1).setTranslation(0, 1.15, 0).setMass(1150).setFriction(0.35),
    planeRB
  );
  scene.add(planeMesh);
  return {
    jeep: {
      type: 'DRIVE',
      mesh: jeepMesh,
      rigidBody: jeepRB,
      wheels,
      wheelOffsets,
      sockets: {
        socket_driver_seat: socketDriver,
        socket_passenger_seat: socketPassengerJ,
        socket_exit: socketExitJ
      }
    },
    plane: {
      type: 'FLY',
      mesh: planeMesh,
      rigidBody: planeRB,
      propeller,
      throttle: 0,
      sockets: {
        socket_cockpit: socketCockpit,
        socket_passenger_seat: socketPassengerP,
        socket_exit: socketExitP
      }
    }
  };
}

// =========================================================================
// 3B. CUSTOM CRAFT BUILDERS — JEEP / PLANE / HELICOPTER AT ANY POSITION
// (Howard's v5 VehicleFleetManager builders, position-parameterized)
// =========================================================================
function buildJeepAt(id, position) {
  const mesh = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xc2a878, roughness: 0.65 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e2226, roughness: 0.85 });
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.75, 4.4), bodyMat);
  chassis.position.y = 0.75;
  chassis.castShadow = true;
  mesh.add(chassis);
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.08, 3.1), bodyMat);
  canopy.position.set(0, 1.82, -0.55);
  mesh.add(canopy);
  const wheelOffsets = [
    new THREE.Vector3(-1.05, 0.55, 1.35),
    new THREE.Vector3(1.05, 0.55, 1.35),
    new THREE.Vector3(-1.05, 0.55, -1.35),
    new THREE.Vector3(1.05, 0.55, -1.35)
  ];
  const tireGeom = new THREE.CylinderGeometry(0.45, 0.45, 0.34, 16);
  tireGeom.rotateZ(Math.PI / 2);
  const wheels = wheelOffsets.map((off) => {
    const w = new THREE.Mesh(tireGeom, darkMat);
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
    RAPIER.ColliderDesc.cuboid(1.05, 0.45, 2.2).setTranslation(0, 0.85, 0).setMass(1850).setFriction(0.8),
    rigidBody
  );
  scene.add(mesh);
  return {
    id, category: 'JEEP', label: '4x4 Safari Jeep', mesh, rigidBody, wheels, wheelOffsets, throttle: 0,
    sockets: { socket_driver_seat: socketDriver, socket_passenger_seat: socketPassenger, socket_exit: socketExit }
  };
}

function buildPlaneAt(id, position) {
  const mesh = new THREE.Group();
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.4 });
  const redMat = new THREE.MeshStandardMaterial({ color: 0xb8332a, roughness: 0.5 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e2226, roughness: 0.85 });
  const fuselage = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.35, 6.2), whiteMat);
  fuselage.position.y = 1.25;
  fuselage.castShadow = true;
  mesh.add(fuselage);
  const wing = new THREE.Mesh(new THREE.BoxGeometry(11.0, 0.14, 1.65), whiteMat);
  wing.position.set(0, 1.98, 0.4);
  mesh.add(wing);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(11.05, 0.15, 0.35), redMat);
  stripe.position.set(0, 1.98, 0.1);
  mesh.add(stripe);
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.45, 1.05), redMat);
  tail.position.set(0, 2.15, -2.75);
  mesh.add(tail);
  const propeller = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.16, 0.06), darkMat);
  propeller.position.set(0, 1.25, 3.22);
  mesh.add(propeller);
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
    RAPIER.ColliderDesc.cuboid(0.75, 0.65, 3.1).setTranslation(0, 1.15, 0).setMass(1150).setFriction(0.35),
    rigidBody
  );
  scene.add(mesh);
  return {
    id, category: 'PLANE', label: 'STOL Bush Plane', mesh, rigidBody, propeller, throttle: 0,
    sockets: { socket_cockpit: socketCockpit, socket_passenger_seat: socketPassenger, socket_exit: socketExit }
  };
}

function buildHeliAt(id, position) {
  const mesh = new THREE.Group();
  const oliveMat = new THREE.MeshStandardMaterial({ color: 0x3f5e36, roughness: 0.5 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x88ccff, transparent: true, opacity: 0.4 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1a1e24, roughness: 0.8 });
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.45, 3.2), oliveMat);
  cabin.position.set(0, 1.25, 0.2);
  cabin.castShadow = true;
  mesh.add(cabin);
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.65, 1.15, 1.1), glassMat);
  canopy.position.set(0, 1.3, 1.85);
  mesh.add(canopy);
  const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.32, 4.2, 8), oliveMat);
  boom.rotation.x = Math.PI / 2;
  boom.position.set(0, 1.45, -3.2);
  mesh.add(boom);
  [-0.85, 0.85].forEach((sx) => {
    const skid = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.4, 8), darkMat);
    skid.rotation.x = Math.PI / 2;
    skid.position.set(sx, 0.25, 0.3);
    mesh.add(skid);
  });
  const mainRotor = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.06, 0.28), darkMat);
  mainRotor.position.set(0, 2.28, 0.2);
  mesh.add(mainRotor);
  const tailRotor = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.4, 0.16), darkMat);
  tailRotor.position.set(0.28, 1.55, -5.1);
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
    RAPIER.ColliderDesc.cuboid(0.95, 0.85, 2.0).setTranslation(0, 1.1, 0).setMass(1350).setFriction(0.75),
    rigidBody
  );
  scene.add(mesh);
  return {
    id, category: 'HELI', label: 'Safari Helicopter', mesh, rigidBody, mainRotor, tailRotor,
    lights: [searchLight], throttle: 0.45,
    sockets: { socket_cockpit: socketCockpit, socket_passenger_seat: socketPassenger, socket_exit: socketExit }
  };
}

export { createRiggedBiped, TwoBoneFootIK, GLBAssetSwapper, createVehicles, buildJeepAt, buildPlaneAt, buildHeliAt, bindVehicleStage };

// [BUILD-COMPLETED: per-module load breadcrumb]
if (window.__bootMark) window.__bootMark('module loaded: vehicles.js');
