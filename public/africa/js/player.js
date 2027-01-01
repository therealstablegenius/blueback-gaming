// [BUILD-COMPLETED: dedicated module for the Africa modular build
//  (2026-12-30) — script-src 'self' authorizes external files only.
//
//  GTA-STYLE PLAYER — ported from NUMBER ONE FAN (~/workspace/misery-game/
//  game.js, Howard's Misery-shape action game): the makeHuman rig, the
//  animateHuman walk cycle, the camera-relative third-person movement
//  and the smooth follow-camera math are Howard's, carried over as-is
//  in structure. Why this module and not the Gay Area's gta_action_rig:
//  that rig is a staged math helper tied to kc_levels_9 level configs
//  (dodge/aim spread for a runner) with no character, no camera and no
//  ground handling; the NUMBER ONE FAN player is a complete, shipped
//  third-person controller. Adaptations for the savanna (glue, marked):
//   - interior AABB collision (moveWithCollision) is replaced by
//     open-terrain ground-following through the injected heightAt()
//     sampler (terrain height function — procedural or real grid);
//   - input arrives as parameters from main.js's unified input state
//     (keyboard + touch share it) instead of the game's globals;
//   - the camYaw convention is Africa's (forward/right are derived
//     exactly as main.js's legacy walk derived them from the camera:
//     forward from yaw, right = forward x up);
//   - jump + gravity use Africa's existing walk numbers (6.2 / 9.81)
//     and speeds (walk 4.2, sprint 8.5) so the feel matches the build
//     Howard already played.]
import * as THREE from 'https://esm.sh/three@0.170.0';
import { TruthPhysics } from './truth-physics.js';

function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

function box(parent, x, y, z, w, h, d, mat) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}

// ---------------- Characters (full-size human rigs) ----------------
// [Ported verbatim from misery-game/game.js makeHuman — only the MAT
//  references become local materials.]
function makeHuman(opt) {
  opt = opt || {};
  const g = new THREE.Group();
  const skin = new THREE.MeshStandardMaterial({ color: opt.skin || 0x8a5a34, roughness: 0.8 });
  const cloth = new THREE.MeshStandardMaterial({ color: opt.cloth || 0x33415e, roughness: 0.9 });
  const cloth2 = new THREE.MeshStandardMaterial({ color: opt.cloth2 || 0x22242a, roughness: 0.9 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x1c1a17, roughness: 0.9 });
  const s = opt.scale || 1;
  const pelvis = new THREE.Group(); pelvis.position.y = 0.98 * s; g.add(pelvis);
  const torso = box(pelvis, 0, 0.32 * s, 0, 0.52 * s, 0.66 * s, 0.3 * s, cloth); torso.castShadow = true;
  const head = new THREE.Group(); head.position.y = 0.78 * s; pelvis.add(head);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.155 * s, 14, 12), skin); skull.position.y = 0.12 * s; skull.castShadow = true; head.add(skull);
  if (opt.hat) { const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.24 * s, 0.26 * s, 0.05 * s, 14), dark); brim.position.y = 0.22 * s; head.add(brim); const top = new THREE.Mesh(new THREE.CylinderGeometry(0.15 * s, 0.16 * s, 0.16 * s, 14), dark); top.position.y = 0.3 * s; head.add(top); }
  if (opt.hair) { const h = new THREE.Mesh(new THREE.SphereGeometry(0.165 * s, 14, 10, 0, Math.PI * 2, 0, 1.9), new THREE.MeshStandardMaterial({ color: opt.hair, roughness: 1 })); h.position.y = 0.14 * s; head.add(h); }
  function limb(mat, w, len) {
    const grp = new THREE.Group(); const m = box(grp, 0, -len / 2, 0, w, len, w, mat); m.castShadow = true; return grp;
  }
  const armL = limb(cloth, 0.13 * s, 0.62 * s); armL.position.set(-0.34 * s, 0.58 * s, 0); pelvis.add(armL);
  const armR = limb(cloth, 0.13 * s, 0.62 * s); armR.position.set(0.34 * s, 0.58 * s, 0); pelvis.add(armR);
  const legL = limb(cloth2, 0.16 * s, 0.95 * s); legL.position.set(-0.14 * s, 0, 0); g.add(legL); legL.position.y = 0.98 * s;
  const legR = limb(cloth2, 0.16 * s, 0.95 * s); legR.position.set(0.14 * s, 0, 0); g.add(legR); legR.position.y = 0.98 * s;
  g.userData.parts = { pelvis, head, armL, armR, legL, legR };
  g.userData.walkPhase = Math.random() * 6;
  return g;
}

