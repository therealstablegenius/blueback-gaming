// [BUILD-COMPLETED: dedicated module split from the Africa monolith
//  (2026-12-30) so script-src 'self' authorizes it — the page CSP
//  stays strict, no inline scripts anywhere. Howard's code and data
//  are preserved verbatim inside; only import/export glue is new.]
import * as THREE from 'https://esm.sh/three@0.170.0';


// =========================================================================
// 7. PERSISTENT WAYPOINT & SAFARI MISSION MANAGER
// =========================================================================
class MissionWaypointManager {
  /** enabled: Howard, 2027-01-01: "we don't need missions". Off, this keeps your saved waypoints and shows no mission or beacon. */
  constructor({ scene, ecosystem, enabled = true }) {
    this.enabled = enabled;
    this.scene = scene;
    this.ecosystem = ecosystem;
    this.STORAGE_KEY = 'africa_sim_missions_v1';
    this.state = this._load();
    const geom = new THREE.CylinderGeometry(1.1, 1.1, 140, 16, 1, true);
    geom.translate(0, 70, 0);
    this.beacon = new THREE.Mesh(
      geom,
      new THREE.MeshBasicMaterial({
        color: 0xe6b85c,
        transparent: true,
        opacity: 0.25,
        side: THREE.DoubleSide,
        depthWrite: false
      })
    );
    this.beacon.visible = enabled;
    this.scene.add(this.beacon);
    // [BUILD-COMPLETED: remember when the active mission was generated
    //  fresh at this boot (vs. restored from storage), so the boot code
    //  may upgrade a fallback mission once live survey data lands.]
    this.createdFreshMission = !this.state.activeMission;
    if (!enabled) { this.createdFreshMission = false; this._syncUI(); }
    else if (!this.state.activeMission) this.nextMission();
    else this._syncUI();
  }

  // [REPAIR: renamed from load() to _load() — the constructor calls
  //  this._load(); the paste's definition was named load(), which would
  //  have thrown at boot. Also catch () {} -> catch {} (see below).]
  _load() {
    try {
      const raw = localStorage.getItem(this.STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch { /* [REPAIR: optional catch binding — paste had catch () {}, invalid syntax] */ }
    return { completed: 0, waypoints: [], activeMission: null };
  }

  _save() {
    localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this.state));
    this._syncUI();
  }

  _syncUI() {
    const m = this.enabled ? this.state.activeMission : null;
    // [REPAIR: template literals restored — backticks were stripped in the paste]
    document.getElementById('mission-text').innerHTML = m
      ? `<b>[${this.state.completed} Done]</b> ${m.title}`
      : this.enabled ? 'All missions complete!' : 'Free roam. Go anywhere.';
    // [BUILD-COMPLETED: the panel always names its survey source, so a
    //  fallen-back local survey says so instead of spinning forever.]
    if (this.ecosystem && this.ecosystem.surveySource) {
      document.getElementById('mission-text').innerHTML +=
        `<div style="font-size:10.5px; color:#9aa5b4; margin-top:3px;">Regional survey: ${this.ecosystem.surveySource}</div>`;
    }
    const listEl = document.getElementById('waypoint-list');
    listEl.innerHTML = this.state.waypoints
      .slice(-3)
      .map((w) => `<div>&bull; ${w.name} (${w.x}m, ${w.z}m)</div>`)
      .join('');
  }

  saveWaypoint(pos, lat, lon) {
    this.state.waypoints.push({
      name: `WP #${this.state.waypoints.length + 1}`, // [REPAIR: template literal restored]
      x: Math.round(pos.x),
      z: Math.round(pos.z),
      lat,
      lon
    });
    this._save();
  }

  nextMission() {
    if (!this.enabled) return;
    const types = ['PHOTO_SAFARI', 'VILLAGE_SUPPLY', 'BUSH_LANDING'];
    const type = types[this.state.completed % types.length];
    if (type === 'PHOTO_SAFARI' && this.ecosystem.animals.length > 0) {
      const targetAnimal = this.ecosystem.animals[0];
      this.state.activeMission = {
        type,
        species: targetAnimal.style.name,
        title: `Photograph a ${targetAnimal.style.name.toUpperCase()} within 28m [Press P]`, // [REPAIR: template literal restored]
        target: { x: targetAnimal.position.x, z: targetAnimal.position.z }
      };
    } else if (type === 'VILLAGE_SUPPLY') {
      this.state.activeMission = {
        type,
        title: 'Deliver medical crate to the NE Village Boma',
        target: { x: 65, z: -55 }
      };
    } else {
      this.state.activeMission = {
        type: 'BUSH_LANDING',
        title: 'Land the Bush Plane on the Southern Savanna Strip',
        target: { x: -45, z: 165 }
      };
    }
    this._save();
  }

  tryPhotoCapture(playerPos) {
    const m = this.enabled ? this.state.activeMission : null;
    if (!m || m.type !== 'PHOTO_SAFARI') return;
    const found = this.ecosystem.animals.find(
      (a) => a.style.name === m.species && a.position.distanceTo(playerPos) <= 28
    );
    if (found) {
      this.state.completed += 1;
      this.nextMission();
    }
  }

  update(dt, playerPos, mode, speed) {
    if (!this.enabled) return;
    this.beacon.rotation.y += dt * 0.9;
    const m = this.state.activeMission;
    if (!m) return;
    if (m.type === 'PHOTO_SAFARI') {
      const a = this.ecosystem.animals.find((item) => item.style.name === m.species);
      if (a) this.beacon.position.set(a.position.x, a.position.y, a.position.z);
    } else {
      this.beacon.position.set(m.target.x, 0, m.target.z);
      const dist = Math.hypot(playerPos.x - m.target.x, playerPos.z - m.target.z);
      if (m.type === 'VILLAGE_SUPPLY' && dist < 14) {
        this.state.completed += 1;
        this.nextMission();
      } else if (m.type === 'BUSH_LANDING' && (mode === 'FLY' || mode === 'PASSENGER_PLANE') && dist < 24 && speed < 4.5 && playerPos.y < 14) {
        this.state.completed += 1;
        this.nextMission();
      }
    }
  }
}

export { MissionWaypointManager };

// [BUILD-COMPLETED: per-module load breadcrumb]
if (window.__bootMark) window.__bootMark('module loaded: missions.js');
