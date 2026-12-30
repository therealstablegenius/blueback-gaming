/* test-premium.mjs — endpoint contract tests for src/premium.ts, in the
 * repo's existing pattern (node --test, node:sqlite in-memory Store shim,
 * .ts imported directly). At the Release Cue deploy step this file lands
 * at the repo root beside test-radio-queue.mjs and joins the test list. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {PremiumProgram, PremiumFault, handlePremiumRoute} from './src/premium.ts';

const now = 1798554060; // 2026-12-29T14:21:00Z in epoch seconds
const JPEG = 'data:image/jpeg;base64,' + Buffer.from('fake-jpeg').toString('base64');
const setup = () => {
  const db = new DatabaseSync(':memory:');
  const store = { exec: (sql, ...args) => db.prepare(sql).all(...args),
    tx: (fn) => { db.exec('BEGIN IMMEDIATE'); try { const v = fn(); db.exec('COMMIT'); return v; } catch (e) { db.exec('ROLLBACK'); throw e; } } };
  return { db, store, p: new PremiumProgram(store) };
};
const fault = (status) => (e) => e instanceof PremiumFault && e.status === status;
const PKG = () => ({ id: 'PKG-TEST-0001', gameId: 'flight-school', kind: 'flight', channels: ['sms', 'email'],
  recipient: { phone: '+18165550101', email: 'member@example.com' },
  media: { type: 'replay', replayRef: 'replay://fs/lesson-3' },
  brand: { seal: 'HRM', gameName: 'Flight School — Living City', playUrl: 'https://bluebackgaming.com/kc-3d' } });
const req = (method, path, body) => new Request('https://bluebackgaming.com' + path,
  { method, headers: { 'Content-Type': 'application/json', Origin: 'https://bluebackgaming.com' },
    body: body === undefined ? undefined : JSON.stringify(body) });

test('identity upsert: create mints house-held fields; update preserves them', () => {
  const { p } = setup();
  assert.equal(p.getIdentity('user-1'), null);
  const created = p.upsertIdentity('user-1', { displayName: 'Howard', photoDataUrl: JPEG }, now);
  assert.equal(created.created, true);
  assert.match(created.record.memberId, /^MBR-[0-9A-F]{8}-[0-9A-F]{4}$/);
  assert.equal(created.record.tier, 'BETA');
  assert.equal(created.record.foundingNumber, null);
  assert.equal(created.record.memberSince, '2026-12-29T14:21:00.000Z');
  const updated = p.upsertIdentity('user-1', { displayName: 'Howard Rice' }, now + 60);
  assert.equal(updated.created, false);
  assert.equal(updated.record.displayName, 'Howard Rice');
  assert.equal(updated.record.photoDataUrl, JPEG); // untouched field preserved
  assert.equal(updated.record.memberId, created.record.memberId);
  assert.equal(updated.record.memberSince, created.record.memberSince);
  const cleared = p.upsertIdentity('user-1', { photoDataUrl: null }, now + 120);
  assert.equal(cleared.record.photoDataUrl, null);
});

test('identity validation: house-held fields and bad photos are refused', () => {
  const { p } = setup();
  assert.throws(() => p.upsertIdentity('u', { tier: 'VIP' }, now), fault(400));
  assert.throws(() => p.upsertIdentity('u', { foundingNumber: 1 }, now), fault(400));
  assert.throws(() => p.upsertIdentity('u', {}, now), fault(400));
  assert.throws(() => p.upsertIdentity('u', { displayName: 'x'.repeat(61) }, now), fault(400));
  assert.throws(() => p.upsertIdentity('u', { photoDataUrl: 'data:image/png;base64,AAAA' }, now), fault(400));
  assert.throws(() => p.upsertIdentity('u', { photoDataUrl: 'data:image/jpeg;base64,' + 'A'.repeat(200001) }, now), fault(413));
});

test('outbox accept: persists queued-gated, idempotent replay, 409 on payload change', () => {
  const { store, p } = setup();
  const a = p.acceptPackage('user-1', PKG(), now);
  assert.equal(a.replayed, false);
  assert.equal(a.package.status, 'queued-gated'); // persisted + queued, NOT delivered — Azure gate unchanged
  assert.equal(a.package.gameId, 'flight-school');
  const b = p.acceptPackage('user-1', PKG(), now + 5);
  assert.equal(b.replayed, true);
  assert.equal(p.listOutbox('user-1').length, 1);
  const changed = PKG(); changed.kind = 'gameplay';
  assert.throws(() => p.acceptPackage('user-1', changed, now), fault(409));
  assert.throws(() => p.acceptPackage('user-2', PKG(), now), fault(409)); // another member cannot reuse the id
  // persistence shape survives a fresh instance over the same store
  const p2 = new PremiumProgram(store);
  assert.equal(p2.listOutbox('user-1')[0].id, 'PKG-TEST-0001');
  assert.deepEqual(p2.listOutbox('user-2'), []);
});

test('outbox validation: kinds, channels, recipients, media bounds', () => {
  const { p } = setup();
  const bad = (mut) => { const g = PKG(); mut(g); return g; };
  assert.throws(() => p.acceptPackage('u', bad(g => { g.kind = 'fax'; }), now), fault(400));
  assert.throws(() => p.acceptPackage('u', bad(g => { g.channels = ['sms', 'email', 'sms']; }), now), fault(400));
  assert.throws(() => p.acceptPackage('u', bad(g => { g.recipient = {}; }), now), fault(400));
  assert.throws(() => p.acceptPackage('u', bad(g => { g.media = { type: 'replay', replayRef: '' }; }), now), fault(400));
  assert.throws(() => p.acceptPackage('u', bad(g => { g.media = { type: 'video-blob', size: -1, mimeType: 'video/webm' }; }), now), fault(400));
  assert.throws(() => p.acceptPackage('u', bad(g => { g.media = { type: 'video-blob', size: 10, mimeType: 'video/avi' }; }), now), fault(400));
  const blob = PKG(); blob.id = 'PKG-TEST-0002'; blob.media = { type: 'video-blob', size: 5242880, mimeType: 'video/webm;codecs=vp9' };
  assert.equal(p.acceptPackage('u', blob, now).package.media.size, 5242880);
});

test('replies: record routes by game surface; inbox is per-member; read marks', () => {
  const { p } = setup();
  const r1 = p.recordReply('user-1', { gameId: 'flight-school', body: 'Smooth landing!', from: '+18165550101', inReplyTo: 'PKG-TEST-0001' }, now);
  assert.equal(r1.surface, 'hangar');
  const r2 = p.recordReply('user-1', { gameId: 'on-the-beat', body: 'Textbook stop.' }, now + 1);
  assert.equal(r2.surface, 'precinct');
  p.recordReply('user-2', { gameId: 'truth-ave', body: 'not yours' }, now + 2);
  assert.equal(p.listInbox('user-1').length, 2);
  assert.equal(p.listInbox('user-1', 'flight-school')[0].body, 'Smooth landing!');
  assert.equal(p.listInbox('user-1')[0].read, false);
  p.markReplyRead('user-1', r1.id);
  assert.equal(p.listInbox('user-1')[0].read, true);
  assert.throws(() => p.markReplyRead('user-2', r1.id), fault(404));
  assert.throws(() => p.recordReply('u', { gameId: 'kc-3d', body: '' }, now), fault(400));
});

test('route handler contract: identity GET/PUT, outbox POST/GET, inbox GET, fall-through', async () => {
  const { p } = setup();
  const user = { id: 'user-1' };
  // non-premium paths fall through untouched
  assert.equal(await handlePremiumRoute(p, user, req('GET', '/casino/me')), null);
  assert.equal(await handlePremiumRoute(p, user, req('GET', '/casino/rooms')), null);
  let res = await handlePremiumRoute(p, user, req('GET', '/casino/premium/identity'));
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { identity: null });
  res = await handlePremiumRoute(p, user, req('PUT', '/casino/premium/identity', { displayName: 'Howard', photoDataUrl: JPEG }));
  assert.equal(res.status, 201);
  assert.equal((await res.json()).identity.displayName, 'Howard');
  res = await handlePremiumRoute(p, user, req('PUT', '/casino/premium/identity', { displayName: 'Howard Rice' }));
  assert.equal(res.status, 200);
  res = await handlePremiumRoute(p, user, req('POST', '/casino/premium/outbox', PKG()));
  assert.equal(res.status, 201);
  assert.equal((await res.json()).package.status, 'queued-gated');
  res = await handlePremiumRoute(p, user, req('POST', '/casino/premium/outbox', PKG()));
  assert.equal(res.status, 200); // idempotent replay
  res = await handlePremiumRoute(p, user, req('GET', '/casino/premium/outbox'));
  assert.equal((await res.json()).packages.length, 1);
  p.recordReply('user-1', { gameId: 'on-the-beat', body: 'Saw the stop.' }, now);
  res = await handlePremiumRoute(p, user, req('GET', '/casino/premium/inbox?gameId=on-the-beat'));
  const replies = (await res.json()).replies;
  assert.equal(replies.length, 1);
  assert.equal(replies[0].surface, 'precinct');
  res = await handlePremiumRoute(p, user, req('POST', '/casino/premium/inbox', { gameId: 'kc-3d', body: 'forged' }));
  assert.equal(res.status, 405); // no public inbound route in stage 1
  res = await handlePremiumRoute(p, user, req('DELETE', '/casino/premium/identity'));
  assert.equal(res.status, 405);
  res = await handlePremiumRoute(p, user, req('GET', '/casino/premium/nope'));
  assert.equal(res.status, 404);
});

test('route handler body bounds: oversized identity body is 413, malformed JSON is 400', async () => {
  const { p } = setup();
  const user = { id: 'user-1' };
  const big = new Request('https://bluebackgaming.com/casino/premium/identity',
    { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ photoDataUrl: 'data:image/jpeg;base64,' + 'A'.repeat(262144) }) });
  assert.equal((await handlePremiumRoute(p, user, big)).status, 413);
  const malformed = new Request('https://bluebackgaming.com/casino/premium/outbox',
    { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{nope' });
  assert.equal((await handlePremiumRoute(p, user, malformed)).status, 400);
  const wrongType = new Request('https://bluebackgaming.com/casino/premium/outbox',
    { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: '{}' });
  assert.equal((await handlePremiumRoute(p, user, wrongType)).status, 415);
});

/* --- media bytes (deploy-step addition: R2 PREMIUM_MEDIA) ---------------- */
const fakeBucket = () => { const m = new Map(); return { map: m,
  put: async (k, body, opts) => { m.set(k, { body, httpMetadata: opts?.httpMetadata, customMetadata: opts?.customMetadata }); },
  get: async (k) => { const o = m.get(k); return o ? { body: o.body, httpMetadata: o.httpMetadata, customMetadata: o.customMetadata } : null; } }; };
