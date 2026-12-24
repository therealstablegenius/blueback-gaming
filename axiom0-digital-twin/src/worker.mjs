// Optional Web Worker: new Worker('./worker.mjs', { type: 'module' }). Runs the simulation off the page thread.
import { LocalFrame, terrainGrid } from './geo.mjs';
import { RoadNetwork } from './roads.mjs';
import { CitySimulation } from './kernel.mjs';
export function createHost() {
  let sim = null;
  return (m) => {
    try {
      if (m?.type === 'init') { const roads = new RoadNetwork(m.roads, { frame: new LocalFrame(m.origin), source: m.source, revision: m.revision, terrain: m.terrain ? terrainGrid(m.terrain) : null }); sim = new CitySimulation(roads, m.options); return { type: 'ready' }; }
      if (!sim) throw new Error('Send init first');
      if (m.type === 'add') { sim.addVehicle(m.vehicle); return { type: 'added', id: m.vehicle.id }; }
      if (m.type === 'advance') { const state = sim.advance(m.seconds); return { type: 'state', state, vehicles: sim.snapshot(state.alpha) }; }
      throw new Error(`Unknown message ${m.type}`);
    } catch (e) { return { type: 'error', message: e.message }; }
  };
}
if (typeof WorkerGlobalScope !== 'undefined' && globalThis instanceof WorkerGlobalScope) { const host = createHost(); globalThis.onmessage = (e) => globalThis.postMessage(host(e.data)); }
