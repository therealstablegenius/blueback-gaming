// Node-only source adapter, not included in a game bundle. Import unmodified browser ESM
// under a temporary package boundary instead of changing axiom0-casino's CommonJS package.
import { mkdtemp, writeFile, copyFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { createLifePilot } from './lifecycle.mjs';

const src = fileURLToPath(new URL('../../axiom0-casino/floor/', import.meta.url));
const modules = ['kc-grid.js', 'kc-society.js', 'kc-souls.js', 'kc-home.js', 'kc-mind.js'];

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
    await Promise.all(modules.map(file => copyFile(join(src, file), join(dir, file))));
    const souls = await import(pathToFileURL(join(dir, 'kc-souls.js')).href);
    const mind = await import(pathToFileURL(join(dir, 'kc-mind.js')).href);
    return Object.freeze({ souls, mind });
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

export function freeSlotsFor(resident, whereNow) {
  const slots = [];
  const available = minute => ['home', 'out on the block'].includes(whereNow(resident, minute / 60));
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