const setupMedia = () => { const { db, store } = setup(); const bucket = fakeBucket();
  return { db, store, bucket, p: new PremiumProgram(store, bucket) }; };
const VID_PKG = () => ({ id: 'PKG-VIDEO-001', gameId: 'flight-school', kind: 'flight', channels: ['email'],
  recipient: { email: 'member@example.com' },
  media: { type: 'video-blob', size: 5, mimeType: 'video/webm' },
  brand: { seal: 'HRM', gameName: 'Flight School — Living City', playUrl: 'https://bluebackgaming.com/kc-3d' } });
const mediaReq = (method, path, bytes, type) => new Request('https://bluebackgaming.com' + path,
  { method, headers: type ? { 'Content-Type': type } : {}, body: bytes });

test('media route: PUT stores bytes against the member package; GET returns them; package stays queued-gated', async () => {
  const { p, bucket } = setupMedia(); const user = { id: 'user-1' };
  let res = await handlePremiumRoute(p, user, req('POST', '/casino/premium/outbox', VID_PKG()));
  assert.equal(res.status, 201);
  res = await handlePremiumRoute(p, user, mediaReq('GET', '/casino/premium/media/PKG-VIDEO-001'));
  assert.equal(res.status, 404); // nothing uploaded yet
  res = await handlePremiumRoute(p, user, mediaReq('PUT', '/casino/premium/media/PKG-VIDEO-001', new Uint8Array([1, 2, 3, 4, 5]), 'video/webm'));
  assert.equal(res.status, 201);
  assert.equal((await res.json()).media.size, 5);
  assert.equal(bucket.map.get('premium/user-1/PKG-VIDEO-001').httpMetadata.contentType, 'video/webm');
  res = await handlePremiumRoute(p, user, mediaReq('PUT', '/casino/premium/media/PKG-VIDEO-001', new Uint8Array([9, 9]), 'video/webm'));
  assert.equal(res.status, 200); // replace
  assert.equal((await res.json()).media.replaced, true);
  res = await handlePremiumRoute(p, user, mediaReq('GET', '/casino/premium/media/PKG-VIDEO-001'));
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('Content-Type'), 'video/webm');
  assert.deepEqual([...new Uint8Array(await res.arrayBuffer())], [9, 9]);
  res = await handlePremiumRoute(p, user, req('GET', '/casino/premium/outbox'));
  assert.equal((await res.json()).packages[0].status, 'queued-gated'); // storage is not delivery
});

