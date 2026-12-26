/**
 * ============================================================================
 * BLUEBACK GAMING — AEROSPACE SHARED MEMORY BRIDGE (240 Hz LOCK-FREE) · Howard Rice
 * ============================================================================
 * Memory Map (Float64Array — 48 slots = 384 bytes):
 *  [0..12] 6-DOF state · [13..18] telemetry · [19..21] force · [22..24] torque · [25..27] wheel momentum
 *  [28..31] slosh · [32..35] controls (autopilot, target xyz) · [36..39] manual force, reset · [40] sim time · [41] tick
 * With SharedArrayBuffer (a cross-origin-isolated page) reads are lock-free; everywhere else the worker posts snapshots.
 * The site does not send COOP/COEP headers (they would break its video embeds), so pages use the posted-snapshot path.
 */
import { BRIDGE_SLOTS } from './aerospace-bridge-slots.js';
export { BRIDGE_SLOTS };
export const BRIDGE_BYTES = BRIDGE_SLOTS * Float64Array.BYTES_PER_ELEMENT;

export class AerospaceSharedOrchestrator {
  constructor(workerUrl = new URL('./aerospace-worker.js', import.meta.url)) {
    this.isShared = typeof SharedArrayBuffer !== 'undefined' && globalThis.crossOriginIsolated === true;
    this.buffer = this.isShared ? new SharedArrayBuffer(BRIDGE_BYTES) : new ArrayBuffer(BRIDGE_BYTES);
    this.view = new Float64Array(this.buffer); this.view[6] = 1.0;
    this.syncBuffer = this.isShared ? new SharedArrayBuffer(16) : new ArrayBuffer(16);
    this.syncAtomics = new Int32Array(this.syncBuffer);
    this.worker = new Worker(workerUrl, { type: 'module' });
    if (!this.isShared) this.worker.onmessage = (e) => { if (e.data && e.data.stateSnapshot) this.view.set(e.data.stateSnapshot); };
    this.worker.postMessage({ type: 'INIT', buffer: this.isShared ? this.buffer : null, syncBuffer: this.isShared ? this.syncBuffer : null, isShared: this.isShared, hz: 240 });
  }
  setWaypoint(x, y, z, engageAutopilot = true) { this.view[32] = engageAutopilot ? 1.0 : 0.0; this.view[33] = x; this.view[34] = y; this.view[35] = z; if (!this.isShared) this._pushControlsFallback(); }
  setManualForce(fx, fy, fz) { this.view[32] = 0.0; this.view[36] = fx; this.view[37] = fy; this.view[38] = fz; if (!this.isShared) this._pushControlsFallback(); }
  _pushControlsFallback() { this.worker.postMessage({ type: 'CTRL', controls: this.view.slice(32, 40) }); }
  /** Tear-free snapshot copy for the render loop. */
  readLatestState(outArray48) {
    if (this.isShared) { let a, b, guard = 0; do { a = Atomics.load(this.syncAtomics, 0); outArray48.set(this.view); b = Atomics.load(this.syncAtomics, 0); guard++; } while ((a !== b || (a & 1) === 1) && guard < 8); }
    else outArray48.set(this.view);
  }
  terminate() { this.worker.terminate(); }
}
