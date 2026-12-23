// ============================================================================
// IN THE MARGIN — Mandingo Player Skills (Howard-supplied progression layer).
// Integrated AS SOURCE TEXT from vendor/MandingoPlayerSkills.js: four mastery
// disciplines, XP from real play, four tiers of passive physics multipliers,
// three active abilities (Z Flare / X Updraft Pulse / C Adrenaline Surge),
// Tab skill-matrix modal, hotbar with cooldowns.
// TEMPLATE-LITERAL NOTE: the paste arrived with template-literal damage in
// _renderModal and the hotbar cooldown lines; those template literals were
// reconstructed faithfully in the saved vendor file and are carried over here.
// PERSISTENCE NOTE: this module keeps its OWN localStorage store
// (mandingo_expedition_skills_v1) — skills XP/levels/beacon-sync count only.
// The game's Ledger progress (climbed peaks, margin entry) lives in the
// separate store inTheMargin.save.v1 (js/save.js). The two stores are
// distinct and labeled; neither overwrites the other.
// STATUS: integrated, NOT run-tested — pending Howard's run approval.
// ============================================================================
// MandingoPlayerSkills.js
import * as THREE from './three.module.js';

export class MandingoPlayerSkills {
  constructor(scene, terrainField, audioEngine) {
    this.scene = scene;
    this.terrain = terrainField;
    this.audio = audioEngine;
    this.storageKey = 'mandingo_expedition_skills_v1';

    // Progression State
    this.state = this._loadState() || {
      crag: { xp: 0, level: 1, name: 'Crag & Ironcraft' },
      aero: { xp: 0, level: 1, name: 'Aero-Thermal Flight' },
      endurance: { xp: 0, level: 1, name: 'High-Altitude Endurance' },
      pathfinder: { xp: 0, level: 1, name: 'Pathfinder & Survey' },
      beaconsSynced: 0
    };

    // Active Gear Cooldowns (seconds)
    this.cooldowns = {
      flare: 0,      // [Z] Surveyor's Flare
      thermal: 0,    // [X] Updraft Pulse
      adrenaline: 0  // [C] Adrenaline Surge
    };

    this.flares = [];
    this._initFlarePool();
    this._initHUD();
    this._bindInputs();
  }

  _loadState() {
    try {
      const raw = localStorage.getItem(this.storageKey);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  _saveState() {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(this.state));
    } catch { /* ignore storage quota errors */ }
  }

  // ==========================================================================
  // 1. COMPUTED PHYSICS MULTIPLIERS (Read by Traversal, Paraglider & Core)
  // ==========================================================================
  getModifiers() {
    const cLv = this.state.crag.level;
    const aLv = this.state.aero.level;
    const eLv = this.state.endurance.level;
    const pLv = this.state.pathfinder.level;

    return {
      // Crag & Ironcraft
      screeGripBonus: cLv >= 2 ? 0.22 : 0.0,
      grappleRange: cLv >= 3 ? 95.0 : 75.0,
      grappleSpeedMult: cLv >= 3 ? 1.45 : 1.0,
      climbStaminaMult: cLv >= 4 ? 0.4 : 1.0,

      // Aero-Thermal Flight
      thermalLiftMult: aLv >= 2 ? 1.28 : 1.0,
      maxGlideSpeed: aLv >= 3 ? 34.0 : 28.0,
      hasThermalPulse: aLv >= 4,

      // High-Altitude Endurance
      windResistanceMult: eLv >= 2 ? 0.5 : 1.0,
      hypoxiaDrainMult: eLv >= 3 ? 0.35 : 1.0,
      hasAdrenaline: eLv >= 4,

      // Pathfinder & Survey
      hasFlare: pLv >= 2,
      xpGainMult: pLv >= 3 ? 1.3 : 1.0,
      maxPitons: pLv >= 4 ? 99 : 24
    };
  }

  // ==========================================================================
  // 2. XP & LEVEL-UP ENGINE
  // ==========================================================================
  awardXP(branchKey, amount) {
    const branch = this.state[branchKey];
    if (!branch || branch.level >= 4) return;

    const mult = this.getModifiers().xpGainMult;
    branch.xp += amount * mult;

    const nextThreshold = branch.level * 100;
    if (branch.xp >= nextThreshold) {
      branch.xp -= nextThreshold;
      branch.level++;
      this._showToast(`SKILL UP: ${branch.name.toUpperCase()} — TIER ${branch.level}`);
      if (this.audio && this.audio.playBeaconChime) this.audio.playBeaconChime();
      this._saveState();
    }
  }

