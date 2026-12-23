// IN THE MARGIN — logic tests for the game's OWN pure modules only
// (mountains.js, save.js — no supplied-kit code is executed by these tests).
import assert from "node:assert";
import { MOUNTAINS, isFinaleUnlocked, mountainState } from "../game/js/mountains.js";
import { defaultSave, loadSave, storeSave, markClimbed } from "../game/js/save.js";

// Nine mountains, real peaks in slots 1–3
assert.equal(MOUNTAINS.length, 9);
assert.equal(MOUNTAINS[0].name, "Fouta Massif");
assert.equal(MOUNTAINS[1].name, "Nimba Iron Ridge");
assert.equal(MOUNTAINS[2].name, "Loma Mansa Summit");
assert.equal(MOUNTAINS[8].finale, true);

// Finale lock logic
assert.equal(isFinaleUnlocked([]), false);
assert.equal(isFinaleUnlocked([1, 2, 3, 4, 5, 6, 7]), false);
assert.equal(isFinaleUnlocked([1, 2, 3, 4, 5, 6, 7, 8]), true);
assert.equal(mountainState(MOUNTAINS[8], []), "sealed");
assert.equal(mountainState(MOUNTAINS[8], [1, 2, 3, 4, 5, 6, 7, 8]), "unsealed");
assert.equal(mountainState(MOUNTAINS[0], []), "open");
assert.equal(mountainState(MOUNTAINS[0], [1]), "climbed");
assert.equal(mountainState(MOUNTAINS[3], []), "uncharted");

// Save round-trip with a mock storage
const store = new Map();
const mock = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, v),
};
let s = defaultSave();
markClimbed(s, 2); markClimbed(s, 1); markClimbed(s, 1);
assert.deepEqual(s.climbed, [1, 2]); // sorted, deduped
storeSave(s, mock);
const back = loadSave(mock);
assert.deepEqual(back.climbed, [1, 2]);
assert.equal(back.ledger, null);

// Corrupt save falls back to default
store.set("inTheMargin.save.v1", "{not json");
assert.deepEqual(loadSave(mock), defaultSave());

// --- Time-trial (implemented-from-spec feature; game code) ---
const { TimeTrial, formatTime, loadRecords } = await import("../game/js/timetrial.js");
assert.equal(formatTime(0), "00:00.0");
assert.equal(formatTime(65.25), "01:05.3");
const tstore = new Map();
const tmock = { getItem: (k) => (tstore.has(k) ? tstore.get(k) : null), setItem: (k, v) => tstore.set(k, v) };
let now = 1000;
const trial = new TimeTrial(() => now);
trial.start();
now += 120; assert.equal(trial.split("FOUTA", tmock).finished, false);
now += 240; trial.split("NIMBA", tmock);
now += 300; const fin = trial.split("LOMA", tmock);
assert.equal(fin.finished, true);
assert.equal(fin.total, 660);
const recs = loadRecords(tmock);
assert.equal(recs.length, 1);
assert.equal(recs[0].splits.NIMBA, 360);
// duplicate split is ignored
assert.equal(trial.split("FOUTA", tmock), null);

console.log("logic tests: ALL PASS");
