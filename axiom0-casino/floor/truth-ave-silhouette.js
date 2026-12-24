/**
 * SilhouetteDialogueCore.js
 * Deterministic 3D Conversational Body Language for Faceless / Stylized Rigs
 * Inputs: Player 3D position, pre-recorded Audio/Synth envelope, and Game State Triggers.
 * Zero dependencies on microphones, LLMs, or facial morph targets.
 */
import * as THREE from './three.module.js';

export const STANCE_STATES = Object.freeze({
    IDLE_PATROL: 0,     // Relaxed weight shift, ambient breathing
    ALERT_LOCK: 1,      // Player entered interaction radius; torso squares up
    SPEAKING_CADENCE: 2,// Audio/text active; rhythmic chest/head & gesture beats
    AGITATED_WARN: 3    // Player too close or hostile; aggressive forward lean
});

export class SilhouetteDialogueCore {
    constructor(rig, visorOrChestMaterial = null) {
        /**
         * rig: { root, spine, chest, head, leftShoulder, rightShoulder }
         * visorOrChestMaterial: Optional MeshStandardMaterial with emissiveIntensity for vocal light pulse
         */
        this.rig = rig;
        this.emissiveMat = visorOrChestMaterial;

        this.state = STANCE_STATES.IDLE_PATROL;
        this.stateTime = 0.0;
        this.breathPhase = 0.0;

        // Critically damped spring states (Position & Velocity)
        this.springs = {
            rootYaw:    { x: 0, v: 0 },
            spinePitch: { x: 0, v: 0 },
            spineRoll:  { x: 0, v: 0 },
            headPitch:  { x: 0, v: 0 },
            headYaw:    { x: 0, v: 0 },
            shoulderL:  { x: 0, v: 0 },
            shoulderR:  { x: 0, v: 0 }
        };

        // Audio / Syllable Envelope Tracking
        this.analyser = null;
        this.freqData = new Uint8Array(64);
        this.prevEnergy = 0.0;
        this.beatCooldown = 0.0;

        // Pre-allocated vectors (Zero GC pressure)
        this._toPlayer = new THREE.Vector3();
        this._charPos = new THREE.Vector3();
    }

    /**
     * Optional: Bind Web Audio AnalyserNode from pre-recorded voice lines or procedural Web Audio synth
     */
    bindPlaybackAudio(analyserNode) {
        this.analyser = analyserNode;
        this.analyser.fftSize = 128;
        this.freqData = new Uint8Array(this.analyser.frequencyBinCount);
    }

    setState(newState) {
        if (this.state === newState) return;
        this.state = newState;
        this.stateTime = 0.0;

        // Physical snap impulse on state transition
        if (newState === STANCE_STATES.ALERT_LOCK) {
            this.springs.headPitch.v -= 1.4; // Sharp acknowledgement nod
        } else if (newState === STANCE_STATES.AGITATED_WARN) {
            this.springs.spinePitch.v += 1.8; // Aggressive forward lunge
        }
    }

    _stepSpring(s, target, stiffness, damping, dt) {
        const accel = (target - s.x) * stiffness - s.v * damping;
        s.v += accel * dt;
        s.x += s.v * dt;
        return s.x;
    }

    /**
     * Main 60Hz/120Hz Simulation Step
     * @param {number} dt - Delta time in seconds
     * @param {THREE.Vector3} playerPos - Player world coordinates
     * @param {boolean} isLinePlaying - True while dialogue audio or subtitle typewriter is active
     * @param {number} manualEnvelope - Optional [0..1] amplitude if driving from text/WebAudio synth
     */
    update(dt, playerPos, isLinePlaying = false, manualEnvelope = 0.0) {
        const step = Math.min(dt, 0.05);
        this.stateTime += step;
        this.beatCooldown = Math.max(0.0, this.beatCooldown - step);

        // 1. Measure Spatial Proxemics (Distance & Angle to Player)
        this.rig.root.getWorldPosition(this._charPos);
        this._toPlayer.subVectors(playerPos, this._charPos);
        const dist = Math.hypot(this._toPlayer.x, this._toPlayer.z);
        const worldAngleToPlayer = Math.atan2(this._toPlayer.x, this._toPlayer.z);

        // 2. Automatic Proxemic State Transitions
        if (dist < 1.6) {
            this.setState(STANCE_STATES.AGITATED_WARN); // Personal space breached
        } else if (isLinePlaying) {
            this.setState(STANCE_STATES.SPEAKING_CADENCE);
        } else if (dist < 6.5) {
            this.setState(STANCE_STATES.ALERT_LOCK);
        } else {
            this.setState(STANCE_STATES.IDLE_PATROL);
        }

        // 3. Extract Vocal Beat Envelope (From Audio Analyser OR Text Typewriter Pulse)
        const energy = this._sampleVocalEnergy(isLinePlaying, manualEnvelope);
        const energyDelta = energy - this.prevEnergy;
        this.prevEnergy = energy;

        // Trigger physical syllable beat impulse on stressed vocal peaks
        if (isLinePlaying && energyDelta > 0.12 && energy > 0.3 && this.beatCooldown <= 0.0) {
            this.beatCooldown = 0.26;
            this.springs.headPitch.v += energy * 1.9;      // Crisp downward emphasis nod
            this.springs.spineRoll.v += (Math.random() - 0.5) * 1.2; // Subtle torso sway
            this.springs.shoulderR.v -= energy * 1.4;      // Shoulder punctuation
        }

        // 4. Solve Full-Body Silhouette Targets
        this._solveSilhouetteKinematics(worldAngleToPlayer, dist, energy, step);
    }