  // ==========================================================================
  // 3. ACTIVE EXPEDITION GEAR ABILITIES ([Z], [X], [C])
  // ==========================================================================
  _initFlarePool() {
    const geo = new THREE.SphereGeometry(0.45, 8, 8);
    const mat = new THREE.MeshBasicMaterial({ color: 0xff6b3d });
    for (let i = 0; i < 6; i++) {
      const mesh = new THREE.Mesh(geo, mat);
      const light = new THREE.PointLight(0xff7b47, 0, 180);
      mesh.add(light);
      mesh.visible = false;
      this.scene.add(mesh);
      this.flares.push({ mesh, light, vel: new THREE.Vector3(), life: 0 });
    }
  }

  triggerFlare(player, camera) {
    const mods = this.getModifiers();
    if (!mods.hasFlare) {
      this._showToast('LOCKED: Reach Pathfinder Tier 2 for Surveyor Flares');
      return;
    }
    if (this.cooldowns.flare > 0) return;

    const slot = this.flares.find((f) => f.life <= 0);
    if (!slot) return;

    const dir = new THREE.Vector3(0, 0.35, -1).applyQuaternion(camera.quaternion).normalize();
    slot.mesh.position.copy(player.pos).add(new THREE.Vector3(0, 0.5, 0));
    slot.vel.copy(dir).multiplyScalar(42.0);
    slot.life = 14.0;
    slot.mesh.visible = true;
    slot.light.intensity = 4.5;

    this.cooldowns.flare = 8.0;
    this._showToast('SURVEYOR FLARE LAUNCHED');
  }

  triggerThermalPulse(player, paraglider) {
    const mods = this.getModifiers();
    if (!mods.hasThermalPulse) {
      this._showToast('LOCKED: Reach Aero-Thermal Tier 4 for Updraft Pulse');
      return;
    }
    if (!paraglider || !paraglider.deployed) {
      this._showToast('DEPLOY PARAGLIDER [V] TO USE UPDRAFT PULSE');
      return;
    }
    if (this.cooldowns.thermal > 0) return;

    player.vel.y = Math.max(player.vel.y + 14.5, 16.0);
    this.cooldowns.thermal = 12.0;
    this._showToast('THERMAL UPDRAFT PULSE (+14.5 m/s)');
  }

  triggerAdrenaline(player) {
    const mods = this.getModifiers();
    if (!mods.hasAdrenaline) {
      this._showToast('LOCKED: Reach Endurance Tier 4 for Adrenaline Surge');
      return;
    }
    if (this.cooldowns.adrenaline > 0) return;

    player.stamina = Math.min(100, player.stamina + 65);
    this.cooldowns.adrenaline = 18.0;
    this._showToast('ADRENALINE SURGE: +65% STAMINA & O2');
  }

