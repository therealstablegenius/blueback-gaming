/**
 * SubtitleSyncHUD.js
 * Hardware-Clock-Synced Subtitle Typewriter for ProceduralVocalSynth
 * Zero-Reflow: Pre-allocates DOM element and reveals words against AudioContext.currentTime.
 */

export class SubtitleSyncHUD {
    constructor(audioContext, containerElement = document.body) {
        this.ctx = audioContext;

        // Pre-allocate HUD container (GPU-composited opacity/transform, zero layout reflow)
        this.el = document.createElement('div');
        this.el.className = 'sync-sub';

        this.speakerTag = document.createElement('span');
        this.speakerTag.className = 'sync-sub-who';

        this.textNode = document.createTextNode('');
        this.el.appendChild(this.speakerTag);
        this.el.appendChild(this.textNode);
        containerElement.appendChild(this.el);

        // Timeline cue queue: [{ time: number, cumulativeText: string }]
        this.cues = [];
        this.lastRevealedIndex = -1;
        this.hideAtAudioTime = 0.0;
        this.isActive = false;
    }

    /**
     * Schedule word-by-word subtitle cues synced to ProceduralVocalSynth timing
     * @param {string} speakerName - e.g., "HOWARD" or "DISPATCH"
     * @param {string} fullText - Exact phrase passed to ProceduralVocalSynth
     * @param {number} startTime - AudioContext.currentTime when phrase starts
     * @param {number} wordStep - Exact duration (in seconds) per word from ProceduralVocalSynth
     * @param {number} lingerSeconds - How long completed line stays visible after audio ends
     */
    schedulePhrase(speakerName, fullText, startTime, wordStep, lingerSeconds = 1.6) {
        const words = fullText.trim().split(/\s+/);
        this.cues.length = 0;
        this.lastRevealedIndex = -1;

        let builtText = '';
        for (let i = 0; i < words.length; i++) {
            builtText += (i === 0 ? '' : ' ') + words[i];
            this.cues.push({
                time: startTime + (i * wordStep),
                cumulativeText: builtText
            });
        }

        this.speakerTag.textContent = speakerName ? `[${speakerName}]` : '';
        this.textNode.nodeValue = '';
        this.hideAtAudioTime = startTime + (words.length * wordStep) + lingerSeconds;
        this.isActive = true;
        this.el.classList.add('on');
    }

    /**
     * Call inside your 60/120Hz requestAnimationFrame loop
     */
    update() {
        if (!this.isActive) return;

        const now = this.ctx.currentTime;

        // Advance revealed words up to current hardware audio timestamp
        let nextIdx = this.lastRevealedIndex;
        while (nextIdx + 1 < this.cues.length && now >= this.cues[nextIdx + 1].time) {
            nextIdx++;
        }

        if (nextIdx !== this.lastRevealedIndex) {
            this.lastRevealedIndex = nextIdx;
            this.textNode.nodeValue = this.cues[nextIdx].cumulativeText;
        }

        // Fade out cleanly after linger window expires
        if (now >= this.hideAtAudioTime) {
            this.clear();
        }
    }

    /**
     * Immediately hide and flush cues (call when player skips dialogue or synth stops)
     */
    clear() {
        this.isActive = false;
        this.cues.length = 0;
        this.lastRevealedIndex = -1;
        this.el.classList.remove('on');
    }
}
