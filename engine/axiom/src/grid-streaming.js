// AXIOM Hyper-Engine: grid-cell world streaming. Engine-agnostic: the game supplies load()/unload().
// load(cell, lod, signal) -> Promise<handle>; unload(handle, cell, lod). Gameplay colliders should
// NOT be streamed through this: it is for visual content.
export function createWorldStreamer({
  cellSize = 64, loadRadius = 192, unloadRadius = loadRadius + cellSize,
  lods = [{ distance: 64, level: 0 }, { distance: 128, level: 1 }, { distance: Infinity, level: 2 }],
  hysteresis = 8, maxConcurrent = 2, maxRetries = 2, hasCell = () => true,
  load, unload = () => {}, onError = (e) => console.warn('axiom stream', e),
} = {}) {
  if (typeof load !== 'function') throw new TypeError('load(cell, lod, signal) is required');
  if (unloadRadius < loadRadius) throw new RangeError('unloadRadius must be >= loadRadius');
  const cells = new Map(); // key -> record
  let inFlight = 0, disposed = false, px = 0, pz = 0;

  const distance = (c) => Math.hypot((c.ix + 0.5) * cellSize - px, (c.iz + 0.5) * cellSize - pz);
  const lodAt = (d) => (lods.find((l) => d <= l.distance) || lods[lods.length - 1]).level;
  // Keep the current level until the player is `hysteresis` past the boundary.
  const wantedLod = (d, current) => {
    if (current === null) return lodAt(d);
    if (lodAt(d - hysteresis) === current || lodAt(d + hysteresis) === current) return current;
    return lodAt(d);
  };
  const release = (handle, cell, lod) => { try { unload(handle, cell, lod); } catch (e) { onError(e, cell); } };
  const drop = (key, record) => {
    record.abort?.abort();
    cells.delete(key);
    if (record.lod !== null) release(record.handle, record.cell, record.lod);
  };

  function start(record, lod) {
    const abort = new AbortController();
    record.abort = abort; record.pending = lod; inFlight++;
    Promise.resolve().then(() => load(record.cell, lod, abort.signal)).then((handle) => {
      if (abort.signal.aborted) { release(handle, record.cell, lod); return; }
      const old = record.handle, oldLod = record.lod;
      record.handle = handle; record.lod = lod; record.failures = 0;
      if (oldLod !== null) release(old, record.cell, oldLod); // swap after the replacement exists
    }, (error) => {
      if (!abort.signal.aborted) { record.failures++; onError(error, record.cell); }
    }).finally(() => {
      inFlight--;
      if (record.abort === abort) { record.abort = null; record.pending = null; }
      pump();
    });
  }

  function pump() {
    if (disposed || inFlight >= maxConcurrent) return;
    const queue = [];
    for (const record of cells.values()) {
      if (record.pending !== null || record.failures > maxRetries) continue;
      const d = distance(record.cell), lod = wantedLod(d, record.lod);
      if (lod !== record.lod) queue.push({ record, lod, d });
    }
    queue.sort((a, b) => a.d - b.d);
    for (const q of queue) { if (inFlight >= maxConcurrent) break; start(q.record, q.lod); }
  }

  return {
    /** Call with the focus position (player or camera) each frame or on movement. */
    update(x, z) {
      if (disposed) return;
      px = x; pz = z;
      for (const [key, record] of cells) if (distance(record.cell) > unloadRadius) drop(key, record);
      const span = Math.ceil(loadRadius / cellSize) + 1;
      const cx = Math.floor(x / cellSize), cz = Math.floor(z / cellSize);
      for (let ix = cx - span; ix <= cx + span; ix++) for (let iz = cz - span; iz <= cz + span; iz++) {
        const key = ix + ',' + iz;
        if (cells.has(key)) continue;
        const cell = { ix, iz, key, x: (ix + 0.5) * cellSize, z: (iz + 0.5) * cellSize, size: cellSize };
        if (distance(cell) > loadRadius || !hasCell(cell)) continue;
        cells.set(key, { cell, lod: null, handle: null, pending: null, abort: null, failures: 0 });
      }
      pump();
    },
    stats() {
      let loaded = 0; const byLod = {};
      for (const r of cells.values()) if (r.lod !== null) { loaded++; byLod[r.lod] = (byLod[r.lod] || 0) + 1; }
      return { tracked: cells.size, loaded, inFlight, byLod };
    },
    dispose() { disposed = true; for (const [key, record] of cells) drop(key, record); },
  };
}