// [Ported verbatim from misery-game/game.js animateHuman.]
function animateHuman(g, speed, dt, crawl) {
  const p = g.userData.parts; if (!p) return;
  g.userData.walkPhase += dt * (speed > 0.1 ? speed * 3.4 : 0);
  const ph = g.userData.walkPhase, sw = clamp(speed * 0.32, 0, 0.55);
  if (crawl) {
    p.pelvis.position.y = 0.42; p.pelvis.rotation.x = 1.15;
    p.legL.rotation.x = -1.2 + Math.sin(ph) * 0.3; p.legR.rotation.x = -1.2 + Math.cos(ph) * 0.3;
    p.armL.rotation.x = -1.4 + Math.sin(ph) * 0.5; p.armR.rotation.x = -1.4 + Math.cos(ph) * 0.5;
  } else {
    p.pelvis.position.y = 0.98 + Math.abs(Math.sin(ph)) * 0.03 * (speed > 0.1 ? 1 : 0);
    p.pelvis.rotation.x = 0;
    p.legL.rotation.x = Math.sin(ph) * sw; p.legR.rotation.x = -Math.sin(ph) * sw;
    p.armL.rotation.x = -Math.sin(ph) * sw * 0.8; p.armR.rotation.x = Math.sin(ph) * sw * 0.8;
  }
}

