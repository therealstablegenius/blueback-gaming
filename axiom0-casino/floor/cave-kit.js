// Cave expedition traversal prototype: rappel shaft, forced-crawl squeeze, flooded pocket with eel and currents. Reconstructed from a pasted prototype, with the template literals repaired and the three.js import pointed at the shared module.
import * as THREE from './three.module.js';

    // ==========================================
    // 1. SCENE, RENDERER & LIGHTING SETUP
    // ==========================================
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x07090d);
    const dryFogColor = new THREE.Color(0x07090d);
    const waterFogColor = new THREE.Color(0x03262e);
    scene.fog = new THREE.FogExp2(dryFogColor.getHex(), 0.028);

    const camera = new THREE.PerspectiveCamera(65, window.innerWidth / window.innerHeight, 0.1, 200);
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    document.body.appendChild(renderer.domElement);

    const ambient = new THREE.AmbientLight(0x4a5f7a, 2.4);
    scene.add(ambient);

    // ==========================================
    // 2. PLAYER (WEREWOLF EXPLORER) & HEADLAMP
    // ==========================================
    const playerGroup = new THREE.Group();
    playerGroup.position.set(0, 12, 3); // Start on upper cliff ledge

    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x3b2f2f, roughness: 0.7 });
    const playerBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.35, 0.9, 6, 12), bodyMat);
    playerBody.position.y = 0.8;
    playerGroup.add(playerBody);

    // Headlamp / Glowing Eyes Light
    const headLight = new THREE.PointLight(0xfff3d6, 3.0, 16);
    headLight.position.set(0, 1.4, -0.3);
    playerGroup.add(headLight);

    scene.add(playerGroup);

    // ==========================================
    // 3. STAGE 1: CLIFF LEDGE & RAPPEL SYSTEM
    // ==========================================
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x262423, roughness: 0.92 });
    const crystalMat = new THREE.MeshStandardMaterial({
      color: 0x00ffcc, emissive: 0x00aa88, emissiveIntensity: 0.8
    });

    // Upper Ledge Floor (Y = 12, Z from 6 down to 0)
    const upperLedge = new THREE.Mesh(new THREE.BoxGeometry(10, 1, 8), rockMat);
    upperLedge.position.set(0, 11.5, 4);
    scene.add(upperLedge);

    // Vertical Cliff Face (Y from 12 down to 0 at Z = 0)
    const cliffWall = new THREE.Mesh(new THREE.BoxGeometry(10, 13, 2), rockMat);
    cliffWall.position.set(0, 5.5, 1);
    scene.add(cliffWall);

    // Lower Cavern Landing Floor (Y = 0, Z from 0 to -14)
    const lowerFloor = new THREE.Mesh(new THREE.BoxGeometry(10, 1, 16), rockMat);
    lowerFloor.position.set(0, -0.5, -6);
    scene.add(lowerFloor);

    // Rappel Anchor & Rope
    const anchorPos = new THREE.Vector3(0, 12.1, 0);
    const piton = new THREE.Mesh(
      new THREE.TorusGeometry(0.2, 0.05, 8, 16),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.8 })
    );
    piton.position.copy(anchorPos);
    scene.add(piton);

    const ropeGeo = new THREE.CylinderGeometry(0.035, 0.035, 1, 8);
    ropeGeo.translate(0, -0.5, 0);
    const ropeMesh = new THREE.Mesh(
      ropeGeo,
      new THREE.MeshStandardMaterial({ color: 0xd9a05b, roughness: 0.9 })
    );
    ropeMesh.position.copy(anchorPos);
    scene.add(ropeMesh);

    const rappel = {
      active: false,
      length: 1.5,
      maxLength: 12.0,
      descentVel: 0,
      swingAngle: 0,
      swingVel: 0,
      wallOffset: 0.65
    };

    // ==========================================
    // 4. STAGE 2: TIGHT CRAWLSPACE (Z: -12 to -34)
    // ==========================================
    const crawlCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 1.3, -12),
      new THREE.Vector3(1.2, 1.2, -18),
      new THREE.Vector3(-1.0, 1.2, -26),
      new THREE.Vector3(0, 1.3, -34)
    ]);
    const crawlRadius = 1.35;
    const crawlGeo = new THREE.TubeGeometry(crawlCurve, 48, crawlRadius, 14, false);
    const crawlMat = new THREE.MeshStandardMaterial({ color: 0x2d2928, roughness: 0.95, side: THREE.BackSide });
    const crawlTunnel = new THREE.Mesh(crawlGeo, crawlMat);
    scene.add(crawlTunnel);

    // Floor inside crawlspace
    const crawlFloor = new THREE.Mesh(new THREE.BoxGeometry(6, 1, 24), rockMat);
    crawlFloor.position.set(0, -0.5, -23);
    scene.add(crawlFloor);

    // ==========================================
    // 5. STAGE 3: FLOODED POCKET (Z: -34 to -74)
    // ==========================================
    const dipCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 1.5, -34),
      new THREE.Vector3(0, -1.8, -44),
      new THREE.Vector3(1.5, -3.2, -54),
      new THREE.Vector3(-1.0, -2.0, -64),
      new THREE.Vector3(0, 1.5, -74)
    ]);
    const waterRadius = 3.8;
    const waterTubeGeo = new THREE.TubeGeometry(dipCurve, 64, waterRadius, 16, false);
    const waterTube = new THREE.Mesh(
      waterTubeGeo,
      new THREE.MeshStandardMaterial({ color: 0x162229, roughness: 0.3, side: THREE.BackSide })
    );
    scene.add(waterTube);

    // Water Surface Plane at Y = 0
    const waterLevelY = 0.0;
    const waterPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(14, 34),
      new THREE.MeshStandardMaterial({
        color: 0x0a6c74, emissive: 0x032b30, transparent: true, opacity: 0.65, side: THREE.DoubleSide
      })
    );
    waterPlane.rotation.x = -Math.PI / 2;
    waterPlane.position.set(0, waterLevelY, -54);
    scene.add(waterPlane);

    // Far Dry Exit Sanctuary (Z: -74 to -86)
    const exitFloor = new THREE.Mesh(new THREE.BoxGeometry(10, 1, 14), rockMat);
    exitFloor.position.set(0, -0.5, -79);
    scene.add(exitFloor);

    const goalCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.9), crystalMat);
    goalCrystal.position.set(0, 1.5, -80);
    scene.add(goalCrystal);
    const goalLight = new THREE.PointLight(0x00ffcc, 4, 15);
    goalLight.position.copy(goalCrystal.position);
    scene.add(goalLight);

    // Bubbles & Bioluminescent Cave Eel
    const bubbles = [];
    const bGeo = new THREE.SphereGeometry(0.06, 6, 6);
    const bMat = new THREE.MeshBasicMaterial({ color: 0xbef6ff, transparent: true, opacity: 0.7 });
    for (let i = 0; i < 18; i++) {
      const m = new THREE.Mesh(bGeo, bMat);
      m.visible = false;
      scene.add(m);
      bubbles.push({ mesh: m, speed: 1.5 + Math.random() * 1.5 });
    }

    const eelGroup = new THREE.Group();
    const eelSegs = [];
    for (let i = 0; i < 7; i++) {
      const seg = new THREE.Mesh(
        new THREE.SphereGeometry(0.22 * (1 - i / 8), 8, 8),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, emissive: 0x00ffaa, emissiveIntensity: 0.9 })
      );
      seg.position.z = i * 0.32;
      eelGroup.add(seg);
      eelSegs.push(seg);
    }
    const eelLight = new THREE.PointLight(0x00ffaa, 2.5, 9);
    eelGroup.add(eelLight);
    scene.add(eelGroup);

    // ==========================================
    // 6. INPUT HANDLING & GAME LOOP
    // ==========================================
    const keys = {};
    window.addEventListener('keydown', (e) => {
      keys[e.code] = true;
      if (e.code === 'KeyE') {
        const distAnchor = playerGroup.position.distanceTo(anchorPos);
        if (!rappel.active && distAnchor < 2.6) {
          rappel.active = true;
          rappel.length = 1.5;
        } else if (rappel.active) {
          rappel.active = false;
        }
      }
    });
    window.addEventListener('keyup', (e) => { keys[e.code] = false; });

