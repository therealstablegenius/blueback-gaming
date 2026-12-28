import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createLivingDispatchCallout,
  loadNpcMemory,
  recordNpcEncounter
} from '../src/systems/livingDispatchEngine.js';

const memoryStorage = new Map();
globalThis.localStorage = {
  getItem: (k) => (memoryStorage.has(k) ? memoryStorage.get(k) : null),
  setItem: (k, v) => memoryStorage.set(k, String(v)),
  removeItem: (k) => memoryStorage.delete(k),
  clear: () => memoryStorage.clear()
};

test('news beats respect unlocked jurisdictions and award repeat-NPC bonus', (t) => {
  localStorage.clear();
  const prevRandom = Math.random;
  t.after(() => {
    Math.random = prevRandom;
  });

  const now = 1_790_000_000_000;
  Math.random = () => 0;
  const firstCall = createLivingDispatchCallout({
    unlockedJurisdictions: ['kansas_city'],
    playerJurisdictionId: 'kansas_city',
    now
  });

  assert.equal(firstCall.jurisdictionId, 'kansas_city');
  assert.equal(firstCall.newsBeat.id, 'news_kc_corridor_work');
  assert.equal(firstCall.sentientNpc.id, 'npc_tessa_k');
  assert.equal(firstCall.sentientNpc.encounters, 0);
  assert.equal(firstCall.bonusCredits, 135);

  recordNpcEncounter('npc_tessa_k', 'WARNING', now + 1000);
  const memAfterWarn = loadNpcMemory().npc_tessa_k;
  assert.equal(memAfterWarn.encounters, 1);
  assert.equal(memAfterWarn.warnings, 1);
  assert.equal(memAfterWarn.tickets, 0);

  Math.random = () => 0;
  const secondCall = createLivingDispatchCallout({
    unlockedJurisdictions: ['kansas_city'],
    playerJurisdictionId: 'kansas_city',
    now: now + 5000
  });

  assert.equal(secondCall.sentientNpc.encounters, 1);
  assert.equal(secondCall.sentientNpc.mood, 'chastened');
  assert.equal(secondCall.sentientNpc.openerLine, 'Still remember you giving me a break last week. Trying to keep it clean.');
  assert.equal(secondCall.bonusCredits, 160);
});

test('escalating NPC tickets shifts openerLine to rememberTicket and mood to defiant', () => {
  localStorage.clear();
  const now = 1_790_000_000_000;

  recordNpcEncounter('npc_tessa_k', 'TICKET', now);
  recordNpcEncounter('npc_tessa_k', 'TICKET', now + 2000);

  const mem = loadNpcMemory().npc_tessa_k;
  assert.equal(mem.tickets, 2);
  assert.equal(mem.encounters, 2);

  const prevRandom = Math.random;
  Math.random = () => 0;
  const callout = createLivingDispatchCallout({
    unlockedJurisdictions: ['kansas_city'],
    playerJurisdictionId: 'st_louis',
    now: now + 4000
  });
  Math.random = prevRandom;

  assert.equal(callout.inJurisdiction, false);
  assert.equal(callout.sentientNpc.mood, 'defiant');
  assert.equal(
    callout.sentientNpc.openerLine,
    'Yeah, it is me again. Your last citation still stings on my ledger.'
  );
  assert.equal(callout.bonusCredits, 113);
});