test('media route: ownership, package-type and content-type discipline', async () => {
  const { p } = setupMedia(); const user = { id: 'user-1' }, other = { id: 'user-2' };
  await handlePremiumRoute(p, user, req('POST', '/casino/premium/outbox', VID_PKG()));
  await handlePremiumRoute(p, user, req('POST', '/casino/premium/outbox', PKG())); // replay-type package
  let res = await handlePremiumRoute(p, other, mediaReq('PUT', '/casino/premium/media/PKG-VIDEO-001', new Uint8Array([1]), 'video/webm'));
  assert.equal(res.status, 404); // not the owner's package
  res = await handlePremiumRoute(p, user, mediaReq('PUT', '/casino/premium/media/PKG-TEST-0001', new Uint8Array([1]), 'video/webm'));
  assert.equal(res.status, 409); // replay packages carry no uploadable bytes
  res = await handlePremiumRoute(p, user, mediaReq('PUT', '/casino/premium/media/PKG-VIDEO-001', new Uint8Array([1]), 'video/quicktime'));
  assert.equal(res.status, 415);
  res = await handlePremiumRoute(p, user, mediaReq('PUT', '/casino/premium/media/PKG-VIDEO-001', new Uint8Array(0), 'video/webm'));
  assert.equal(res.status, 413); // empty body refused
});

test('media route: without the PREMIUM_MEDIA binding the routes answer 503 and the rest works', async () => {
  const { p } = setup(); const user = { id: 'user-1' }; // no bucket injected
  await handlePremiumRoute(p, user, req('POST', '/casino/premium/outbox', VID_PKG()));
  const res = await handlePremiumRoute(p, user, mediaReq('PUT', '/casino/premium/media/PKG-VIDEO-001', new Uint8Array([1]), 'video/webm'));
  assert.equal(res.status, 503);
  assert.match((await res.json()).error, /PREMIUM_MEDIA/);
});
