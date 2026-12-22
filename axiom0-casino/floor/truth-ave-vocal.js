/**
 * ProceduralVocalSynth.js
 * Zero-Asset Web Audio Formant & Sub-Harmonic Narration / Growl Synthesizer
 * Generates syllabic vocal cadences, deep creature growls, and synthetic radio/narrator speech
 * while exposing a live AnalyserNode & normalized amplitude envelope for 3D rig kinematics.
 */

export const VOICE_PROFILES = Object.freeze({
    BEAST_GROWL: { growl: true,
        baseFreq: 58.0,       // Deep sub-bass glottal rumble (Hz)
        subOctaveMix: 0.65,   // Heavy chest resonance
        gritAmount: 45.0,     // FM throat rattle depth
        formants: [260, 720, 1900], // Dark, cavernous vocal tract
        syllableRate: 5.5,    // Heavy, deliberate cadence
        pitchDrop: 0.72       // Downward menace inflection at phrase end
    },
    MYSTIC_NARRATOR: {
        baseFreq: 105.0,      // Resonant baritone
        subOctaveMix: 0.30,
        gritAmount: 12.0,
        formants: [500, 1150, 2450],
        syllableRate: 8.5,    // Measured storytelling rhythm
        pitchDrop: 0.88
    },
    TACTICAL_COMMS: {
        baseFreq: 145.0,      // Crisp mid-range radio voice
        subOctaveMix: 0.10,
        gritAmount: 22.0,     // Band-limited radio distortion
        formants: [620, 1450, 2650],
        syllableRate: 12.0,   // Fast, urgent cadence
        pitchDrop: 0.95
    },
    // Character voices from the unified dialogue bundle (formants supplied: the paste had them blank).
    HOWARD_BOSS:     { growl: true, baseFreq: 54.0,  subOctaveMix: 0.78, gritAmount: 38.0, formants: [270, 740, 1850], syllableRate: 5.2,  pitchDrop: 0.70, distortion: 34.0, qFactor: 5.0 },
    LONDON_WEREWOLF: { growl: true, baseFreq: 68.0,  subOctaveMix: 0.55, gritAmount: 72.0, formants: [300, 800, 2000], syllableRate: 9.2,  pitchDrop: 0.84, distortion: 52.0, qFactor: 6.8 },
    KC_STREET_RUNNER:{ baseFreq: 118.0, subOctaveMix: 0.22, gritAmount: 14.0, formants: [560, 1300, 2500], syllableRate: 11.5, pitchDrop: 0.92, distortion: 16.0, qFactor: 5.5 },
    DISPATCH_RADIO:  { baseFreq: 152.0, subOctaveMix: 0.05, gritAmount: 26.0, formants: [650, 1500, 2700], syllableRate: 13.0, pitchDrop: 0.96, distortion: 42.0, qFactor: 8.5 },
    FOLD_WHISPER:    { baseFreq: 86.0,  subOctaveMix: 0.45, gritAmount: 8.0,  formants: [450, 1000, 2300], syllableRate: 6.0,  pitchDrop: 1.08, distortion: 10.0, qFactor: 9.5 }
});

export class ProceduralVocalSynth {
    constructor(audioContext = null) {
        this.ctx = audioContext || new (window.AudioContext || window.webkitAudioContext)();

        // Master output & real-time telemetry analyser for SilhouetteDialogueCore
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = 0.75;

        this.analyser = this.ctx.createAnalyser();
        this.analyser.fftSize = 128;
        this.freqData = new Uint8Array(this.analyser.frequencyBinCount);

        this.masterGain.connect(this.analyser);
        this.analyser.connect(this.ctx.axiomMaster ? this.ctx.axiomMaster.input : this.ctx.destination);
        if (this.ctx.axiomMaster) this.masterGain.connect(this.ctx.axiomMaster.growlIn); // growl enhancer tap (gated by setGrowl)

        // Pre-build soft-clipping waveshaper curve for throat grit / saturation
        this.shaper = this.ctx.createWaveShaper();
        this.shaper.curve = this._makeDistortionCurve(28);
        this.shaper.oversample = '2x';
        this.shaper.connect(this.masterGain);

        this.isSpeaking = false;
        this.activeNodes = [];
    }

    _makeDistortionCurve(amount) {
        const samples = 44100;
        const curve = new Float32Array(samples);
        for (let i = 0; i < samples; i++) {
            const x = (i * 2) / samples - 1;
            curve[i] = ((3 + amount) * x * 20 * (Math.PI / 180)) / (Math.PI + amount * Math.abs(x));
        }
        return curve;
    }

