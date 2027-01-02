// Node-only source adapter, not included in a game bundle. Import unmodified browser ESM
// under a temporary package boundary instead of changing axiom0-casino's CommonJS package.
import { mkdtemp, writeFile, copyFile, rm, access } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { createLifePilot, MAX_DAY } from './lifecycle.mjs';
import { createAppointmentDay } from './appointments.mjs';

const src = fileURLToPath(new URL('../../axiom0-casino/floor/', import.meta.url));
const modules = ['kc-grid.js', 'kc-society.js', 'kc-souls.js', 'kc-home.js', 'kc-mind.js'];
// Municipal main added both of these dependencies. The old pilot base has neither.
const municipal = ['kc-living-core.js', 'kc-municipal-justice.js'];

let sourcePromise;
export function loadKcSources() {
  // Node caches imported module URLs. Reuse one boundary per process; do not create
  // a fresh module graph for each snapshot or caller.
  sourcePromise ??= importKcSources().catch(error => { sourcePromise = undefined; throw error; });
  return sourcePromise;
}
async function importKcSources() {
  const dir = await mkdtemp(join(tmpdir(), 'blueback-life-'));
  try {
    await writeFile(join(dir, 'package.json'), '{"type":"module"}');
    const present = await Promise.all(municipal.map(async file => {
      try { await access(join(src,file)); return true; } catch(error) {
        if(error.code !== 'ENOENT') throw error; return false;
      }
    }));
    if(present[0] !== present[1]) throw new Error('incomplete municipal module boundary');
    const files = present[0] ? [...modules,...municipal] : modules;
    await Promise.all(files.map(file => copyFile(join(src, file), join(dir, file))));
    const souls = await import(pathToFileURL(join(dir, 'kc-souls.js')).href);
    const mind = await import(pathToFileURL(join(dir, 'kc-mind.js')).href);
    return Object.freeze({ souls, mind });
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

export function freeSlotsFor(resident, whereNow, day = 0) {
  if(!Number.isSafeInteger(day)||day<0||day>MAX_DAY)throw new RangeError('invalid simulated day');
  const slots = [];
  const available = minute => ['home', 'out on the block'].includes(whereNow(resident, minute / 60, day + 1));
  for (let minute = 360; minute < 1380; minute += 30)
    if (available(minute) && available(minute + 29)) slots.push(minute);
  return slots;
}
export function pilotFromKc({ souls, mind }, options) {
  // No names, addresses, memories, coordinates, job changes, or player data in the pilot.
  return createLifePilot(mind.focalIds().map(id => {
    const resident = souls.soul(id);
    if (!resident || resident.id !== id) throw new Error('canonical citizen contract changed');
    return { id, age: resident.age, freeSlots: freeSlotsFor(resident, souls.whereNow) };
  }), options);
}

// Offline fixture only: current whereNow reads municipal SIM custody and may
// expire its private fallback docket. Never sample the live browser store here.
// Keep the initial lifecycle pilot seed/age projection stable and sample
// availability separately for the selected fictional day (KC source is 1-based).
export function appointmentDayFromKc(kc,pilot,day,worldId='sim-kc-pilot') {
  const availability=pilot.ids.map(residentId=>({
    residentId,
    freeSlots:freeSlotsFor(kc.souls.soul(residentId),kc.souls.whereNow,day)
  }));
  return createAppointmentDay(pilot,{worldId,day,availability});
}
