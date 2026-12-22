/**
 * ProximityDialogueManager.js
 * Zero-Allocation Spatial Trigger & Priority Cooldown Engine
 * Automatically fires spatialized voice + synced HUD subtitles when the player enters 3D zones.
 */
import * as THREE from './three.module.js';

export const DIALOGUE_PRIORITY = Object.freeze({
    AMBIENT: 1,     // Street chatter, distant warnings (yields to higher priority)
    MISSION: 2,     // Task updates, cache proximity cues
    BOSS_EVENT: 3   // Immediate interrupt (e.g., Howard ambush, Truth Ave extraction)
});

export class ProximityDialogueManager {
    constructor(vocalSynth, subtitleHUD, spatialEmitter = null) {
        this.synth = vocalSynth;
        this.hud = subtitleHUD;
        this.emitter = spatialEmitter;

        this.zones = [];
        this.activeZoneId = null;
        this.activePriority = 0;
        this.globalCooldown = 0.0;

        // Pre-allocated math vectors (Zero GC pressure in 120Hz loop)
        this._zoneWorldPos = new THREE.Vector3();
    }

    /**
     * Register a 3D dialogue trigger zone (static landmark OR moving NPC/Boss mesh)
     * @param {Object} config
     */
    registerZone(config) {
        const obj = config.anchor.isObject3D ? config.anchor : new THREE.Object3D(); if (!config.anchor.isObject3D) obj.position.copy(config.anchor);
        this.zones.push({
            obj,
            id: config.id,
            speaker: config.speaker || 'UNKNOWN',
            anchor: config.anchor,             // THREE.Vector3 OR THREE.Object3D (tracks moving bosses)
            radiusSq: (config.radius || 8.0) ** 2,
            exitRadiusSq: ((config.radius || 8.0) * 1.35) ** 2, // Hysteresis prevents boundary jitter
            lines: config.lines,               // Array of strings (cycles or picks randomly)
            voiceProfile: config.voiceProfile,
            priority: config.priority ?? DIALOGUE_PRIORITY.AMBIENT,
            cooldownSeconds: config.cooldownSeconds ?? 25.0,
            oneShot: config.oneShot ?? false,
            requiresLineOfSight: config.requiresLineOfSight ?? false,

            // Runtime state
            cooldownRemaining: 0.0,
            lineIndex: 0,
            hasFired: false,
            playerInside: false
        });
    }

    /**
     * Main 60Hz/120Hz deterministic check (Call inside requestAnimationFrame)
     * @param {number} dt - Delta time in seconds
     * @param {THREE.Vector3} playerPos - Player world coordinates
     * @param {Function} losCheckFn - Optional (originVec3, targetVec3) => boolean raycast check
     */
    update(dt, playerPos, losCheckFn = null) {
        const step = Math.min(dt, 0.05);
        this.globalCooldown = Math.max(0.0, this.globalCooldown - step);

        if (!this.synth.isSpeaking) {
            this.activeZoneId = null;
            this.activePriority = 0;
        }

        for (let i = 0; i < this.zones.length; i++) {
            const z = this.zones[i];

            if (z.oneShot && z.hasFired) continue;
            if (z.cooldownRemaining > 0.0) {
                z.cooldownRemaining = Math.max(0.0, z.cooldownRemaining - step);
            }

            // Resolve static Vector3 OR dynamic moving boss/NPC Object3D
            if (z.anchor.isObject3D) {
                z.anchor.getWorldPosition(this._zoneWorldPos);
            } else {
                this._zoneWorldPos.copy(z.anchor);
            }

            const distSq = playerPos.distanceToSquared(this._zoneWorldPos);

            // Hysteresis exit check: player must leave wider radius before re-arming entry
            if (z.playerInside) {
                if (distSq > z.exitRadiusSq) {
                    z.playerInside = false;
                }
                continue;
            }

            // Entry threshold check
            if (distSq <= z.radiusSq) {
                z.playerInside = true;

                if (z.cooldownRemaining > 0.0 || this.globalCooldown > 0.0) continue;

                // Yield if another line of equal or higher priority is currently playing
                if (this.synth.isSpeaking && z.priority <= this.activePriority) continue;

                // Optional wall line-of-sight check
                if (z.requiresLineOfSight && losCheckFn && !losCheckFn(playerPos, this._zoneWorldPos)) {
                    continue;
                }

                this._fireZone(z);
            }
        }
    }

    _fireZone(zone) {
        const text = zone.lines[zone.lineIndex];
        zone.lineIndex = (zone.lineIndex + 1) % zone.lines.length;
        zone.hasFired = true;
        zone.cooldownRemaining = zone.cooldownSeconds;

        this.activeZoneId = zone.id;
        this.activePriority = zone.priority;
        this.globalCooldown = 1.2; // Minimum spacing between distinct triggers

        // Anchor 3D spatial panner to this zone's Object3D if provided
        this.activeAnchor = zone.obj;

        if (this.synth.isSpeaking) { this.synth.stop(); this.hud.clear(); } // a higher priority line cuts the one playing
        const timing = this.synth.speakPhrase(text, zone.voiceProfile, () => {
            if (this.activeZoneId === zone.id) {
                this.activeZoneId = null;
                this.activePriority = 0;
            }
        });

        this.hud.schedulePhrase(zone.speaker, text, timing.startTime, timing.wordStep, 1.5);
    }
}
