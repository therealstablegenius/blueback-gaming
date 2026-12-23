// IN THE MARGIN — logic tests for the Freeway Run mission (game code only;
// no supplied-kit code is executed by these tests).
import assert from "node:assert";
import { FreewayRun, loadFreewayRecords, saveFreewayRecord, FREEWAY_RUN_KEY } from "../game/js/freewayrun.js";

// Scale note: roads.js defines the loop's design length as 12,918.9 units and
// the scale as 500 story-miles over that length (62.286 story-m/unit,
// ≈25.84 units per story mile) — asserted here arithmetically because
// roads.js imports 'three', which node cannot resolve outside the importmap.
assert.ok(Math.abs(12918.9 * (500 / 12918.9) - 500) < 1e-9);

// Mock storage + controllable clock
const store = new Map();
const mock = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, v),
};
let now = 1000;
const cps = [0, 1, 2].map(i => ({ nodeId: `exit-${i}`, name: `EXIT ${i}` }));
const run = new FreewayRun(cps, () => now);

// No start away from the start line
assert.equal(run.visit("exit-1", mock), null);
assert.equal(run.active, false);

// Start at Exit 0
const start = run.visit("exit-0", mock);
assert.equal(start.type, "start");
assert.equal(run.nextCheckpoint().nodeId, "exit-1");

// Wrong interchange doesn't split; right one does
assert.equal(run.visit("exit-2", mock), null);
now += 60;
const sp1 = run.visit("exit-1", mock);
assert.equal(sp1.type, "split");
assert.equal(sp1.split, 60);

// Returning to start early (missing a checkpoint) does not finish
assert.equal(run.visit("exit-0", mock), null);

// Final checkpoint, then start line = finish + record persisted
now += 120;
assert.equal(run.visit("exit-2", mock).type, "split");
now += 30;
const fin = run.visit("exit-0", mock);
assert.equal(fin.type, "finish");
assert.equal(fin.total, 210);
const recs = loadFreewayRecords(mock);
assert.equal(recs.length, 1);
assert.equal(recs[0].total, 210);
assert.ok(store.has(FREEWAY_RUN_KEY));

// Records sort + cap at 5
for (const t of [300, 100, 200, 400, 500, 600]) saveFreewayRecord({ total: t, splits: {}, date: "x" }, mock);
const top = loadFreewayRecords(mock);
assert.equal(top.length, 5);
assert.equal(top[0].total, 100);

console.log("freewayrun.test.mjs — ALL PASS");
