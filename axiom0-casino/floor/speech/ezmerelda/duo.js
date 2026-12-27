/**
 * duo.js — the pair's fallback sequencer.
 *
 * On an engine surface, the pair's one-voice-at-a-time discipline is
 * the package's Stage (conversation.js): EzmereldaConversation and
 * ZiggyConversation share it, and the floor changes hands only as
 * utterances complete. This module is what remains when there is NO
 * engine — no suite, no isolation: a single ordered queue through
 * which BOTH voices' initiative lines reach the surface's fallback
 * voice path, so even in fallback the pair never talks over itself
 * in the transcript, and a recorded line still invokes nothing.
 *
 * It deliberately contains no arbitrator and no engine path: where a
 * suite exists, the Stage rules; where none exists, this queue
 * rules. One discipline per tier, never two.
 */

export function createDuoCoordinator({ fallbackSpeak = null } = {}) {
  const queue = [];
  let seq = 0;
  return {
    get queued() { return queue.length; },

    /**
     * Speak one fallback-tier line for either voice, in call order
     * (the fallback tier is synchronous: order is preserved by
     * construction). Returns 'recorded' | 'fallback' | 'dropped'.
     */
    speak({ voice, text, recorded = false, kind = 'line' }) {
      if (recorded) return 'recorded';
      if (!text || !String(text).trim()) return 'dropped';
      if (!fallbackSpeak) return 'dropped';
      queue.push({ voice, text: String(text), kind, seq: seq++ });
      const item = queue.shift();
      fallbackSpeak(item.text, { voice: item.voice, kind: item.kind });
      return 'fallback';
    }
  };
}
