// ============================================================================
// IN THE MARGIN — range-beacons.js (Howard-supplied module).
// Integrated AS SOURCE TEXT from vendor/MandingoSummitBeacons.js: volumetric light-pillar summit beacons (Fouta/Nimba/Loma), capture radius, compass HUD with heading + max-altitude record + per-peak SYNCED pips, beacon chime on capture.
// STATUS: integrated, NOT run-tested — pending Howard run approval for his
// supplied code. Statically syntax-checked only. See BUILD-REPORT.md.
// ============================================================================
// MandingoSummitBeacons.js
import * as THREE from './three.module.js';

export class MandingoSummitBeacons {
  constructor(scene, terrainField, audioEngine) {
    this.scene = scene;
    this.terrain = terrainField;
    this.audio = audioEngine;
    this.maxAltitudeRecorded = 0;

    this.peaks = [
      { id: 'FOUTA', name: 'MT TRUTH', x: 0, z: -1100, color: 0xe89b54, captured: false },
      { id: 'NIMBA', name: 'MT PROSPECT', x: 0, z: 0, color: 0xff5e4d, captured: false },
      { id: 'LOMA',  name: 'MT INDEPENDENCE', x: 0, z: 1150, color: 0x4cd97b, captured: false }
    ];

    this._buildBeacons();
    this._buildCompassHUD();
  }

  _buildBeacons() {
    this.beaconMeshes = [];
    const beamGeo = new THREE.CylinderGeometry(0.6, 2.2, 220, 16, 1, true);
    beamGeo.translate(0, 110, 0);

    const ringGeo = new THREE.TorusGeometry(4.5, 0.18, 8, 32);
    ringGeo.rotateX(Math.PI / 2);

    this.peaks.forEach((peak) => {
      const y = this.terrain.sample(peak.x, peak.z);
      peak.y = y;

      const beamMat = new THREE.MeshBasicMaterial({
        color: peak.color,
        transparent: true,
        opacity: 0.28,
        side: THREE.DoubleSide,
        depthWrite: false
      });
      const beam = new THREE.Mesh(beamGeo, beamMat);
      beam.position.set(peak.x, y, peak.z);

      const ringMat = new THREE.MeshBasicMaterial({ color: peak.color });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.position.set(peak.x, y + 1.2, peak.z);

      this.scene.add(beam, ring);
      this.beaconMeshes.push({ peak, beam, ring });
    });
  }

  _buildCompassHUD() {
    const bar = document.createElement('div');
    bar.id = 'expedition-compass';
    bar.style.cssText = `
      position: fixed; top: 16px; left: 50%; transform: translateX(-50%);
      width: 440px; background: rgba(12, 14, 18, 0.84);
      border: 1px solid rgba(212, 138, 76, 0.45); padding: 8px 14px;
      font-family: 'Courier New', monospace; font-size: 11px; color: #e6e2d8;
      z-index: 12; backdrop-filter: blur(6px); pointer-events: none;
    `;
    bar.innerHTML = `
      <div style="display:flex; justify-content:space-between; margin-bottom:4px;">
        <span id="cmp-heading">HDG 000° N</span>
        <span id="cmp-record" style="color:#e89b54;">MAX ALT: 0 m</span>
      </div>
      <div id="cmp-beacons" style="display:flex; justify-content:space-between; border-top:1px solid #2b2f36; padding-top:4px;"></div>
    `;
    document.body.appendChild(bar);
    this.headingEl = document.getElementById('cmp-heading');
    this.recordEl = document.getElementById('cmp-record');
    this.beaconsEl = document.getElementById('cmp-beacons');
  }

  update(elapsed, player) {
    const currentAlt = Math.round(player.pos.y + 950);
    if (currentAlt > this.maxAltitudeRecorded) {
      this.maxAltitudeRecorded = currentAlt;
    }

    // Compass Heading (0° = North / +Z or -Z depending on convention; here -Z is Northward camera forward)
    let deg = Math.round(((180 - player.yaw * 180 / Math.PI) % 360 + 360) % 360); // north is +Z, toward the range
    const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
    const cardinal = dirs[Math.round(deg / 45) % 8];
    this.headingEl.textContent = `HDG ${String(deg).padStart(3, '0')}° ${cardinal}`;
    this.recordEl.textContent = `PEAK RECORD: ${this.maxAltitudeRecorded} m`;

    // Animate Beacons & Check Capture Proximity
    let statusHTML = '';
    this.beaconMeshes.forEach(({ peak, beam, ring }) => {
      ring.rotation.z = elapsed * 1.4;
      ring.position.y = peak.y + 1.2 + Math.sin(elapsed * 2.5) * 0.4;

      const dist = Math.hypot(player.pos.x - peak.x, player.pos.z - peak.z);
      if (!peak.captured && dist < 14.0 && Math.abs(player.pos.y - peak.y) < 18.0) {
        peak.captured = true;
        beam.material.color.setHex(0x4cd97b);
        ring.material.color.setHex(0x4cd97b);
        beam.material.opacity = 0.5;
        this.audio.playBeaconChime();
      }

      const tag = peak.captured ? '✓ SYNCED' : `${Math.round(dist)}m`;
      const col = peak.captured ? '#4cd97b' : '#ccc';
      statusHTML += `<span style="color:${col}">${peak.name}: <b>${tag}</b></span>`;
    });

    this.beaconsEl.innerHTML = statusHTML;
  }
}