// =========================================================================
// GTA-STYLE THIRD-PERSON PLAYER CONTROLLER (savanna adaptation)
// Movement structure ported from misery-game's player.update(): combine
// camera-relative input, move, face the travel direction (yaw =
// atan2(fx, fz)), animate the rig by speed. Ground-following + jump are
// the savanna glue described in the header.
// =========================================================================
function createGtaPlayer({ heightAt, look } = {}) {
  const root = makeHuman(look || { cloth: 0x5e4a2f, cloth2: 0x2e2a24, hat: true });
  const state = {
    root,
    position: root.position, // live reference — root.position IS the player position
    yaw: 0,
    speed: 0,                // current horizontal speed (m/s)
    verticalVel: 0,
    grounded: true,
    heightAt: typeof heightAt === 'function' ? heightAt : (() => 0),
    walkSpeed: 4.2,          // Africa's existing walk numbers
    sprintSpeed: 8.5,
    jumpSpeed: 6.2,
    gravity: 9.81,
    update(dt, input) {
      const fwdIn = clamp(input.forward || 0, -1, 1);
      const rightIn = clamp(input.right || 0, -1, 1);
      const sprint = !!input.sprint;
      const camYaw = input.camYaw || 0;
      // Camera-relative basis, derived exactly as the legacy Africa
      // walk derived it from the camera quaternion (forward from yaw,
      // right = forward x up).
      const forward = new THREE.Vector3(Math.sin(camYaw), 0, Math.cos(camYaw));
      const right = new THREE.Vector3().crossVectors(forward, THREE.Object3D.DEFAULT_UP).normalize();
      const sp = sprint ? this.sprintSpeed : this.walkSpeed;
      let moving = 0;
      if (fwdIn || rightIn) {
        const fx = forward.x * fwdIn + right.x * rightIn;
        const fz = forward.z * fwdIn + right.z * rightIn;
        const len = Math.hypot(fx, fz) || 1;
        const step = Math.min(1, len) * sp * dt;
        this.position.x += (fx / len) * step;
        this.position.z += (fz / len) * step;
        this.yaw = Math.atan2(fx, fz);
        moving = sp * Math.min(1, len);
      }
      // Ground-following + jump (savanna glue).
      const groundY = this.heightAt(this.position.x, this.position.z);
      if (this.grounded && (input.jump || 0) > 0) {
        this.verticalVel = this.jumpSpeed;
        this.grounded = false;
      } else if (this.position.y > groundY + 0.001) {
        this.grounded = false;
      }
      if (!this.grounded) {
        this.verticalVel -= this.gravity * dt;
        this.position.y += this.verticalVel * dt;
        if (this.position.y <= groundY) {
          this.position.y = groundY;
          this.verticalVel = 0;
          this.grounded = true;
        }
      } else {
        this.position.y = groundY;
      }
      this.speed = moving;
      this.root.rotation.y = this.yaw;
      animateHuman(this.root, moving, dt, false);
      return moving;
    },
    teleportTo(x, z) {
      this.position.x = x;
      this.position.z = z;
      this.position.y = this.heightAt(x, z);
      this.verticalVel = 0;
      this.grounded = true;
    },
    // Follow-camera pose in the spirit of misery-game's updateCamera():
    // camera sits behind the player relative to camYaw/camPitch and
    // looks at the player's head height. main.js smooths (lerps) its
    // camera toward this pose with its existing rig constants.
    cameraPose(camYaw, camPitch, firstPerson, outPos, outLook) {
      const p = this.position;
      if (firstPerson) {
        outPos.set(p.x, p.y + 1.65, p.z);
        const fx = Math.sin(camYaw), fz = Math.cos(camYaw);
        outLook.set(p.x + fx * 10, p.y + 1.6 - Math.sin(camPitch) * 6, p.z + fz * 10);
        return;
      }
      const back = 5.2;
      const h = 1.6 + Math.sin(camPitch) * 2.4;
      // [Ported from the source's updateCamera() ideal-position line,
      //  with the sign adapted to Africa's camYaw convention: the
      //  source's camera sits at +sin/cos(camYaw) * back because its
      //  W-forward is -(sin, cos); Africa's forward is +(sin, cos)
      //  (the legacy orbit rig puts the camera at -3.8 on that axis),
      //  so here the camera sits at -(sin, cos) * back — behind the
      //  player, looking at head height, exactly as in the source.]
      outPos.set(p.x - Math.sin(camYaw) * back * Math.cos(camPitch), p.y + h, p.z - Math.cos(camYaw) * back * Math.cos(camPitch));
      outLook.set(p.x, p.y + 1.55, p.z);
    },
    setVisible(v) { this.root.visible = !!v; }
  };
  return state;
}