  // ==========================================================================
  // 4. HUD: ACTIVE GEAR HOTBAR, TOAST NOTIFICATIONS & [TAB] SKILL MATRIX
  // ==========================================================================
  _initHUD() {
    // Bottom-Right Active Gear Hotbar
    const hotbar = document.createElement('div');
    hotbar.id = 'gear-hotbar';
    hotbar.style.cssText = `
      position: fixed; bottom: 16px; right: 16px; z-index: 14;
      display: flex; gap: 8px; font-family: 'Courier New', monospace; font-size: 11px;
    `;
    hotbar.innerHTML = `
      <div id="slot-z" style="background:rgba(12,14,18,0.85); border:1px solid #444; padding:8px 10px; min-width:110px;">
        <div style="color:#e89b54; font-weight:bold;">[Z] FLARE</div>
        <div id="cd-z" style="color:#aaa;">TIER 2 PATH</div>
      </div>
      <div id="slot-x" style="background:rgba(12,14,18,0.85); border:1px solid #444; padding:8px 10px; min-width:110px;">
        <div style="color:#e89b54; font-weight:bold;">[X] UPDRAFT</div>
        <div id="cd-x" style="color:#aaa;">TIER 4 AERO</div>
      </div>
      <div id="slot-c" style="background:rgba(12,14,18,0.85); border:1px solid #444; padding:8px 10px; min-width:110px;">
        <div style="color:#e89b54; font-weight:bold;">[C] SURGE</div>
        <div id="cd-c" style="color:#aaa;">TIER 4 ENDUR</div>
      </div>
      <div style="background:rgba(12,14,18,0.85); border:1px solid #e89b54; padding:8px 10px; cursor:pointer;" id="btn-skill-toggle">
        <div style="color:#4cd97b; font-weight:bold;">[TAB] SKILLS</div>
        <div style="color:#fff;">KIT MATRIX</div>
      </div>
    `;
    document.body.appendChild(hotbar);

    // Center Toast Banner
    const toast = document.createElement('div');
    toast.style.cssText = `
      position: fixed; top: 82px; left: 50%; transform: translateX(-50%);
      background: rgba(15, 20, 26, 0.92); border: 1px solid #4cd97b;
      color: #4cd97b; padding: 6px 16px; font-family: 'Courier New', monospace;
      font-size: 12px; font-weight: bold; z-index: 25; display: none;
    `;
    document.body.appendChild(toast);
    this.toastEl = toast;

    // Full Skill & Gear Modal ([TAB])
    const modal = document.createElement('div');
    modal.id = 'skill-modal';
    modal.style.cssText = `
      position: fixed; inset: 0; background: rgba(8, 10, 14, 0.9);
      z-index: 30; display: none; align-items: center; justify-content: center;
      font-family: 'Courier New', monospace; color: #e6e2d8;
    `;
    modal.innerHTML = `
      <div style="width: 720px; background: #11141a; border: 1px solid #e89b54; padding: 22px;">
        <div style="display:flex; justify-content:space-between; border-bottom:1px solid #333; padding-bottom:10px; margin-bottom:14px;">
          <h2 style="font-size:15px; color:#e89b54; letter-spacing:1.5px;">MANDINGO EXPEDITION KIT & MASTERY MATRIX</h2>
          <span style="font-size:12px; color:#aaa;">[TAB] CLOSE</span>
        </div>
        <div id="skill-grid" style="display:grid; grid-template-columns:1fr 1fr; gap:14px;"></div>
      </div>
    `;
    document.body.appendChild(modal);
    this.modalEl = modal;
    this.gridEl = document.getElementById('skill-grid');
  }

