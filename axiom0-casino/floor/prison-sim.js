// Prison block simulation: cell doors, guard AI on a lock/unlock schedule, prisoner AI, and a stealth player. Reconstructed from a pasted prototype (template literals repaired, three.js import pointed at the shared module). Fiction; the Underground's jail and prison use the same layout language.
import * as THREE from './three.module.js';
import { cells as storeCells } from './underground-store.js';

    // ==========================================
    // 1. SCENE, RENDERER & LIGHTING
    // ==========================================
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b0f17);
    scene.fog = new THREE.FogExp2(0x0b0f17, 0.018);

    const camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.1, 180);
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    document.body.appendChild(renderer.domElement);

    const ambientLight = new THREE.AmbientLight(0x475569, 0.9);
    scene.add(ambientLight);

    const overheadLight = new THREE.DirectionalLight(0xe2e8f0, 1.4);
    overheadLight.position.set(12, 24, 14);
    overheadLight.castShadow = true;
    scene.add(overheadLight);

    // ==========================================
    // 2. PRISON ARCHITECTURE & CELL BLOCK (6 CELLS)
    // ==========================================
    const concreteMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.88 });
    const floorMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 });
    const barMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.25 });

    // Main Detention Hall Floor
    const mainFloor = new THREE.Mesh(new THREE.BoxGeometry(28, 0.5, 34), floorMat);
    mainFloor.position.set(0, -0.25, -4);
    mainFloor.receiveShadow = true;
    scene.add(mainFloor);

    // Outer Perimeter Walls
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(28, 5, 0.6), concreteMat);
    backWall.position.set(0, 2.5, -21);
    scene.add(backWall);

    const leftOuterWall = new THREE.Mesh(new THREE.BoxGeometry(0.6, 5, 34), concreteMat);
    leftOuterWall.position.set(-14, 2.5, -4);
    scene.add(leftOuterWall);

    const rightOuterWall = new THREE.Mesh(new THREE.BoxGeometry(0.6, 5, 34), concreteMat);
    rightOuterWall.position.set(14, 2.5, -4);
    scene.add(rightOuterWall);

    // Central Dayroom Table & Benches (Gathering zone when cells unlock)
    const tableMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.4, roughness: 0.5 });
    const dayTable = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.85, 6.0), tableMat);
    dayTable.position.set(0, 0.425, -4);
    scene.add(dayTable);

    // Build 6 Prison Cells (3 on West side X = -10.5, 3 on East side X = +10.5)
    const cells = [];
    const cellRowsZ = [-13, -4, 5];

    function buildPrisonCell(id, side, zCenter) {
      const isLeft = side === 'left';
      const cellCenterX = isLeft ? -11.0 : 11.0;
      const frontX = isLeft ? -8.2 : 8.2;
      const cellWidth = 5.6;
      const cellDepth = 6.8;

      // Side divider walls
      [-cellDepth / 2, cellDepth / 2].forEach((zOff) => {
        const divider = new THREE.Mesh(new THREE.BoxGeometry(cellWidth, 4.2, 0.35), concreteMat);
        divider.position.set(cellCenterX, 2.1, zCenter + zOff);
        scene.add(divider);
      });

      // Bunk bed inside cell
      const bunk = new THREE.Mesh(
        new THREE.BoxGeometry(1.4, 0.6, 2.6),
        new THREE.MeshStandardMaterial({ color: 0x64748b })
      );
      bunk.position.set(cellCenterX + (isLeft ? -1.6 : 1.6), 0.3, zCenter - 1.6);
      scene.add(bunk);

      // Fixed front wall segment + Sliding Iron Bar Door
      const fixedWall = new THREE.Mesh(new THREE.BoxGeometry(0.35, 4.2, 3.4), concreteMat);
      fixedWall.position.set(frontX, 2.1, zCenter - 1.7);
      scene.add(fixedWall);

      // Sliding Bar Door Group
      const doorGroup = new THREE.Group();
      const closedZ = zCenter + 1.6;
      const openZ = zCenter - 1.5;
      doorGroup.position.set(frontX, 0, closedZ);

      const frameTop = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 3.2), barMat);
      frameTop.position.y = 3.8;
      doorGroup.add(frameTop);

      for (let b = -1.4; b <= 1.4; b += 0.35) {
        const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 3.8, 8), barMat);
        bar.position.set(0, 1.9, b);
        doorGroup.add(bar);
      }
      scene.add(doorGroup);

      // Status Light above cell door (Green = Unlocked, Red = Locked)
      const statusMat = new THREE.MeshBasicMaterial({ color: 0xff2244 });
      const statusBulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), statusMat);
      statusBulb.position.set(frontX + (isLeft ? 0.35 : -0.35), 4.1, zCenter + 1.6);
      scene.add(statusBulb);

      // Waypoint right outside the cell door where Guard stands to turn key
      const guardPanelPos = new THREE.Vector3(frontX + (isLeft ? 1.5 : -1.5), 0, zCenter + 1.6);
      const cellInteriorPos = new THREE.Vector3(cellCenterX, 0, zCenter);
      const cellExitPos = new THREE.Vector3(frontX + (isLeft ? 2.2 : -2.2), 0, zCenter + 1.6);

      const cellObj = {
        id,
        side,
        locked: true,
        doorGroup,
        closedZ,
        openZ,
        statusMat,
        guardPanelPos,
        cellInteriorPos,
        cellExitPos
      };
      cells.push(cellObj);
      return cellObj;
    }

    let cellCounter = 1;
    cellRowsZ.forEach((zPos) => {
      buildPrisonCell(cellCounter++, 'left', zPos);
      buildPrisonCell(cellCounter++, 'right', zPos);
    });

    function setCellLock(cell, shouldLock) {
      cell.locked = shouldLock;
      cell.statusMat.color.setHex(shouldLock ? 0xff2244 : 0x22c55e);
    }

    // ==========================================
    // 3. PRISONER AI (WANDERS WHEN UNLOCKED, PACES WHEN LOCKED)
    // ==========================================
    const prisoners = [];
    const jumpsuitMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.7 }); // Orange jumpsuit
    const headMat = new THREE.MeshStandardMaterial({ color: 0xd6a57c, roughness: 0.6 });

    function createCharacterMesh(bodyMaterial) {
      const charGroup = new THREE.Group();
      const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.85, 6, 10), bodyMaterial);
      torso.position.y = 0.8;
      torso.castShadow = true;
      charGroup.add(torso);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 10), headMat);
      head.position.y = 1.62;
      charGroup.add(head);
      return charGroup;
    }

    // Spawn 1 prisoner per cell
    cells.forEach((cell) => {
      const mesh = createCharacterMesh(jumpsuitMat);
      mesh.position.copy(cell.cellInteriorPos);
      scene.add(mesh);

      prisoners.push({
        mesh,
        homeCell: cell,
        targetPos: cell.cellInteriorPos.clone(),
        waitTimer: Math.random() * 2.5,
        speed: 2.3 + Math.random() * 0.6
      });
    });

    // Name the prisoners from the shared justice store (what the courtroom sentenced) and list them on the board.
    {
      const held = storeCells().prison.filter(Boolean).slice(0, prisoners.length), board = document.createElement('div'); board.id = 'inmate-board';
      const ttl = document.createElement('b'); ttl.textContent = 'PRISON ROSTER'; board.append(ttl);
      held.forEach((o, i) => {
        const row = document.createElement('div'); row.textContent = `Cell ${i + 1} (prison cell ${o.cell}): ${o.name} · ${o.offence.name} · ${o.daysLeft} days left`; board.append(row);
        const c = document.createElement('canvas'); c.width = 256; c.height = 48; const g = c.getContext('2d'); g.fillStyle = 'rgba(0,0,0,.65)'; g.fillRect(0, 0, 256, 48); g.fillStyle = '#ffd9a0'; g.font = 'bold 22px sans-serif'; g.textAlign = 'center'; g.fillText(o.name, 128, 32);
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true })); sp.scale.set(2.4, 0.45, 1); sp.position.y = 2.2; prisoners[i].mesh.add(sp);
      });
      document.body.append(board);
    }
    function pickNextPrisonerTarget(p) {
      if (p.homeCell.locked) {
        // Stay inside home cell and pace near bunk or bars
        p.targetPos.set(
          p.homeCell.cellInteriorPos.x + (Math.random() - 0.5) * 2.6,
          0,
          p.homeCell.cellInteriorPos.z + (Math.random() - 0.5) * 3.6
        );
      } else {
        // Cell is unlocked: roam dayroom, yard area, or gather near central table
        const roamSpots = [
          new THREE.Vector3((Math.random() - 0.5) * 9, 0, -14 + Math.random() * 22),
          new THREE.Vector3(p.homeCell.side === 'left' ? -3.2 : 3.2, 0, -4 + (Math.random() - 0.5) * 6),
          p.homeCell.cellExitPos.clone()
        ];
        p.targetPos.copy(roamSpots[Math.floor(Math.random() * roamSpots.length)]);
      }
    }

    // ==========================================
    // 4. GUARD AI (PATROLS & LOCKS / UNLOCKS CELLS)
    // ==========================================
const guardUniformMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.6 });
const visorMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
const visionConeMat = new THREE.MeshBasicMaterial({
color: 0xfacc15, transparent: true, opacity: 0.16, side: THREE.DoubleSide
});
const guards = [];
function spawnGuard(name, startPos, assignedCells) {
const gMesh = createCharacterMesh(guardUniformMat);
gMesh.position.copy(startPos);
// Police cap / visor
const cap = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.48), visorMat);
cap.position.set(0, 1.82, 0.08);
gMesh.add(cap);
// Flashlight / Vision Cone indicator on floor
const coneGeo = new THREE.ConeGeometry(2.6, 7.5, 16, 1, true);
coneGeo.translate(0, -3.75, 0);
coneGeo.rotateX(-Math.PI / 2);
const visionCone = new THREE.Mesh(coneGeo, visionConeMat.clone());
visionCone.position.set(0, 0.15, 0);
gMesh.add(visionCone);
scene.add(gMesh);
guards.push({
name,
mesh: gMesh,
visionCone,
assignedCells,
taskQueue: [],
currentTarget: null,
actionTimer: 0,
patrolIndex: 0,
patrolRoute: [
new THREE.Vector3(assignedCells[0].side === 'left' ? -5.0 : 5.0, 0, -14),
new THREE.Vector3(assignedCells[0].side === 'left' ? -5.0 : 5.0, 0, 6)
]
});
}
spawnGuard('Officer Vance', new THREE.Vector3(-5, 0, -14), cells.filter((c) => c.side === 'left'));
spawnGuard('Officer Miller', new THREE.Vector3(5, 0, 6), cells.filter((c) => c.side === 'right'));
// ==========================================
// 5. SCHEDULE MANAGER (AUTO UNLOCK / LOCKDOWN)
// ==========================================
const schedule = {
mode: 'LOCKDOWN', // 'LOCKDOWN' | 'YARD_TIME'
timer: 4.0,
cycleDuration: 18.0
};
const scheduleBadge = document.getElementById('schedule-badge');
const alertBadge = document.getElementById('alert-badge');
const promptEl = document.getElementById('prompt');
function triggerScheduleChange(newMode) {
schedule.mode = newMode;
schedule.timer = schedule.cycleDuration;
const shouldLock = newMode === 'LOCKDOWN';
scheduleBadge.textContent = shouldLock ? 'SCHEDULE: LOCKDOWN' : 'SCHEDULE: YARD / UNLOCK';
scheduleBadge.style.color = shouldLock ? '#f87171' : '#4ade80';
// Assign each guard to walk cell-by-cell and turn the locks
guards.forEach((g) => {
g.taskQueue = g.assignedCells.map((cell) => ({
cell,
shouldLock
}));
});
}
// Start by dispatching guards to unlock all cells
triggerScheduleChange('YARD_TIME');
// ==========================================
// 6. PLAYER INFILTRATOR CONTROLLER & INPUTS
// ==========================================
const playerMat = new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.5 });
const playerMesh = createCharacterMesh(playerMat);
playerMesh.position.set(0, 0, 10);
scene.add(playerMesh);
const playerState = {
isCrouching: false,
detected: false
};
const keys = {};
window.addEventListener('keydown', (e) => {
keys[e.code] = true;
if (e.code === 'KeyC') {
playerState.isCrouching = !playerState.isCrouching;
}
if (e.code === 'KeyT') {
triggerScheduleChange(schedule.mode === 'LOCKDOWN' ? 'YARD_TIME' : 'LOCKDOWN');
}
if (e.code === 'KeyE') {
// Player manually overrides nearest cell door lock
const nearest = findNearestCell(playerMesh.position, 3.2);
if (nearest) setCellLock(nearest, !nearest.locked);
}
});
window.addEventListener('keyup', (e) => { keys[e.code] = false; });
function findNearestCell(pos, maxDist) {
let best = null;
let bestD = maxDist;
cells.forEach((c) => {
const d = pos.distanceTo(c.guardPanelPos);
if (d < bestD) {
bestD = d;
best = c;
}
});
return best;
}
// ==========================================
// 7. MAIN SIMULATION LOOP
// ==========================================
const clock = new THREE.Clock();
function animate() {
requestAnimationFrame(animate);
const dt = Math.min(clock.getDelta(), 0.05);
// 1. Update Schedule Countdown
schedule.timer -= dt;
if (schedule.timer <= 0) {
triggerScheduleChange(schedule.mode === 'LOCKDOWN' ? 'YARD_TIME' : 'LOCKDOWN');
}
// 2. Smoothly Slide Cell Doors Open / Closed
cells.forEach((c) => {
const targetZ = c.locked ? c.closedZ : c.openZ;
c.doorGroup.position.z = THREE.MathUtils.lerp(c.doorGroup.position.z, targetZ, 6.0 * dt);
});
// 3. Player Movement & Crouch Stealth
const forward = (keys['KeyW'] ? 1 : 0) - (keys['KeyS'] ? 1 : 0);
const right = (keys['KeyD'] ? 1 : 0) - (keys['KeyA'] ? 1 : 0);
const sprint = !!keys['ShiftLeft'] && !playerState.isCrouching;
const moveSpeed = playerState.isCrouching ? 2.6 : (sprint ? 7.8 : 5.0);
const moveDir = new THREE.Vector3(right, 0, -forward);
if (moveDir.lengthSq() > 0) {
moveDir.normalize();
playerMesh.position.addScaledVector(moveDir, moveSpeed * dt);
playerMesh.rotation.y = Math.atan2(moveDir.x, moveDir.z);
}
// Clamp player inside hall bounds
playerMesh.position.x = THREE.MathUtils.clamp(playerMesh.position.x, -12.8, 12.8);
playerMesh.position.z = THREE.MathUtils.clamp(playerMesh.position.z, -19.5, 12.0);
playerMesh.scale.y = THREE.MathUtils.lerp(playerMesh.scale.y, playerState.isCrouching ? 0.58 : 1.0, 10 * dt);
// Show override prompt near any cell door
const nearCell = findNearestCell(playerMesh.position, 3.2);
if (nearCell) {
promptEl.style.display = 'block';
promptEl.textContent = nearCell.locked
? `Press [E] to Unlock Cell #${nearCell.id}`
: `Press [E] to Lock Cell #${nearCell.id}`;
} else {
promptEl.style.display = 'none';
}
// 4. Update Guard AI (Walk to Cell Panel -> Lock/Unlock -> Patrol)
let anyGuardSeesPlayer = false;
guards.forEach((g) => {
if (g.actionTimer > 0) {
// Guard is paused at cell panel turning the lock
g.actionTimer -= dt;
if (g.actionTimer <= 0 && g.currentTarget) {
setCellLock(g.currentTarget.cell, g.currentTarget.shouldLock);
g.currentTarget = null;
}
} else if (g.taskQueue.length > 0 || g.currentTarget) {
if (!g.currentTarget) g.currentTarget = g.taskQueue.shift();
const dest = g.currentTarget.cell.guardPanelPos;
const toDest = new THREE.Vector3().subVectors(dest, g.mesh.position);
if (toDest.length() > 0.35) {
toDest.normalize();
g.mesh.position.addScaledVector(toDest, 3.6 * dt);
g.mesh.rotation.y = Math.atan2(toDest.x, toDest.z);
} else {
// Arrived at cell panel: face cell bars and pause 0.6s to turn lock
const faceCell = new THREE.Vector3().subVectors(g.currentTarget.cell.cellInteriorPos, g.mesh.position);
g.mesh.rotation.y = Math.atan2(faceCell.x, faceCell.z);
g.actionTimer = 0.6;
}
} else {
// Standard Corridor Patrol Loop
const wp = g.patrolRoute[g.patrolIndex];
const toWp = new THREE.Vector3().subVectors(wp, g.mesh.position);
if (toWp.length() > 0.4) {
toWp.normalize();
g.mesh.position.addScaledVector(toWp, 2.5 * dt);
g.mesh.rotation.y = Math.atan2(toWp.x, toWp.z);
} else {
g.patrolIndex = (g.patrolIndex + 1) % g.patrolRoute.length;
}
}
// Vision Cone Line-of-Sight Check against Player
const guardForward = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), g.mesh.rotation.y);
const toPlayer = new THREE.Vector3().subVectors(playerMesh.position, g.mesh.position);
const dist = toPlayer.length();
const detectRange = playerState.isCrouching ? 4.2 : 7.4;
if (dist < detectRange) {
toPlayer.normalize();
const angle = guardForward.angleTo(toPlayer);
if (angle < 0.42) {
anyGuardSeesPlayer = true;
g.visionCone.material.color.setHex(0xff2244);
g.visionCone.material.opacity = 0.35;
} else {
g.visionCone.material.color.setHex(0xfacc15);
g.visionCone.material.opacity = 0.16;
}
} else {
g.visionCone.material.color.setHex(0xfacc15);
g.visionCone.material.opacity = 0.16;
}
});
playerState.detected = anyGuardSeesPlayer;
alertBadge.textContent = anyGuardSeesPlayer ? 'STATUS: SPOTTED!' : 'STATUS: UNDETECTED';
alertBadge.style.background = anyGuardSeesPlayer ? '#7f1d1d' : '#14532d';
alertBadge.style.color = anyGuardSeesPlayer ? '#fca5a5' : '#4ade80';
// 5. Update Prisoner AI (Exit cells when unlocked, return to cells on lockdown)
prisoners.forEach((p) => {
// If lockdown starts while prisoner is outside, immediately send them back inside home cell
if (p.homeCell.locked && Math.abs(p.mesh.position.x) < 8.0) {
p.targetPos.copy(p.homeCell.cellInteriorPos);
}
const toTarget = new THREE.Vector3().subVectors(p.targetPos, p.mesh.position);
if (toTarget.length() > 0.35) {
toTarget.normalize();
p.mesh.position.addScaledVector(toTarget, p.speed * dt);
p.mesh.rotation.y = Math.atan2(toTarget.x, toTarget.z);
} else {
p.waitTimer -= dt;
if (p.waitTimer <= 0) {
pickNextPrisonerTarget(p);
p.waitTimer = 1.5 + Math.random() * 3.0;
}
}
});
// 6. Camera Follow
camera.position.lerp(
new THREE.Vector3(playerMesh.position.x * 0.65, 9.5, playerMesh.position.z + 10.5),
8.0 * dt
);
camera.lookAt(playerMesh.position.x * 0.5, 1.0, playerMesh.position.z - 2.0);
renderer.render(scene, camera);
}
window.addEventListener('resize', () => {
camera.aspect = window.innerWidth / window.innerHeight;
camera.updateProjectionMatrix();
renderer.setSize(window.innerWidth, window.innerHeight);
});
animate();