// =========================================================================
// TRUTH AVE PLAYER (Howard, 2027-01-01) — the default since then. Same rig as
// above; every bit of movement comes from Truth Ave's own solver
// (truth-physics.js). createGtaPlayer stays for reference, unselected.
// =========================================================================
function createTruthPlayer({ heightAt, limit, look } = {}) {
  const root = makeHuman(look || { cloth: 0x5e4a2f, cloth2: 0x2e2a24, hat: true });
  const core = new TruthPhysics({ heightAt, limit });
  const parts = root.userData.parts; root.rotation.order = 'YXZ';
  let pose = core.getHyperTelemetry(), lean = 0, low = 0, jumpHeld = false;
  const state = {
    root, core, position: root.position, yaw: 0, speed: 0,
    get tel() { return pose; },
    setBoxes(boxes) { core.setBoxes(boxes); },
    /** input: { forward, right, sprint, jump, crouch, grapple, camYaw, camPitch }. Africa faces +(sin, cos); Truth Ave faces the other way, so yaw turns half round. */
    update(dt, input) {
      core.yaw = (input.camYaw || 0) + Math.PI; core.pitch = clamp(-(input.camPitch || 0), -1.35, 1.35);
      const jump = (input.jump || 0) > 0;
      pose = core.step(dt, { forward: clamp(input.forward || 0, -1, 1), right: clamp(input.right || 0, -1, 1), sprint: !!input.sprint, jumpPressed: jump && !jumpHeld, jumpHeld: jump, crouch: !!input.crouch, grappleHeld: !!input.grapple });
      jumpHeld = jump;
      const p = pose.pose, b = pose.biometrics;
      root.position.set(p.x, p.feetY, p.z); this.speed = b.speedMps;
      const moving = Math.hypot(input.forward || 0, input.right || 0) > 0.1;
      if (moving || b.sliding) { // face where you are going, turning smoothly
        const f = input.forward || 0, r = input.right || 0, want = (input.camYaw || 0) + (moving ? Math.atan2(-r, f) : 0);
        this.yaw += Math.atan2(Math.sin(want - this.yaw), Math.cos(want - this.yaw)) * Math.min(1, dt * 14);
      }
      // the legs keep a human cadence at sprint speed instead of blurring
      const stride = b.speedMps < 4.2 ? b.speedMps : 4.2 + (b.speedMps - 4.2) * 0.35, air = !b.grounded && !b.wallRunning;
      animateHuman(root, air || b.sliding ? 0 : stride, dt, false);
      if (!air && !b.sliding && b.speedMps > 9) for (const k of ['legL', 'legR', 'armL', 'armR']) parts[k].rotation.x *= 1.45;
      if (air) { parts.legL.rotation.x = -0.7; parts.legR.rotation.x = 0.35; parts.armL.rotation.x = b.grappleActive ? -2.9 : -0.9; parts.armR.rotation.x = b.grappleActive ? -2.9 : 0.5; }
      const ease = Math.min(1, dt * 12); lean += ((b.sliding ? -0.95 : 0) - lean) * ease; low += ((core.crouching && b.grounded && !b.sliding ? 1 : 0) - low) * ease;
      for (const k of ['legL', 'legR']) { parts[k].scale.y = 1 - low * 0.38; parts[k].position.y = 0.98 - low * 0.36; }
      parts.pelvis.position.y -= low * 0.36; parts.pelvis.rotation.x = low * 0.55 + (b.grounded && b.speedMps > 9 ? 0.16 : 0);
      root.rotation.set(lean, this.yaw, b.wallRunning ? -p.roll * 1.4 : 0);
      return this.speed;
    },
    teleportTo(x, z) { core.place(x, z); pose = core.getHyperTelemetry(); root.position.set(x, core.y - 1.75, z); this.speed = 0; },
    /** Third person: behind you. First person is Truth Ave's own camera: bob, landing dip, slide height and roll. */
    cameraPose(camYaw, camPitch, firstPerson, outPos, outLook) {
      const p = pose.pose, sx = Math.sin(camYaw), cz = Math.cos(camYaw), cp = Math.cos(camPitch);
      if (firstPerson) { outPos.set(p.x, p.y, p.z); outLook.set(p.x + sx * cp * 10, p.y - Math.sin(camPitch) * 10, p.z + cz * cp * 10); return; }
      const back = 5.2, y = p.y - 1.75;
      outPos.set(p.x - sx * back * cp, Math.max(core.heightAt(p.x - sx * back * cp, p.z - cz * back * cp) + 0.4, y + 1.6 + Math.sin(camPitch) * 3.4), p.z - cz * back * cp);
      outLook.set(p.x, y + 1.55, p.z);
    },
    setVisible(v) { root.visible = !!v; }
  };
  return state;
}

export { createGtaPlayer, createTruthPlayer, makeHuman, animateHuman };

// [BUILD-COMPLETED: per-module load breadcrumb]
if (window.__bootMark) window.__bootMark('module loaded: player.js');