    /**
     * Synthesize a complete spoken phrase or growl cadence synced to text length
     * @param {string} text - Subtitle line (determines syllable count, punctuation pauses, and duration)
     * @param {Object} profile - One of VOICE_PROFILES (BEAST_GROWL, MYSTIC_NARRATOR, TACTICAL_COMMS)
     * @param {Function} onComplete - Optional callback when phrase finishes
     */
    speakPhrase(text, profile = VOICE_PROFILES.BEAST_GROWL, onComplete = null, onWord = null) {
        if (this.ctx.state === 'suspended') this.ctx.resume();
        this.stop(); // Cut any overlapping line cleanly
        if (profile.distortion) this.shaper.curve = this._makeDistortionCurve(profile.distortion);

        const now = this.ctx.currentTime;
        const words = text.trim().split(/\s+/);
        const totalDuration = Math.max(0.8, words.length * (1.8 / (profile.syllableRate * 0.25)));

        // 1. Primary Glottal Source (Sawtooth) + Sub-Harmonic Chest Oscillator (Square)
        const glottalOsc = this.ctx.createOscillator();
        glottalOsc.type = 'sawtooth';

        const subOsc = this.ctx.createOscillator();
        subOsc.type = 'square';

        const subGain = this.ctx.createGain();
        subGain.gain.value = profile.subOctaveMix;

        // 2. Throat Rattle / Growl FM Modulator
        const gritOsc = this.ctx.createOscillator();
        gritOsc.type = 'triangle';
        gritOsc.frequency.value = profile.baseFreq * 0.52; // Sub-harmonic growl flutter

        const gritGain = this.ctx.createGain();
        gritGain.gain.value = profile.gritAmount;

        gritOsc.connect(gritGain);
        gritGain.connect(glottalOsc.frequency);

        // 3. Parallel Formant Filter Bank (Simulates mouth & throat resonance)
        const formantSum = this.ctx.createGain();
        formantSum.gain.value = 1.4;

        const filters = profile.formants.map((freq, idx) => {
            const bp = this.ctx.createBiquadFilter();
            bp.type = 'bandpass';
            bp.frequency.setValueAtTime(freq, now);
            bp.Q.value = profile.qFactor ? (idx === 0 ? profile.qFactor * 0.75 : profile.qFactor) : (idx === 0 ? 4.5 : 6.5);
            glottalOsc.connect(bp);
            subOsc.connect(bp);
            bp.connect(formantSum);
            return bp;
        });

        // 4. Syllabic Cadence Gate (Shapes words, stresses, and comma/period pauses)
        const cadenceGain = this.ctx.createGain();
        cadenceGain.gain.setValueAtTime(0.001, now);

        formantSum.connect(cadenceGain);
        cadenceGain.connect(this.shaper);

        // Schedule pitch contour & syllabic bursts across every word
        let cursor = now;
        const wordStep = totalDuration / Math.max(1, words.length);

        words.forEach((word, idx) => {
            const progress = idx / words.length;
            const isEnd = idx === words.length - 1;
            const hasComma = /[,;:]/.test(word);
            const hasQuestion = /\?/.test(word);

            // Pitch inflection: rises on questions, drops menacingly at sentence end
            let pitchMult = 1.0 - (progress * (1.0 - profile.pitchDrop));
            if (hasQuestion && isEnd) pitchMult *= 1.22;

            const f0 = profile.baseFreq * pitchMult * (0.94 + Math.random() * 0.12);
            glottalOsc.frequency.setTargetAtTime(f0, cursor, 0.03);
            subOsc.frequency.setTargetAtTime(f0 * 0.5, cursor, 0.03);

            // Vowel formant shift per word (makes non-speech sound like articulated syllables)
            const vowelShift = 0.82 + Math.random() * 0.38;
            filters[0].frequency.setTargetAtTime(profile.formants[0] * vowelShift, cursor, 0.025);
            filters[1].frequency.setTargetAtTime(profile.formants[1] * (2.0 - vowelShift), cursor, 0.025);

            // Syllable amplitude envelope (sharp attack, natural decay, pause on punctuation)
            const activeTime = wordStep * (hasComma ? 0.62 : 0.82);
            const peakVol = (idx % 2 === 0) ? 0.95 : 0.68; // Alternating lexical stress

            cadenceGain.gain.setTargetAtTime(peakVol, cursor, 0.015);
            cadenceGain.gain.setTargetAtTime(0.02, cursor + activeTime, 0.035);

            if (onWord) setTimeout(() => onWord(word, idx), Math.max(0, (cursor - now) * 1000));
            cursor += wordStep;
        });

        // Clean release at phrase end
        cadenceGain.gain.setTargetAtTime(0.0001, cursor, 0.04);

        // Start oscillators
        subOsc.connect(subGain);
        subGain.connect(filters[0]);

        glottalOsc.start(now);
        subOsc.start(now);
        gritOsc.start(now);

        const stopTime = cursor + 0.18;
        glottalOsc.stop(stopTime);
        subOsc.stop(stopTime);
        gritOsc.stop(stopTime);

        const M = this.ctx.axiomMaster, growly = !!(profile.growl || profile.baseFreq < 100);
        if (M) { M.setGrowl(growly ? 1 : 0); if (!growly) { M.duckBass(true, 'synth'); this._ducked = true; } }
        this.isSpeaking = true;
        this.activeNodes = [glottalOsc, subOsc, gritOsc, cadenceGain];
        this.timing = { startTime: now, wordStep };

        glottalOsc.onended = () => {
            this.isSpeaking = false; this._release();
            if (onComplete) onComplete();
        };
        return this.timing; // { startTime, wordStep } for SubtitleSyncHUD
    }

    /**
     * Immediately cut active vocal synthesis (e.g., when player skips dialogue or leaves radius)
     */
    _release() { const M = this.ctx.axiomMaster; if (M) { M.setGrowl(0); if (this._ducked) { M.duckBass(false, 'synth'); this._ducked = false; } } }

    stop() {
        this._release();
        const now = this.ctx.currentTime;
        this.activeNodes.forEach((node) => {
            try {
                if (node.gain) node.gain.setTargetAtTime(0.0001, now, 0.015);
                if (node.stop) node.stop(now + 0.04);
            } catch (_) {}
        });
        this.activeNodes = [];
        this.isSpeaking = false;
    }

    /**
     * Returns normalized [0..1] live vocal energy for SilhouetteDialogueCore
     */
    getLiveEnvelope() {
        if (!this.isSpeaking) return 0.0;
        this.analyser.getByteFrequencyData(this.freqData);
        let sum = 0.0;
        for (let i = 1; i <= 18; i++) sum += this.freqData[i];
        return Math.min(1.0, (sum / (18 * 255)) * 2.1);
    }
}