    _sampleVocalEnergy(isLinePlaying, manualEnvelope) {
        if (!isLinePlaying) return 0.0;

        if (this.analyser) {
            this.analyser.getByteFrequencyData(this.freqData);
            let sum = 0.0;
            for (let i = 2; i <= 16; i++) sum += this.freqData[i];
            return Math.min(1.0, (sum / (15 * 255)) * 1.8);
        }

        // Fallback: Procedural syllabic cadence wave when driving from text-only subtitles
        if (manualEnvelope > 0.0) return manualEnvelope;
        const syllableWave = Math.abs(Math.sin(this.stateTime * 11.5) * Math.cos(this.stateTime * 4.3));
        return syllableWave * 0.75;
    }

    _solveSilhouetteKinematics(targetYaw, dist, energy, dt) {
        // Autonomic breathing (faster when agitated)
        const breathRate = (this.state === STANCE_STATES.AGITATED_WARN) ? 3.2 : 1.4;
        this.breathPhase = (this.breathPhase + dt * breathRate) % (Math.PI * 2);
        const breath = Math.sin(this.breathPhase);

        let desiredRootYaw = this.rig.root.rotation.y;
        let desiredSpinePitch = breath * 0.025;
        let desiredSpineRoll = 0.0;
        let desiredHeadPitch = -breath * 0.02;
        let desiredHeadYaw = 0.0;
        let desiredShoulder = breath * 0.03;

        if (this.state !== STANCE_STATES.IDLE_PATROL) {
            // Turn body 70% toward player, snap head/visor the remaining 30%
            const yawDiff = this._shortestAngleDiff(this.rig.root.rotation.y, targetYaw);
            desiredRootYaw = this.rig.root.rotation.y + yawDiff * Math.min(1.0, dt * 4.0);
            desiredHeadYaw = THREE.MathUtils.clamp(yawDiff * 0.45, -0.55, 0.55);
        }

        switch (this.state) {
            case STANCE_STATES.ALERT_LOCK:
                // Slight inquisitive head tilt while waiting for player action
                desiredSpineRoll = 0.045;
                desiredHeadPitch = -0.04;
                break;

            case STANCE_STATES.SPEAKING_CADENCE:
                // Lean slightly into the conversation + rhythmic vocal posture
                desiredSpinePitch += 0.06 + (energy * 0.04);
                desiredHeadPitch += Math.sin(this.stateTime * 3.8) * 0.03;
                break;

            case STANCE_STATES.AGITATED_WARN:
                // Square shoulders, drop chin (intimidating silhouette)
                desiredSpinePitch = 0.14;
                desiredHeadPitch = 0.09;
                desiredShoulder = -0.08;
                break;
        }

        // Step Critically Damped Springs
        const rootY = this._stepSpring(this.springs.rootYaw, desiredRootYaw, 35.0, 11.0, dt);
        const spP   = this._stepSpring(this.springs.spinePitch, desiredSpinePitch, 50.0, 12.0, dt);
        const spR   = this._stepSpring(this.springs.spineRoll, desiredSpineRoll, 40.0, 10.0, dt);
        const hdP   = this._stepSpring(this.springs.headPitch, desiredHeadPitch, 85.0, 14.0, dt);
        const hdY   = this._stepSpring(this.springs.headYaw, desiredHeadYaw, 90.0, 15.0, dt);
        const shL   = this._stepSpring(this.springs.shoulderL, desiredShoulder, 60.0, 12.0, dt);
        const shR   = this._stepSpring(this.springs.shoulderR, -desiredShoulder, 60.0, 12.0, dt);

        // Apply to Rig Hierarchy
        if (this.rig.root)  this.rig.root.rotation.y = rootY;
        if (this.rig.spine) this.rig.spine.rotation.set(spP, 0, spR);
        if (this.rig.head)  this.rig.head.rotation.set(hdP, hdY, -spR * 0.5);
        if (this.rig.leftShoulder)  this.rig.leftShoulder.rotation.z = shL;
        if (this.rig.rightShoulder) this.rig.rightShoulder.rotation.z = shR;

        // Drive Visor / Chest Emissive Pulse synced to speech energy (replaces mouth movement)
        if (this.emissiveMat) {
            const baseGlow = (this.state === STANCE_STATES.IDLE_PATROL) ? 0.35 : 0.85;
            this.emissiveMat.emissiveIntensity = baseGlow + (energy * 2.4);
        }
    }

    _shortestAngleDiff(from, to) {
        let diff = (to - from + Math.PI) % (Math.PI * 2) - Math.PI;
        return diff < -Math.PI ? diff + Math.PI * 2 : diff;
    }
}