  _showToast(msg) {
    this.toastEl.textContent = msg;
    this.toastEl.style.display = 'block';
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => {
      this.toastEl.style.display = 'none';
    }, 2800);
  }

  _bindInputs() {
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Tab') {
        e.preventDefault();
        const isOpen = this.modalEl.style.display === 'flex';
        this.modalEl.style.display = isOpen ? 'none' : 'flex';
        if (!isOpen) this._renderModal();
      }
      if (!document.pointerLockElement) return;
      if (e.code === 'KeyZ' && this._refs) this.triggerFlare(this._refs.player, this._refs.camera);
      if (e.code === 'KeyX' && this._refs) this.triggerThermalPulse(this._refs.player, this._refs.paraglider);
      if (e.code === 'KeyC' && this._refs) this.triggerAdrenaline(this._refs.player);
    });
  }

  bindSystems(player, camera, traversal, rappel, paraglider, beacons) {
    this._refs = { player, camera, traversal, rappel, paraglider, beacons };
  }

  _renderModal() {
    const tiers = {
      crag: ['T1: Iron Piton & Grapple', 'T2: Carbide Crampons (+Scree Grip)', 'T3: Pneumatic Winch (95m Range)', 'T4: Titanium Micro-Piton (-60% Drain)'],
      aero: ['T1: 7-Cell Canopy', 'T2: Lift Variometer (+28% Thermal)', 'T3: Carbon Speed-Bar (34 m/s)', 'T4: Active Updraft Pulse [KeyX]'],
      endurance: ['T1: Base Acclimatization', 'T2: Harmattan Bracing (-50% Wind)', 'T3: Hypoxic Lungs (-65% O2 Drain)', 'T4: Active Adrenaline Surge [KeyC]'],
      pathfinder: ['T1: Magnetic Compass', 'T2: Active Surveyor Flare [KeyZ]', 'T3: Geodetic Altimeter (+30% XP)', 'T4: Master Kit (99 Pitons)']
    };

    let html = '';
    for (const [key, data] of Object.entries(this.state)) {
      if (typeof data !== 'object') continue;
      const pct = data.level >= 4 ? 100 : Math.round((data.xp / (data.level * 100)) * 100);
      const listHTML = tiers[key].map((t, idx) => {
        const unlocked = data.level >= idx + 1;
        return `<div style="font-size:11px; color:${unlocked ? '#4cd97b' : '#666'}; margin:3px 0;">${unlocked ? '✓' : '○'} ${t}</div>`;
      }).join('');
      html += `
        <div style="background:#171b22; border:1px solid #2b313c; padding:12px;">
          <div style="display:flex; justify-content:space-between; font-size:12px; font-weight:bold; color:#e89b54;">
            <span>${data.name.toUpperCase()}</span>
            <span>LV ${data.level}/4</span>
          </div>
          <div style="width:100%; height:4px; background:#252a33; margin:6px 0 8px;">
            <div style="width:${pct}%; height:100%; background:#4cd97b;"></div>
          </div>
          ${listHTML}
        </div>
      `;
    }
    this.gridEl.innerHTML = html;
  }

  // ==========================================================================
  // 5. REAL-TIME PROGRESSION TRACKING & FLARE PHYSICS
  // ==========================================================================
  update(dt, player, traversal, rappel, paraglider, beacons, activeWind) {
    const mods = this.getModifiers();

    // 1. Apply Live Gear Upgrades to Subsystems
    if (traversal) {
      traversal.maxGrappleRange = mods.grappleRange;
      traversal.maxPitons = mods.maxPitons;
    }

    // 2. Passive XP Accumulation from Player Actions
    if (traversal && (traversal.isClimbing || traversal.grappleState !== 'IDLE')) {
      this.awardXP('crag', 14.0 * dt);
    }
    if (rappel && rappel.isRappelling) {
      this.awardXP('crag', 12.0 * dt);
    }
    if (paraglider && paraglider.deployed) {
      this.awardXP('aero', 16.0 * dt);
    }
    if (player.pos.y > 380 || activeWind.length() > 22.0) {
      this.awardXP('endurance', 10.0 * dt);
    }
    if (Math.hypot(player.vel.x, player.vel.z) > 3.0) {
      this.awardXP('pathfinder', 4.5 * dt);
    }

    // Bonus XP when capturing a new Summit Beacon
    if (beacons) {
      const capturedCount = beacons.peaks.filter((p) => p.captured).length;
      if (capturedCount > this.state.beaconsSynced) {
        this.state.beaconsSynced = capturedCount;
        this.awardXP('pathfinder', 150);
        this.awardXP('endurance', 100);
        this._saveState();
      }
    }

    // 3. Update Active Ability Cooldowns & Hotbar UI
    for (const k of Object.keys(this.cooldowns)) {
      if (this.cooldowns[k] > 0) this.cooldowns[k] = Math.max(0, this.cooldowns[k] - dt);
    }
    document.getElementById('cd-z').textContent = !mods.hasFlare
      ? 'TIER 2 PATH'
      : this.cooldowns.flare > 0 ? `${this.cooldowns.flare.toFixed(1)}s` : 'READY';
    document.getElementById('cd-x').textContent = !mods.hasThermalPulse
      ? 'TIER 4 AERO'
      : this.cooldowns.thermal > 0 ? `${this.cooldowns.thermal.toFixed(1)}s` : 'READY';
    document.getElementById('cd-c').textContent = !mods.hasAdrenaline
      ? 'TIER 4 ENDUR'
      : this.cooldowns.adrenaline > 0 ? `${this.cooldowns.adrenaline.toFixed(1)}s` : 'READY';

    // 4. Step Airborne Surveyor Flares
    for (const f of this.flares) {
      if (f.life <= 0) continue;
      f.life -= dt;
      f.vel.y -= 9.8 * dt; // Slow parachute flare descent
      f.vel.x += activeWind.x * 0.15 * dt;
      f.vel.z += activeWind.z * 0.15 * dt;
      f.mesh.position.addScaledVector(f.vel, dt);
      const gY = this.terrain.sample(f.mesh.position.x, f.mesh.position.z);
      if (f.mesh.position.y < gY + 0.5) {
        f.mesh.position.y = gY + 0.5;
        f.vel.set(0, 0, 0);
      }
      if (f.life <= 0) {
        f.mesh.visible = false;
        f.light.intensity = 0;
      }
    }
  }
}
