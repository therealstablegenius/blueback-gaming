/**
 * SpatialVocalEmitter.js
 * 3D HRTF Binaural Panner + Distance Roll-Off + Procedural Environmental Reverb Send
 * Anchors ProceduralVocalSynth output to a 3D character's world coordinates in Three.js.
 */
import * as THREE from './three.module.js';

export class SpatialVocalEmitter {
    constructor(audioContext, sourceOutputNode, options = {}) {
        this.ctx = audioContext;

        // 1. Configure 3D HRTF PannerNode (Binaural head-shadow & ITD cues)
        this.panner = this.ctx.createPanner();
        this.panner.panningModel = 'HRTF';
        this.panner.distanceModel = 'inverse';
        this.panner.refDistance = options.refDistance ?? 2.2;      // Full volume within 2.2 meters
        this.panner.maxDistance = options.maxDistance ?? 45.0;     // Audible range limit
        this.panner.rolloffFactor = options.rolloffFactor ?? 1.35; // Realistic urban/outdoor falloff
        this.panner.coneInnerAngle = options.coneInnerAngle ?? 110;// Full clarity in front of speaker
        this.panner.coneOuterAngle = options.coneOuterAngle ?? 230;// Muffled when character turns away
        this.panner.coneOuterGain = options.coneOuterGain ?? 0.35;

        // 2. Occlusion / Distance Air-Absorption Lowpass Filter
        // High frequencies attenuate faster over distance and behind walls
        this.airFilter = this.ctx.createBiquadFilter();
        this.airFilter.type = 'lowpass';
        this.airFilter.frequency.value = 18000;
        this.airFilter.Q.value = 0.7;

        // 3. Zero-Asset Algorithmic Alley/Tunnel Reverb Send (Stereo Comb + Allpass Feedback)
        this.reverbSend = this.ctx.createGain();
        this.reverbSend.gain.value = options.reverbWet ?? 0.28;
        this._buildProceduralReverb(options.decaySeconds ?? 1.4);

        // Wire Signal Chain: Synth -> AirFilter -> 3D Panner -> Master Destination
        //                                       \-> ReverbSend -> Procedural Reverb -> Destination
        sourceOutputNode.disconnect();
        sourceOutputNode.connect(this.airFilter);
        this.airFilter.connect(this.panner);
        this.panner.connect(this.ctx.axiomMaster ? this.ctx.axiomMaster.input : this.ctx.destination);

        this.panner.connect(this.reverbSend);
        this.reverbSend.connect(this.reverbInput);

        // Pre-allocated math objects (Zero GC pressure in 120Hz render loop)
        this._worldPos = new THREE.Vector3();
        this._worldQuat = new THREE.Quaternion();
        this._forward = new THREE.Vector3();
        this._up = new THREE.Vector3();
        this._camPos = new THREE.Vector3();
    }

    /**
     * Synthesizes a stereo impulse response buffer in memory (zero external .wav files)
     */
    _buildProceduralReverb(decaySeconds) {
        const rate = this.ctx.sampleRate;
        const length = Math.floor(rate * decaySeconds);
        const impulse = this.ctx.createBuffer(2, length, rate);

        for (let ch = 0; ch < 2; ch++) {
            const data = impulse.getChannelData(ch);
            for (let i = 0; i < length; i++) {
                const t = i / length;
                // Exponentially decaying white noise with early reflection spikes
                const early = (i < rate * 0.08 && i % 430 === 0) ? 0.6 : 0.0;
                data[i] = ((Math.random() * 2 - 1) * Math.pow(1 - t, 2.6)) + early;
            }
        }

        this.reverbInput = this.ctx.createConvolver();
        this.reverbInput.buffer = impulse;
        this.reverbInput.connect(this.ctx.axiomMaster ? this.ctx.axiomMaster.input : this.ctx.destination);
    }

    /**
     * Update 3D emitter position/facing and listener camera transform every frame
     * @param {THREE.Object3D} emitterBoneOrMesh - Character head/chest bone or root mesh
     * @param {THREE.Camera} camera - Active Three.js player camera
     * @param {boolean} isOccluded - Optional raycast wall check flag (muffles voice through walls)
     */
    update(emitterBoneOrMesh, camera, isOccluded = false) {
        const now = this.ctx.currentTime;

        // 1. Update Emitter 3D Position & Facing Cone
        emitterBoneOrMesh.getWorldPosition(this._worldPos);
        emitterBoneOrMesh.getWorldQuaternion(this._worldQuat);
        this._forward.set(0, 0, 1).applyQuaternion(this._worldQuat);

        if (this.panner.positionX) {
            this.panner.positionX.setTargetAtTime(this._worldPos.x, now, 0.015);
            this.panner.positionY.setTargetAtTime(this._worldPos.y, now, 0.015);
            this.panner.positionZ.setTargetAtTime(this._worldPos.z, now, 0.015);

            this.panner.orientationX.setTargetAtTime(this._forward.x, now, 0.015);
            this.panner.orientationY.setTargetAtTime(this._forward.y, now, 0.015);
            this.panner.orientationZ.setTargetAtTime(this._forward.z, now, 0.015);
        } else {
            this.panner.setPosition(this._worldPos.x, this._worldPos.y, this._worldPos.z);
            this.panner.setOrientation(this._forward.x, this._forward.y, this._forward.z);
        }

        // 2. Sync Web Audio Listener to Three.js Player Camera
        camera.getWorldPosition(this._camPos);
        camera.getWorldQuaternion(this._worldQuat);
        this._forward.set(0, 0, -1).applyQuaternion(this._worldQuat);
        this._up.set(0, 1, 0).applyQuaternion(this._worldQuat);

        const listener = this.ctx.listener;
        if (listener.positionX) {
            listener.positionX.setTargetAtTime(this._camPos.x, now, 0.015);
            listener.positionY.setTargetAtTime(this._camPos.y, now, 0.015);
            listener.positionZ.setTargetAtTime(this._camPos.z, now, 0.015);

            listener.forwardX.setTargetAtTime(this._forward.x, now, 0.015);
            listener.forwardY.setTargetAtTime(this._forward.y, now, 0.015);
            listener.forwardZ.setTargetAtTime(this._forward.z, now, 0.015);

            listener.upX.setTargetAtTime(this._up.x, now, 0.015);
            listener.upY.setTargetAtTime(this._up.y, now, 0.015);
            listener.upZ.setTargetAtTime(this._up.z, now, 0.015);
        } else {
            listener.setPosition(this._camPos.x, this._camPos.y, this._camPos.z);
            listener.setOrientation(
                this._forward.x, this._forward.y, this._forward.z,
                this._up.x, this._up.y, this._up.z
            );
        }

        // 3. Dynamic Air-Absorption & Wall Occlusion Filtering
        const dist = this._worldPos.distanceTo(this._camPos);
        const baseCutoff = isOccluded ? 650.0 : Math.max(2200.0, 18000.0 - dist * 340.0);
        this.airFilter.frequency.setTargetAtTime(baseCutoff, now, 0.05);

        // Increase wet echo ratio slightly as the character moves farther away in the street/alley
        const dynamicWet = Math.min(0.65, 0.22 + (dist / 40.0) * 0.35);
        this.reverbSend.gain.setTargetAtTime(dynamicWet, now, 0.05);
    }
}
