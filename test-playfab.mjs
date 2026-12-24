// bb-playfab.js against a fake PlayFab: login, cloud save round trip, newer-wins sync, and off when no Title ID.
import test from 'node:test';
import assert from 'node:assert/strict';
import { copyFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
// The floor folder is not an ES module package, so test a .mjs copy.
const MOD = join(mkdtempSync(join(tmpdir(), 'pf-')), 'bb-playfab.mjs');
copyFileSync('axiom0-casino/floor/bb-playfab.js', MOD);
const url = pathToFileURL(MOD).href;

const store = new Map(); const calls = [];
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)) };
const cloud = {};
globalThis.fetch = async (url, init) => {
  const path = url.split('/Client/')[1], body = JSON.parse(init.body); calls.push({ url, path, auth: init.headers['X-Authorization'] });
  const ok = (data) => ({ ok: true, status: 200, json: async () => ({ code: 200, data }) });
  if (path === 'LoginWithCustomID') return ok({ SessionTicket: 'T-' + body.CustomId, PlayFabId: 'P1', NewlyCreated: true });
  if (path === 'UpdateUserData') { Object.assign(cloud, body.Data); return ok({}); }
  if (path === 'GetUserData') return ok({ Data: Object.fromEntries(body.Keys.filter((k) => k in cloud).map((k) => [k, { Value: cloud[k] }])) });
  return ok({});
};

test('off when no Title ID: no network calls', async () => {
  const { playfab } = await import(url + '?off');
  assert.equal(playfab.enabled, false);
  assert.equal(await playfab.pull('k'), null);
  assert.equal(calls.length, 0);
});

test('with a Title ID: login once, save to the cloud, newer copy wins', async () => {
  store.set('bb-playfab-title', 'ABC12');
  const { playfab } = await import(url + '?on');
  assert.ok(playfab.enabled);
  assert.match(playfab.code, /^[A-Z0-9]{4}(-[A-Z0-9]{4}){3}$/);
  const local = { afk: 10, _at: 100 };
  assert.equal(await playfab.sync('save', local), local);       // cloud empty: local is uploaded
  await new Promise((r) => setTimeout(r, 20));
  assert.equal(JSON.parse(cloud.save).afk, 10);
  cloud.save = JSON.stringify({ afk: 99, _at: 500 });
  assert.equal((await playfab.sync('save', local)).afk, 99);     // cloud newer: cloud wins
  assert.equal(calls.filter((c) => c.path === 'LoginWithCustomID').length, 1);
  assert.ok(calls.every((c) => c.url.startsWith('https://ABC12.playfabapi.com/Client/')));
  assert.ok(calls.filter((c) => c.path !== 'LoginWithCustomID').every((c) => c.auth?.startsWith('T-')));
  assert.equal(playfab.useCode('abcd efgh jkmn pqrs'), true);
  assert.equal(playfab.code, 'ABCD-EFGH-JKMN-PQRS');
  assert.equal(playfab.useCode('nope'), false);
});
