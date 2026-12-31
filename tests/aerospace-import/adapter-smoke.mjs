import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, copyFileSync, writeFileSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

// Test the exact browser ESM bytes in an isolated module folder (the casino package is CJS).
test('civilian flight adapters import, advance and return finite telemetry', async t => {
  const work = mkdtempSync(join(tmpdir(), 'aero-import-'));
  t.after(() => rmSync(work, {recursive:true, force:true}));
  writeFileSync(join(work,'package.json'),'{"type":"module"}');
  const floor = resolve('axiom0-casino/floor');
  for (const file of ['aerospace-core.js','aero-models.js','kc-flight.js','paramotor-core.js'])
    copyFileSync(join(floor,file), join(work,file));
  const load = name => import(pathToFileURL(join(work,name)).href);
  const [{KernelTrack},{DuctedCraft},{Paramotor,WING}] = await Promise.all(
    ['kc-flight.js','aero-models.js','paramotor-core.js'].map(load));
  const run = () => {
    const track = new KernelTrack({mass:1450});
    const craft = new DuctedCraft(0,100,0,0).withTrack(track);
    craft.landed = false;
    const wing = new Paramotor(() => 0);
    wing.place(0,0,0); wing.pos.y = 100; wing.onGround = false;
    wing.v = WING.vTrim; wing.throttle = 0.6; wing.syncAero();
    for (let i=0;i<120;i++) {
      craft.step(1/60,{ahead:1},()=>0,()=>false);
      wing.step(1/60,{bl:0,br:0,bar:0,ws:0,thrUp:true});
    }
    const snapshot = track.snapshot(new Float64Array(48));
    assert.equal(track.core.tickCount,120n);
    assert.equal(wing.aero.tickCount,120n);
    assert.ok(craft.z>1 && Math.hypot(wing.pos.x,wing.pos.z)>1);
    assert.ok([...snapshot,wing.pos.x,wing.pos.y,wing.pos.z,wing.rho,wing.aeroHash].every(Number.isFinite));
    return {craft:[craft.x,craft.y,craft.z], wing:[wing.pos.x,wing.pos.y,wing.pos.z],
      hashes:[track.hash,wing.aeroHash]};
  };
  assert.deepEqual(run(),run(),'identical controls reproduce identical tracks');
});
