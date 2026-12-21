/**
 * Movement seal: once a second (240 ticks) the engine hands over the full record of every tick, and each block is
 * hashed with SHA-256 together with the seal before it. Change, drop or reorder one tick and every later seal breaks.
 * It shows a record was not altered after it was sealed. It runs on the player's device, so it does not prove the
 * player didn't cheat; only a server that replays the inputs could do that.
 */
const hex = (b) => [...b].map((x) => x.toString(16).padStart(2, '0')).join('');

export class SealChain {
  constructor(subtle = globalThis.crypto && globalThis.crypto.subtle) { this.subtle = subtle; this.reset(); }
  reset() { this.last = new Uint8Array(32); this.count = 0; this.failed = false; this.run = (this.run || 0) + 1; this.queue = Promise.resolve(); }
  /** block: Uint8Array this chain may keep. Blocks are sealed strictly in the order they are added. */
  add(block) {
    if (!this.subtle) { this.failed = true; return this.queue; } // insecure page: say so, never fake a seal
    const run = this.run;
    this.queue = this.queue.then(async () => {
      if (run !== this.run || this.failed) return;
      const all = new Uint8Array(32 + block.length); all.set(this.last); all.set(block, 32);
      const d = new Uint8Array(await this.subtle.digest('SHA-256', all));
      if (run === this.run) { this.last = d; this.count++; }
    }).catch(() => { if (run === this.run) this.failed = true; });
    return this.queue;
  }
  /** Wait for everything added so far. */
  async finish() { await this.queue; return this.summary(); }
  summary() { return { seal: this.failed ? null : hex(this.last), seals: this.count }; }
}