const modeBadge = document.getElementById('mode-badge');
const promptEl = document.getElementById('prompt');
const o2Wrap = document.getElementById('o2-bar-wrap');
const o2Val = document.getElementById('o2-val');
const o2Fill = document.getElementById('o2-fill');
const state = {
velY: 0,
grounded: true,
oxygen: 100,
stunTimer: 0,
crawlBob: 0,
time: 0
};
const clock = new THREE.Clock();
function animate() {
requestAnimationFrame(animate);
const dt = Math.min(clock.getDelta(), 0.05);
state.time += dt;
const forward = (keys['KeyW'] ? 1 : 0) - (keys['KeyS'] ? 1 : 0);
const right = (keys['KeyD'] ? 1 : 0) - (keys['KeyA'] ? 1 : 0);
const sprint = !!keys['KeyF'];
const z = playerGroup.position.z;
const inCrawlZone = z <= -12 && z >= -34;
const inWaterPocket = z < -36 && z > -72;
const isUnderwater = inWaterPocket && (playerGroup.position.y + 1.1) < waterLevelY;
// Prompt for Rappelling
const nearAnchor = !rappel.active && playerGroup.position.distanceTo(anchorPos) < 2.6;
promptEl.style.display = nearAnchor ? 'block' : 'none';
// --- MODE 1: RAPPELLING ---
if (rappel.active) {
modeBadge.textContent = 'MODE: RAPPELLING';
if (keys['KeyS']) rappel.descentVel = THREE.MathUtils.lerp(rappel.descentVel, 6.0, 6 * dt);
else if (keys['KeyW']) rappel.descentVel = THREE.MathUtils.lerp(rappel.descentVel, -3.5, 6 * dt);
else rappel.descentVel = THREE.MathUtils.lerp(rappel.descentVel, 0, 12 * dt);
rappel.length = THREE.MathUtils.clamp(rappel.length + rappel.descentVel * dt, 1.0, rappel.maxLength);
rappel.swingVel += right * 2.5 * dt - Math.sin(rappel.swingAngle) * 4.5 * dt;
rappel.swingVel *= 0.96;
rappel.swingAngle = THREE.MathUtils.clamp(rappel.swingAngle + rappel.swingVel * dt, -0.6, 0.6);
const targetOffset = keys['Space'] ? 1.8 : 0.65;
rappel.wallOffset = THREE.MathUtils.lerp(rappel.wallOffset, targetOffset, 8 * dt);
playerGroup.position.set(
Math.sin(rappel.swingAngle) * rappel.length,
anchorPos.y - Math.cos(rappel.swingAngle) * rappel.length,
anchorPos.z - rappel.wallOffset
);
playerGroup.scale.set(1, 1, 1);
// Stretch rope to player
const ropeVec = new THREE.Vector3().subVectors(playerGroup.position, anchorPos);
ropeMesh.scale.set(1, ropeVec.length(), 1);
ropeMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), ropeVec.normalize());
if (rappel.length >= rappel.maxLength) rappel.active = false;
}
// --- MODE 2: UNDERWATER SWIMMING ---
else if (inWaterPocket && playerGroup.position.y < waterLevelY + 0.3) {
modeBadge.textContent = isUnderwater ? 'MODE: SWIMMING (SUBMERGED)' : 'MODE: SURFACE SWIM';
ropeMesh.scale.set(1, 3, 1);
ropeMesh.quaternion.identity();
if (state.stunTimer > 0) state.stunTimer -= dt;
const speed = state.stunTimer > 0 ? 1.0 : (sprint ? 8.5 : 5.2);
// Current pushback between Z = -48 and -58
const currentPushZ = (z < -48 && z > -58) ? 4.2 : 0;
playerGroup.position.z += (-forward * speed + currentPushZ) * dt;
playerGroup.position.x += right * speed * dt;
if (keys['Space']) state.velY = 4.5;
else if (keys['ShiftLeft']) state.velY = -4.5;
else state.velY = THREE.MathUtils.lerp(state.velY, 0.5, 4 * dt);
playerGroup.position.y += state.velY * dt;
playerGroup.scale.set(1, 0.7, 1.3);
// Clamp inside flooded tunnel
const t = THREE.MathUtils.clamp((-z - 34) / 40, 0, 1);
const centerPt = dipCurve.getPointAt(t);
playerGroup.position.y = THREE.MathUtils.clamp(
playerGroup.position.y,
centerPt.y - waterRadius + 0.6,
centerPt.y + waterRadius - 1.1
);
}
// --- MODE 3: ON FOOT & TIGHT CRAWLSPACE ---
else {
ropeMesh.scale.set(1, 3, 1);
ropeMesh.quaternion.identity();
const isCrawling = inCrawlZone;
modeBadge.textContent = isCrawling ? 'MODE: CRAWLING (TIGHT SQUEEZE)' : 'MODE: ON FOOT';
const moveSpeed = isCrawling ? 2.8 : (sprint ? 8.5 : 5.5);
playerGroup.position.z -= forward * moveSpeed * dt;
playerGroup.position.x += right * moveSpeed * dt;
// Squat posture when crawling
const targetScaleY = isCrawling ? 0.35 : 1.0;
playerGroup.scale.y = THREE.MathUtils.lerp(playerGroup.scale.y, targetScaleY, 10 * dt);
playerGroup.scale.z = THREE.MathUtils.lerp(playerGroup.scale.z, isCrawling ? 1.35 : 1.0, 10 * dt);
// Determine ground height by zone
let groundY = 0;
if (z > 0) groundY = 12; // Upper rappel ledge
else if (z <= -34 && z >= -74) {
const t = THREE.MathUtils.clamp((-z - 34) / 40, 0, 1);
groundY = dipCurve.getPointAt(t).y - waterRadius + 0.5;
}
if (!isCrawling && keys['Space'] && state.grounded) {
state.velY = 7.5;
state.grounded = false;
}
state.velY -= 20.0 * dt;
playerGroup.position.y += state.velY * dt;
if (playerGroup.position.y <= groundY) {
playerGroup.position.y = groundY;
state.velY = 0;
state.grounded = true;
}
}
// ==========================================
// 7. UNDERWATER EFFECTS, EEL & OXYGEN HUD
// ==========================================
if (isUnderwater) {
o2Wrap.style.display = 'flex';
state.oxygen = Math.max(0, state.oxygen - 11.0 * dt);
scene.fog.color.lerp(waterFogColor, 6 * dt);
scene.fog.density = THREE.MathUtils.lerp(scene.fog.density, 0.075, 6 * dt);
bubbles.forEach((b) => {
if (!b.mesh.visible && Math.random() < 0.12) {
b.mesh.visible = true;
b.mesh.position.set(
playerGroup.position.x + (Math.random() - 0.5) * 0.3,
playerGroup.position.y + 0.8,
playerGroup.position.z - 0.4
);
}
if (b.mesh.visible) {
b.mesh.position.y += b.speed * dt;
if (b.mesh.position.y >= waterLevelY) b.mesh.visible = false;
}
});
if (state.oxygen <= 0) {
// Respawn at water entry ledge
playerGroup.position.set(0, 1.5, -35);
state.oxygen = 100;
}
} else {
state.oxygen = Math.min(100, state.oxygen + 35.0 * dt);
if (state.oxygen >= 100) o2Wrap.style.display = 'none';
scene.fog.color.lerp(dryFogColor, 6 * dt);
scene.fog.density = THREE.MathUtils.lerp(scene.fog.density, 0.028, 6 * dt);
bubbles.forEach((b) => { b.mesh.visible = false; });
}
o2Val.textContent = `${Math.round(state.oxygen)}%`;
o2Fill.style.width = `${state.oxygen}%`;
o2Fill.style.background = state.oxygen < 25 ? '#ff3344' : '#00e5ff';
// Animate Cave Eel Patrol & Shock Check
const eelAngle = state.time * 1.5;
eelGroup.position.set(Math.sin(eelAngle) * 2.0, -2.5, -54 + Math.cos(eelAngle) * 2.0);
eelGroup.rotation.y = eelAngle + Math.PI / 2;
eelSegs.forEach((s, i) => { s.position.x = Math.sin(state.time * 8 - i * 0.7) * 0.14; });
if (playerGroup.position.distanceTo(eelGroup.position) < 1.6 && state.stunTimer <= 0) {
state.stunTimer = 1.0;
state.oxygen = Math.max(0, state.oxygen - 15);
eelLight.color.setHex(0xffff00);
} else if (state.stunTimer <= 0) {
eelLight.color.setHex(0x00ffaa);
}
goalCrystal.rotation.y += dt * 1.5;
if (playerGroup.position.z < -76) document.getElementById('done').style.display = 'flex';
// ==========================================
// 8. DYNAMIC CAMERA FOLLOW (ADAPTS TO CRAWL)
// ==========================================
let camSwayX = 0;
let camBobY = 0;
if (inCrawlZone && (forward !== 0 || right !== 0)) {
state.crawlBob += dt * 9.0;
camSwayX = Math.sin(state.crawlBob) * 0.08;
camBobY = Math.abs(Math.cos(state.crawlBob)) * 0.05;
}
const camDistZ = inCrawlZone ? 2.1 : (rappel.active ? 5.2 : 4.2);
const camHeightY = inCrawlZone ? 0.75 : 2.1;
camera.position.lerp(
new THREE.Vector3(
playerGroup.position.x + camSwayX,
playerGroup.position.y + camHeightY + camBobY,
playerGroup.position.z + camDistZ
),
10 * dt
);
camera.lookAt(
playerGroup.position.x,
playerGroup.position.y + (inCrawlZone ? 0.4 : 1.0),
playerGroup.position.z - 2.5
);
renderer.render(scene, camera);
}
window.addEventListener('resize', () => {
camera.aspect = window.innerWidth / window.innerHeight;
camera.updateProjectionMatrix();
renderer.setSize(window.innerWidth, window.innerHeight);
});
animate();
