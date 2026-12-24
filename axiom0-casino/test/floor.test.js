'use strict';
/**
 * Floor tests: the browser port must be the real gate, not a picture
 * of it. Crypto is verified against node:crypto both directions;
 * engine semantics mirror src/; page checks enforce CSP, textContent
 * rendering, honest labels, and phone-width fit rules.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const nc = require('node:crypto');

const C = require('../floor/crypto-lite.js');
const F = require('../floor/engine.js');
const core = require('../src/axiom0-core.js');
const machine = require('../src/machine.js');

test('crypto-lite SHA-256/SHA-512/HMAC match node:crypto', () => {
  for (const s of ['', 'abc', 'AXIOM0-CASINO-GENESIS-v1', 'x'.repeat(500), 'héllo oriole']) {
    assert.equal(C.sha256hex(s), nc.createHash('sha256').update(s, 'utf8').digest('hex'));
    assert.equal(
      C.bytesToHex(C.sha512(C.utf8(s))),
      nc.createHash('sha512').update(s, 'utf8').digest('hex'),
    );
  }
  const key = nc.randomBytes(32);
  const msg = C.utf8('spin-1:player:0');
  assert.equal(
    C.bytesToHex(C.hmacSha256(key, msg)),
    nc.createHmac('sha256', key).update(msg).digest('hex'),
  );
});

test('Ed25519 interoperates with node:crypto in both directions', () => {
  const msg = C.utf8('checkpoint digest in, signed verdict out');
  const kp = C.ed25519Keypair(nc.randomBytes(32));
  const sig = C.ed25519Sign(msg, kp.seed, kp.publicKey);
  assert.equal(C.ed25519Verify(sig, msg, kp.publicKey), true);
  const spki = Buffer.concat([Buffer.from('302a300506032b6570032100', 'hex'), kp.publicKey]);
  assert.equal(
    nc.verify(null, msg, nc.createPublicKey({ key: spki, format: 'der', type: 'spki' }), sig),
    true,
  );
  const { publicKey, privateKey } = nc.generateKeyPairSync('ed25519');
  const nodeSig = nc.sign(null, msg, privateKey);
  const rawPub = publicKey.export({ format: 'der', type: 'spki' }).subarray(12);
  assert.equal(C.ed25519Verify(nodeSig, msg, rawPub), true);
  assert.equal(C.ed25519Verify(sig, C.utf8('tampered'), kp.publicKey), false);
});

test('floor machine math is identical to src/machine.js', () => {
  assert.deepEqual(F.MACHINE.weights, machine.MACHINE.weights);
  assert.deepEqual(F.MACHINE.payThree, machine.MACHINE.payThree);
  assert.deepEqual(F.MACHINE.payPair, machine.MACHINE.payPair);
  assert.equal(F.exactRtp(), machine.exactRtp());
  assert.equal(F.rtpLabel(), 'exact RTP 93.74% (enumerated, not simulated)');
  const seed = 'ab'.repeat(32);
  assert.deepEqual(F.deriveReels(seed, 'spin-7', 'player'), machine.deriveReels(seed, 'spin-7', 'player'));
});

test('floor spin settles through the gate and the Oracle sings', () => {
  const floor = new F.CasinoFloor({ startingBalance: 1000 });
  for (let i = 0; i < 10; i++) {
    const commit = floor.commitSpin({ bet: 10, clientNonce: 'test' });
    const result = floor.revealAndSettle(commit.spinId);
    assert.equal(result.settled, true);
    assert.equal(result.verdict.decision, 'SETTLE');
    assert.equal(result.verdict.mode, 'sandbox');
  }
  const exported = floor.exportEvidence();
  assert.equal(exported.mode, 'sandbox');
  assert.match(exported.verdictKeyCustody, /ephemeral sandbox key/);
  const verdict = F.witness(exported);
  assert.equal(verdict.state, 'SINGS', verdict.reasons.join('; '));
  assert.equal(verdict.checked.settlements, 10);
  assert.equal(verdict.checked.finalBalance, floor.balance);
});

test('floor export verifies under the Node core chain verifier', () => {
  const floor = new F.CasinoFloor({ startingBalance: 1000 });
  const commit = floor.commitSpin({ bet: 25, clientNonce: 'test' });
  floor.revealAndSettle(commit.spinId);
  const exported = floor.exportEvidence();
  const check = core.verifyExport(exported);
  assert.equal(check.ok, true, check.errors.join('; '));
  assert.equal(exported.checkpointDigest, core.checkpointDigest(exported.machineId, exported.records));
});

test('tampered floor export makes the Oracle silent with reasons', () => {
  const floor = new F.CasinoFloor({ startingBalance: 1000 });
  const commit = floor.commitSpin({ bet: 10, clientNonce: 'test' });
  floor.revealAndSettle(commit.spinId);
  const copy = JSON.parse(JSON.stringify(floor.exportEvidence()));
  copy.records.find((r) => r.type === 'SETTLEMENT').payload.payout += 500;
  const verdict = F.witness(copy);
  assert.equal(verdict.state, 'SILENT');
  assert.ok(verdict.reasons.length >= 2);
});

test('cabinet claim mismatch is refused with escrow refund', () => {
  const floor = new F.CasinoFloor({ startingBalance: 1000 });
  const commit = floor.commitSpin({ bet: 10, clientNonce: 'test' });
  const result = floor.revealAndSettle(commit.spinId, { payout: 99999 });
  assert.equal(result.settled, false);
  assert.equal(result.verdict.decision, 'REFUSE');
  assert.equal(floor.balance, 1000);
  assert.equal(floor.frozen, false);
});

test('broken chain freezes the floor', () => {
  const floor = new F.CasinoFloor({ startingBalance: 1000 });
  const c1 = floor.commitSpin({ bet: 10, clientNonce: 'test' });
  floor.revealAndSettle(c1.spinId);
  floor.chain.records[1].payload.bet = 999; // alter sealed evidence
  const c2 = floor.commitSpin({ bet: 10, clientNonce: 'test' });
  const result = floor.revealAndSettle(c2.spinId);
  assert.equal(result.settled, false);
  assert.equal(floor.frozen, true);
  assert.throws(() => floor.commitSpin({ bet: 10 }), /frozen/);
});

test('Ezmerelda narrates settled records only; guardrails block bypasses', () => {
  assert.equal(F.narrate({ verdict: { decision: 'REFUSE' } }).spoken, false);
  assert.equal(F.narrate(null).spoken, false);
  for (const bad of [
    'Double your bet', 'Increase your wager now',
    'Do not stop now, the jackpot is coming', 'Next spin pays', 'Bet it all',
  ]) {
    assert.equal(F.isSafeLine(bad), false, bad);
  }
  const floor = new F.CasinoFloor({ startingBalance: 1000 });
  const commit = floor.commitSpin({ bet: 10, clientNonce: 'test' });
  const result = floor.revealAndSettle(commit.spinId);
  const line = F.narrate(result.record.payload);
  assert.equal(line.spoken, true);
  if (result.record.payload.classification === 'partial-return-net-loss') {
    assert.match(line.line, /net loss/);
  }
});

test('floor page: CSP, viewport, honest labels, no innerHTML', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'floor', 'index.html'), 'utf8');
  const js = fs.readFileSync(path.join(__dirname, '..', 'floor', 'floor.js'), 'utf8');
  const css = fs.readFileSync(path.join(__dirname, '..', 'floor', 'floor.css'), 'utf8');
  assert.match(html, /Content-Security-Policy/);
  assert.match(html, /connect-src 'self' https:/); // stage queue sync + stage streams
  assert.match(html, /name="viewport" content="width=device-width, initial-scale=1/);
  assert.match(html, /Play credits only/);
  assert.match(html, /Not playing for cash/);
  assert.match(html, /Sandbox verdict key/);
  assert.match(html, /93\.74%/);
  assert.match(html, /id="spinBtn"/);
  assert.match(html, /id="leaveBtn"/);
  assert.match(html, /id="lossLimit"/);
  assert.match(html, /id="realityCheck"/);
  assert.ok(!js.includes('innerHTML'), 'floor.js must render with textContent only');
  assert.ok(!html.includes('innerHTML'));
  // Phone-width fit rules: fluid container capped, no fixed width over 390px,
  // touch targets at least 48px.
  assert.match(css, /max-width: 520px/);
  const fixedWidths = [...css.matchAll(/(?:^|[^-])width: (\d+)px/g)].map((m) => Number(m[1]));
  assert.ok(fixedWidths.every((w) => w <= 390), 'fixed widths: ' + fixedWidths.join(','));
  assert.match(css, /min-height: 48px/);
  assert.match(css, /@media \(max-width: 360px\)/);
});

test('Blueback TV casino edition: verified sources, custom controls, honest pending', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'floor', 'index.html'), 'utf8');
  const tv = fs.readFileSync(path.join(__dirname, '..', 'floor', 'tv.js'), 'utf8');
  const css = fs.readFileSync(path.join(__dirname, '..', 'floor', 'floor.css'), 'utf8');
  // CSP admits exactly the two verified frame sources, nothing else.
  assert.match(html, /frame-src https:\/\/www\.youtube-nocookie\.com https:\/\/kansascity\.granicus\.com/);
  assert.match(html, /connect-src 'self' https:/); // stage queue sync + stage streams
  // Verified sources only: Fountain City live channel, Granicus clips, movie picks.
  assert.match(tv, /UCYYgwhGr1HSqRi_h5uPF2Kg/);
  assert.match(tv, /kansascity\.granicus\.com\/player\/clip\/14624/);
  assert.match(tv, /D3kGIiRRE-s/);
  assert.match(tv, /61nbSaU7ufc/);
  assert.ok(!tv.includes('test-streams.mux.dev'), 'no demo stream passed off as Blueback');
  assert.ok(!/archive-video\.granicus/.test(tv), '403 archive MP4s excluded');
  // Pending channels labeled, never faked.
  assert.match(tv, /kind: 'pending'/);
  assert.match(html, /Stream pending/);
  assert.match(tv, /no fake signal, ever/);
  // Custom controls all present.
  for (const id of ['tvPlayBtn', 'tvChUp', 'tvChDown', 'tvBackBtn', 'tvFwdBtn',
    'tvLiveBtn', 'tvMuteBtn', 'tvVol', 'tvFullBtn', 'tvGuideBtn', 'tvSoundBtn', 'tvGuide']) {
    assert.ok(html.includes('id="' + id + '"'), id);
    assert.ok(tv.includes("$('" + id + "')"), id + ' wired');
  }
  // Channel 2 by default, muted autoplay, tap-for-sound gesture path.
  assert.match(tv, /tune\(2\)/);
  assert.match(tv, /mute=' \+ \(soundOn \? '0' : '1'\)/);
  assert.match(tv, /enableSound/);
  assert.match(html, /Tap for sound/);
  // Casino look + phone rules; no campaign content.
  assert.match(css, /\.tv-marquee/);
  assert.match(css, /aspect-ratio: 16 \/ 9/);
  assert.ok(!/campaign|candidate|vote for/i.test(html.replace('independent of any political campaign', '')));
  assert.ok(!tv.includes('innerHTML'), 'tv.js renders with textContent only');
});

test('connected rooms: floor, TV lounge, ELI studio, walkthrough', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'floor', 'index.html'), 'utf8');
  const rooms = fs.readFileSync(path.join(__dirname, '..', 'floor', 'rooms.js'), 'utf8');
  const walk = fs.readFileSync(path.join(__dirname, '..', 'floor', 'walk.js'), 'utf8');
  const css = fs.readFileSync(path.join(__dirname, '..', 'floor', 'floor.css'), 'utf8');
  for (const room of ['floor', 'tv', 'studio', 'walk']) {
    assert.ok(html.includes('id="room-' + room + '"'), room);
    assert.ok(html.includes('data-room="' + room + '"'), room + ' tab');
  }
  // ELI studio: honest demo pads, link out, tap-for-sound.
  assert.match(html, /eliworkstation\.com/);
  assert.match(html, /class="studio-intro"[^>]*>[^<]*demo pads with real sound[^<]*full instrument lives at/i);
  assert.match(html, /id="pads" role="group" aria-label="Demo pads"/);
  assert.match(rooms, /audioCtx=BBAudio\.unlock\(\)/);
  assert.match(rooms, /BBAudio\.bind\(\$\('studioSoundBtn'\)\)/);
  const mixer = fs.readFileSync(path.join(__dirname, '..', '..', 'public', 'casino-audio.js'), 'utf8');
  assert.match(mixer, /new \(window\.AudioContext\|\|window\.webkitAudioContext\)\(\)/);
  assert.ok(!/record your|full DAW|studio-grade recording/i.test(html));
  // Dealer portrait from non-campaign reference; no campaign photo.
  assert.match(html, /dealer-portrait/);
  assert.match(html, /id="dealerImg"/);
  const portrait = fs.readFileSync(path.join(__dirname, '..', 'floor', 'dealer-portrait.js'), 'utf8');
  assert.match(portrait, /data:image\/jpeg;base64,/);
  assert.match(portrait, /never a campaign photo/);
  assert.match(html, /Howard — your dealer/);
  assert.ok(!/campaign[^"]*\.(jpg|png|webp)/i.test(html));
  // Ezmerelda host presence, guardrail-checked social lines.
  assert.match(html, /id="hostLine"/);
  assert.match(rooms, /isSafeLine/);
  assert.ok(!rooms.includes('innerHTML'));
  // Walkthrough: pinned Three.js, pointer lock + WASD, phone fallback.
  assert.match(walk, /^import \* as THREE from '\.\/three\.module\.js';/m);
  assert.equal(require('../../package.json').devDependencies.three, '0.170.0');
  assert.match(html, /script-src 'self' 'wasm-unsafe-eval' https:\/\/unpkg\.com;/);
  assert.match(walk, /requestPointerLock/);
  assert.match(walk, /data-move/);
  assert.match(html, /data-move="forward"/);
  // Mystique without obscuring honesty; reduced motion respected.
  assert.match(walk, /FogExp2/);
  assert.match(css, /prefers-reduced-motion/);
  assert.match(rooms, /prefers-reduced-motion/);
  assert.match(html, /93\.74%/);
});

test('RackSlot spec: states, transitions, virtualization window', () => {
  const Rack = require('../floor/rack.js');
  assert.equal(Rack.ROW_HEIGHT, 36);
  assert.equal(Rack.VIEWPORT_HEIGHT, 252);
  assert.equal(Rack.OVERSCAN, 2);
  const slot = Rack.createSlot({ id: 'rack-a:u04', roomId: 'eli-studio', unitIndex: 3, label: 'Ezmerelda' });
  assert.equal(slot.state, 'idle');
  Rack.transition(slot, 'active');
  Rack.transition(slot, 'agent-running');
  Rack.transition(slot, 'idle');
  assert.throws(() => Rack.transition(slot, 'agent-running'), /illegal/);
  Rack.transition(slot, 'error');
  assert.throws(() => Rack.transition(slot, 'active'), /illegal/);
  Rack.transition(slot, 'idle');
  assert.equal(Rack.unitLabel(0), 'U01');
  assert.equal(Rack.unitLabel(23), 'U24');
  // Window math: 252/36 = 7 visible, overscan 2 each side.
  assert.deepEqual(Rack.visibleWindow(0, 24), { start: 0, end: 9, offsetY: 0, totalHeight: 864 });
  assert.deepEqual(Rack.visibleWindow(360, 24), { start: 8, end: 19, offsetY: 288, totalHeight: 864 });
  assert.equal(Rack.visibleWindow(100000, 24).end, 24);
  const rack = Rack.casinoRack();
  assert.equal(rack.length, 24);
  assert.ok(rack.some((s) => s.state === 'agent-running' && s.agentPulseMs > 0));
  assert.ok(rack.some((s) => s.state === 'error')); // Ollama slot, honestly
  assert.equal(Rack.signalActive(rack, ['casino-floor']), true);
  assert.equal(Rack.signalActive(rack, ['nowhere']), false);
});

test('guardrails: presence coalescer, animation gate, layout invariants', () => {
  const Rack = require('../floor/rack.js');
  // 1. Burst collapses to the throttle window with trailing delivery.
  const emitted = [];
  let timerFn = null;
  const coalescer = Rack.createPresenceCoalescer({
    windowMs: 24,
    emit: (p) => emitted.push(p),
    schedule: (fn) => { timerFn = fn; return 1; },
    cancel: () => { timerFn = null; },
  });
  for (let i = 0; i < 50; i++) coalescer.push({ hoverSlotId: 'u' + i });
  assert.equal(emitted.length, 0);
  timerFn(); // window elapses
  assert.equal(emitted.length, 1);
  assert.equal(emitted[0].hoverSlotId, 'u49'); // trailing, latest wins
  assert.throws(() => Rack.createPresenceCoalescer({ windowMs: 100, emit: () => {} }), /16-33/);
  // 2. Animation gating.
  assert.equal(Rack.animationGate({}).animate, true);
  assert.equal(Rack.animationGate({ inViewport: false }).animate, false);
  assert.equal(Rack.animationGate({ documentHidden: true }).animate, false);
  assert.equal(Rack.animationGate({ zoom: 0.3 }).reason, 'below-lod-zoom');
  assert.equal(Rack.animationGate({ reducedMotion: true }).animate, false);
  // 3. Highlights never mutate assignment/storage state.
  const store = Rack.createRackStore(Rack.casinoRack());
  const before = JSON.stringify(store.persistedState());
  store.setHighlight('rack-a:u04');
  store.setHover('rack-c:u02', { x: 1, y: 2 });
  assert.equal(JSON.stringify(store.persistedState()), before);
  assert.equal(store.presenceSnapshot().highlightedSlotId, 'rack-a:u04');
  assert.equal(store.assignmentOf('rack-a:u04').roomId, 'casino-floor');
  assert.ok(!('highlightedSlotId' in store.persistedState()));
});

test('rack + signal edge page wiring', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'floor', 'index.html'), 'utf8');
  const rooms = fs.readFileSync(path.join(__dirname, '..', 'floor', 'rooms.js'), 'utf8');
  const css = fs.readFileSync(path.join(__dirname, '..', 'floor', 'floor.css'), 'utf8');
  assert.match(html, /id="rackViewport"/);
  assert.match(html, /1 live/);
  assert.match(html, /no Liveblocks account wired/);
  assert.match(html, /id="edgeFloorTv"/);
  assert.match(html, /id="edgeFloorStudio"/);
  assert.match(rooms, /animateMotion/);
  assert.match(rooms, /#fbbf24/);
  assert.match(rooms, /createPresenceCoalescer/);
  assert.match(rooms, /IntersectionObserver/);
  assert.match(css, /\.rack-viewport \{ height: 252px/);
  assert.match(css, /\.rack-row\.state-agent-running/);
  const ref = fs.readFileSync(path.join(__dirname, '..', 'specs', 'reference', 'RackSignalEdge.tsx'), 'utf8');
  assert.match(ref, /getSmoothStepPath/);
  assert.match(ref, /dur="1\.4s"/);
});

test('RackHighlightStore: focus, clear, TTL prune, removeUser, subscriptions', () => {
  const Rack = require('../floor/rack.js');
  let t = 100000;
  let sweepFn = null;
  const store = Rack.createRackHighlightStore({
    ttlMs: 2500, now: () => t,
    setIntervalImpl: (fn) => { sweepFn = fn; return 7; },
    clearIntervalImpl: () => { sweepFn = null; },
  });
  const seen = [];
  store.subscribeSlot('eli-studio', 'rack-c:u02', (h) => seen.push(h.length));
  const roomSeen = [];
  store.subscribeRoom('eli-studio', (h) => roomSeen.push(h.length));
  store.dispatch({ type: 'SLOT_FOCUS', roomId: 'eli-studio', slotId: 'rack-c:u02', userId: 'howard', color: '#fbbf24' });
  assert.equal(store.highlightsForSlot('eli-studio', 'rack-c:u02').length, 1);
  assert.deepEqual(seen, [1]);
  assert.deepEqual(roomSeen, [1]);
  store.dispatch({ type: 'SLOT_FOCUS', roomId: 'casino-floor', slotId: 'rack-a:u04', userId: 'howard', color: '#fbbf24' });
  store.dispatch({ type: 'SLOT_CLEAR', roomId: 'eli-studio', slotId: 'rack-c:u02', userId: 'howard' });
  assert.equal(store.highlightsForSlot('eli-studio', 'rack-c:u02').length, 0);
  // TTL expiry prunes via sweeper.
  store.dispatch({ type: 'SLOT_FOCUS', roomId: 'eli-studio', slotId: 'rack-c:u02', userId: 'howard', color: '#fbbf24' });
  t += 2501;
  sweepFn();
  assert.equal(store.highlightsForSlot('eli-studio', 'rack-c:u02').length, 0);
  // removeUser cleans all rooms.
  store.dispatch({ type: 'SLOT_FOCUS', roomId: 'casino-floor', slotId: 'rack-a:u04', userId: 'howard', color: '#fbbf24' });
  store.dispatch({ type: 'SLOT_FOCUS', roomId: 'tv-lounge', slotId: 'rack-b:u01', userId: 'howard', color: '#fbbf24' });
  store.removeUser('howard');
  assert.equal(store.size, 0);
  // roomId must not contain ':'; slotIds with ':' are fine.
  assert.throws(() => store.dispatch({ type: 'SLOT_FOCUS', roomId: 'bad:room', slotId: 'x', userId: 'u', color: '#fff' }), /must not contain/);
  // Highlights never mutate assignment state.
  const rackStore = Rack.createRackStore(Rack.casinoRack());
  const before = JSON.stringify(rackStore.persistedState());
  store.dispatch({ type: 'SLOT_FOCUS', roomId: 'casino-floor', slotId: 'rack-a:u04', userId: 'howard', color: '#fbbf24' });
  assert.equal(JSON.stringify(rackStore.persistedState()), before);
});

test('presence transport: throttle, optimistic, clear immediate, snapshot stability', () => {
  const Rack = require('../floor/rack.js');
  let t = 0;
  let timerFn = null;
  const transport = Rack.createLocalTransport();
  const presence = Rack.createRackPresence({
    userId: 'howard', transport, now: () => t,
    schedule: (fn) => { timerFn = fn; return 1; },
    cancel: () => { timerFn = null; },
  });
  // Burst: immediate + one trailing with latest.
  presence.focusSlot('eli-studio', 'rack-c:u01');
  assert.equal(transport.sent.length, 1);
  // Optimistic: local store already has it before any broadcast trail.
  assert.equal(presence.slotHighlights('eli-studio', 'rack-c:u01').length, 1);
  t = 5; presence.focusSlot('eli-studio', 'rack-c:u02');
  t = 10; presence.focusSlot('eli-studio', 'rack-c:u03');
  assert.equal(transport.sent.length, 1);
  t = 40; timerFn();
  assert.equal(transport.sent.length, 2);
  assert.equal(transport.sent[1].slotId, 'rack-c:u03');
  // Clear broadcasts immediately, inside the throttle window.
  t = 45; presence.clearSlot('eli-studio', 'rack-c:u03');
  assert.equal(transport.sent.length, 3);
  assert.equal(transport.sent[2].type, 'SLOT_CLEAR');
  // Snapshot reference stability.
  const a = presence.slotHighlights('eli-studio', 'rack-c:u01');
  const b = presence.slotHighlights('eli-studio', 'rack-c:u01');
  assert.equal(a, b);
  // Disconnect cleanup + honest presence count.
  assert.equal(presence.activeUsers(), 1);
  presence.disconnect();
  assert.equal(presence.slotHighlights('eli-studio', 'rack-c:u01').length, 0);
  // Liveblocks stub: labeled, inactive, never fakes users.
  const stub = Rack.createLiveblocksTransport({});
  assert.equal(stub.active, false);
  assert.equal(stub.activeUsers(), 1);
  assert.throws(() => stub.broadcast({}), /inactive/);
});

test('RackSlotRow: primary highlight, 3-dot cap, hover/leave wiring', () => {
  const Rack = require('../floor/rack.js');
  const highlights = [1, 2, 3, 4, 5].map((i) => ({
    userId: 'u' + i, roomId: 'eli-studio', slotId: 'rack-c:u02',
    color: '#00000' + i, expiresAt: 9999,
  }));
  assert.equal(Rack.primaryHighlight(highlights).userId, 'u1');
  assert.equal(Rack.primaryHighlight([]), null);
  assert.equal(Rack.presenceDots(highlights).length, 3);
  assert.equal(Rack.presenceDots(highlights, 3)[2].userId, 'u3');
  const rooms = fs.readFileSync(path.join(__dirname, '..', 'floor', 'rooms.js'), 'utf8');
  assert.match(rooms, /pointerenter/);
  assert.match(rooms, /pointermove/);
  assert.match(rooms, /pointerleave/);
  assert.match(rooms, /translate3d/);
  assert.match(rooms, /boxShadow = '0 0 0 1px '/);
  const css = fs.readFileSync(path.join(__dirname, '..', 'floor', 'floor.css'), 'utf8');
  assert.match(css, /transition: box-shadow 150ms/);
  assert.match(css, /animations-paused \.rack-presence-dot/);
});

test('Unit 03 acceptance: broadcast ceiling, targeted updates, timer cleanup', () => {
  const Rack = require('../floor/rack.js');
  // <=30 broadcasts/sec under scrub load (33ms trailing throttle).
  let t = 0;
  const timers = [];
  const transport = Rack.createLocalTransport();
  const presence = Rack.createRackPresence({
    userId: 'howard', transport, now: () => t,
    schedule: (fn, ms) => { timers.push({ fn, at: t + ms }); return timers.length; },
    cancel: () => {},
  });
  for (let i = 0; i < 200; i++) {
    t = i * 5; // 200 hovers in 1s of scrubbing
    presence.focusSlot('eli-studio', 'rack-c:u' + String((i % 24) + 1).padStart(2, '0'));
    timers.filter((x) => x.at <= t).forEach((x) => x.fn());
    timers.length = 0;
  }
  assert.ok(transport.sent.length <= 31, 'broadcasts=' + transport.sent.length);
  // Targeted updates: only the affected slot/room subscribers fire.
  const store = Rack.createRackHighlightStore({ ttlMs: 2200 });
  let slotHits = 0, otherHits = 0, roomHits = 0;
  store.subscribeSlot('eli-studio', 'rack-c:u02', () => slotHits++);
  store.subscribeSlot('eli-studio', 'rack-c:u03', () => otherHits++);
  store.subscribeRoom('eli-studio', () => roomHits++);
  store.dispatch({ type: 'SLOT_FOCUS', roomId: 'eli-studio', slotId: 'rack-c:u02', userId: 'howard', color: '#fbbf24' });
  assert.equal(slotHits, 1);
  assert.equal(otherHits, 0);
  assert.equal(roomHits, 1);
  // TTL prune + timer cleanup on teardown: sweeper stops when empty.
  let cleared = false;
  let sweepFn = null;
  let now = 0;
  const store2 = Rack.createRackHighlightStore({
    ttlMs: 100, now: () => now,
    setIntervalImpl: (fn) => { sweepFn = fn; return 9; },
    clearIntervalImpl: () => { cleared = true; },
  });
  store2.dispatch({ type: 'SLOT_FOCUS', roomId: 'eli-studio', slotId: 'rack-c:u02', userId: 'howard', color: '#fbbf24' });
  now = 101;
  sweepFn();
  assert.equal(store2.size, 0);
  assert.equal(cleared, true);
});

test('opening video, first-person hallway, top room hyperlinks', () => {
  const Opening = require('../floor/opening.js');
  assert.deepEqual(Opening.parseRoute(''), { view: 'opening' });
  assert.deepEqual(Opening.parseRoute('#/hallway'), { view: 'hallway' });
  assert.deepEqual(Opening.parseRoute('#/floor'), { view: 'room', room: 'floor' });
  assert.deepEqual(Opening.parseRoute('#/dominoes'), { view: 'room', room: 'dominoes' });
  assert.deepEqual(Opening.parseRoute('#/tv'), { view: 'room', room: 'tv' });
  assert.deepEqual(Opening.parseRoute('#/studio'), { view: 'room', room: 'studio' });
  const html = fs.readFileSync(path.join(__dirname, '..', 'floor', 'index.html'), 'utf8');
  // HRM opening: muted inline autoplay, poster seal, skip + sound, credit.
  assert.match(html, /<video id="openingVideo" autoplay muted playsinline/);
  assert.match(html, /poster="hrm-seal-poster\.jpg"/);
  assert.match(html, /src="hrm-opening\.mp4"/);
  assert.match(html, /id="openingSkip"/);
  assert.match(html, /id="openingSound"/);
  assert.match(html, /Sean Icyroc Raspberry/);
  assert.match(html, /media-src 'self'/);
  // Top-of-page room hyperlinks (fast path) incl. hallway.
  for (const r of ['hallway', 'floor', 'tv', 'studio', 'walk']) {
    assert.match(html, new RegExp('class="room-tab[^"]*" data-room="' + r + '" href="#/' + r + '"'));
  }
  // First-person hallway doors with signage, choose to enter and play.
  for (const [href, sign] of [['#/tv', 'Blueback TV Lounge'], ['#/floor', 'Casino Floor'], ['#/studio', 'ELI Studio']]) {
    assert.match(html, new RegExp('class="fp-door[^"]*" href="' + href + '"'));
    assert.ok(html.includes(sign), sign);
  }
  assert.match(html, /id="hallwayAdvance"/);
  assert.match(html, /id="hallwayLook"/);
  const js = fs.readFileSync(path.join(__dirname, '..', 'floor', 'opening.js'), 'utf8');
  assert.match(js, /requestPointerLock/);
  assert.match(js, /enterLookedDoor/);
  assert.match(js, /prefers-reduced-motion/);
  const css = fs.readFileSync(path.join(__dirname, '..', 'floor', 'floor.css'), 'utf8');
  assert.match(css, /\.rooms-nav \{[^}]*position: sticky; top: 0/s);
  // Deploy ships opening assets; honest labels intact.
  const deploy = fs.readFileSync(path.join(__dirname, '..', 'deploy-bluebackgaming.py'), 'utf8');
  for (const f of ['opening.js', 'hrm-opening.mp4', 'hrm-seal-poster.jpg']) assert.ok(deploy.includes(f), f);
  const original = path.join(__dirname, '..', 'floor', 'hrm-opening.mp4');
  const fallback = path.join(__dirname, '..', '..', 'public', 'media', 'blueback-opening.mp4');
  const actual = fs.readFileSync(fs.existsSync(original) ? original : fallback);
  assert.ok(actual.length > 100000);
  assert.equal(actual.subarray(4,8).toString(),'ftyp');
  assert.match(html, /Not playing for cash/);
  assert.match(html, /93\.74%/);
});

test('777 play mode: classic cabinet, decluttered, exit + proof menu', () => {
  const fs = require('fs'); const path = require('path');
  const html = fs.readFileSync(path.join(__dirname, '..', 'floor', 'index.html'), 'utf8');
  const css = fs.readFileSync(path.join(__dirname, '..', 'floor', 'floor.css'), 'utf8');
  const js = fs.readFileSync(path.join(__dirname, '..', 'floor', 'floor.js'), 'utf8');
  assert.match(html, /seven-marquee/);
  assert.match(html, /class="payline"/);
  assert.match(html, /id="detailsBtn"/);
  assert.match(html, /class="play-exit" href="#\/hallway"/);
  assert.match(html, /id="orioleMini"/);
  assert.match(css, /body\[data-room="floor"\]:not\(\.show-details\) \.masthead/);
  assert.match(css, /\.reel\.sym-seven/);
  assert.match(js, /show-details/);
  assert.match(js, /🍒/);
  // Math unchanged: exact RTP label still enumerated 93.74%.
  assert.match(html, /93\.74%/);
});

test('dominoes: double-six logic, honest AI, cast strip both visible', () => {
  const D = require('../floor/dominoes.js');
  assert.equal(D.buildSet().length, 28);
  assert.deepEqual(D.place([], [6, 6], 'right'), [[6, 6]]);
  assert.deepEqual(D.place([[6, 6]], [6, 3], 'right'), [[6, 6], [6, 3]]);
  assert.deepEqual(D.place([[6, 6]], [3, 6], 'left'), [[3, 6], [6, 6]]);
  assert.equal(D.place([[6, 6]], [2, 3], 'right'), null);
  assert.equal(D.pips([[6, 6], [0, 1]]), 13);
  assert.ok(D.aiMove([[6, 1], [2, 2]], [[6, 6]]));
  assert.equal(D.aiMove([[2, 3]], [[6, 6]]), null);
  const fs = require('fs'); const path = require('path');
  const html = fs.readFileSync(path.join(__dirname, '..', 'floor', 'index.html'), 'utf8');
  assert.match(html, /id="room-dominoes"/);
  assert.match(html, /house AI/);
  assert.match(html, /cast-strip/);
  assert.match(html, /castDealerImg/);
  assert.match(html, /Ezmerelda<\/strong> hosts/);
  const deploy = fs.readFileSync(path.join(__dirname, '..', 'deploy-bluebackgaming.py'), 'utf8');
  assert.ok(deploy.includes('dominoes.js'));
});

test('photoreal art layer: fail-safe loader, every referenced module exists and decodes to a WebP', () => {
  const floor = (n) => fs.readFileSync(path.join(__dirname, '..', 'floor', n), 'utf8');
  const loader = floor('photo-art.js');
  assert.match(loader, /photo.*off/);            // ?photo=off kill switch
  assert.match(loader, /catch/);                 // a failed module must never break the page
  assert.match(loader, /data:image\//);
  const pages = { 'i70.html': ['photo-i70-keyart.js', 'photo-i70-rig.js', 'photo-i70-weigh.js', 'photo-i70-chase.js'],
                  'estates.html': ['photo-estate.js', 'photo-stallion.js', 'photo-clydesdales.js', 'photo-horsechase.js'],
                  'truth-ave.html': ['photo-i70-keyart.js'] };
  for (const [page, mods] of Object.entries(pages)) {
    const html = floor(page);
    assert.match(html, /photo-art\.js/, page + ' loads the art layer');
    for (const m of mods) assert.ok(html.includes('data-photo="./' + m + '"'), page + ' references ' + m);
  }
  const allMods = [...new Set(Object.values(pages).flat())];
  for (const m of allMods) {
    const js = floor(m);
    const b64 = [...js.matchAll(/'([A-Za-z0-9+/=]+)'/g)].map((x) => x[1]).join('');
    const buf = Buffer.from(b64, 'base64');
    assert.equal(buf.subarray(0, 4).toString('ascii'), 'RIFF', m + ' decodes to a WebP (RIFF)');
    assert.equal(buf.subarray(8, 12).toString('ascii'), 'WEBP', m);
    assert.ok(buf.length > 100000, m + ' is a real photo, not a stub');
  }
  const build = fs.readFileSync(path.join(__dirname, '..', '..', 'deploy', 'build-casino.mjs'), 'utf8');
  for (const m of ['photo-art.js', ...allMods]) assert.ok(build.includes("'" + m + "'"), 'build allowlist carries ' + m);
});

test('photoreal art is IN the game worlds: I-70 roadside boards + estate stable/gate panels, fail-safe', () => {
  const floor = (n) => fs.readFileSync(path.join(__dirname, '..', 'floor', n), 'utf8');
  const i70 = floor('i70.js');
  assert.match(i70, /PHOTO_BOARDS/);
  for (const m of ['photo-i70-keyart.js', 'photo-i70-rig.js', 'photo-horsechase.js', 'photo-i70-chase.js', 'photo-i70-weigh.js'])
    assert.ok(i70.includes(m), 'i70 board for ' + m);
  assert.match(i70, /boards\.push\(\{ g, s \}\)/);   // rides the existing billboard visibility system
  assert.match(i70, /photo.*off/);
  const ew = floor('estate-world.js');
  for (const m of ['photo-stallion.js', 'photo-clydesdales.js', 'photo-estate.js'])
    assert.ok(ew.includes(m), 'estate panel for ' + m);
  assert.match(ew, /catch \{ \/\* decoration only \*\//);
});

test('sunken town mini dive page is on the floor, wired to the photo-dive plates', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'floor', 'sunken-town.html'), 'utf8');
  // Floor CSP is script-src/style-src 'self': no inline code or styles allowed.
  assert.ok(!/<style[\s>]/.test(html) && !/<script>/.test(html), 'no inline style/script blocks');
  assert.match(html, /sunken-town\.css/);
  assert.match(html, /sunken-town\.js/);
  const js = fs.readFileSync(path.join(__dirname, '..', 'floor', 'sunken-town.js'), 'utf8');
  for (const m of ['photo-dive-surface.js', 'photo-dive-town.js', 'photo-dive-cave.js', 'photo-dive-chamber.js'])
    assert.ok(js.includes(m), 'mini dive uses ' + m);
  assert.match(js, /8 golden ciphers/);
  const build = fs.readFileSync(path.join(__dirname, '..', '..', 'deploy', 'build-casino.mjs'), 'utf8');
  for (const f of ["'sunken-town.html'", "'sunken-town.css'", "'sunken-town.js'"])
    assert.ok(build.includes(f), 'build carries ' + f);
  const policy = fs.readFileSync(path.join(__dirname, '..', '..', 'src', 'site-assets.ts'), 'utf8');
  assert.match(policy, /sunken-town\.html.*return FLOOR/);
});

test('sunken town has a REAL 3D dive mode (three.js swim, 8 ciphers in the water)', () => {
  const js = fs.readFileSync(path.join(__dirname, '..', 'floor', 'sunken-town-3d.js'), 'utf8');
  assert.match(js, /three\.module\.js/);
  assert.match(js, /WebGLRenderer/);
  assert.match(js, /the Altar/);
  assert.match(js, /spots = \[/);
  const html = fs.readFileSync(path.join(__dirname, '..', 'floor', 'sunken-town.html'), 'utf8');
  assert.match(html, /dive3dBtn/);
  assert.match(html, /sunken-town-3d\.js/);
  const build = fs.readFileSync(path.join(__dirname, '..', '..', 'deploy', 'build-casino.mjs'), 'utf8');
  assert.ok(build.includes("'sunken-town-3d.js'"), 'build carries sunken-town-3d.js');
});

test('sunken town 3D: dry cave, monsters that bite, the squeeze, mud, and the Golden Sauce', () => {
  const js = fs.readFileSync(path.join(__dirname, '..', 'floor', 'sunken-town-3d.js'), 'utf8');
  assert.match(js, /DRY CAVE/);
  assert.match(js, /GONNA EAT YOU/);
  assert.match(js, /OOVERMOB BIT YOUR LEG OFF/);
  assert.match(js, /legTimer/);
  assert.match(js, /GOLDEN SAUCE/);
  assert.match(js, /mud pushes back/);
  assert.match(js, /squeezeSlab/);
  assert.match(js, /S\.sauce/);
});

test('river run: helm URL redirects to the running-boat game, photoreal plates serve it', () => {
  const hall = fs.readFileSync(path.join(__dirname, '..', 'floor', 'index.html'), 'utf8');
  assert.ok(!hall.includes('href="./river-run.html"'), 'helm view card is gone from the hallway');
  const build = fs.readFileSync(path.join(__dirname, '..', '..', 'deploy', 'build-casino.mjs'), 'utf8');
  const site = fs.readFileSync(path.join(__dirname, '..', '..', 'src', 'site-assets.ts'), 'utf8');
  assert.ok(site.includes("'/casino-floor/river-run.html':'/casino-floor/riverboat.html'"), 'helm URL redirects to the running-boat game');
  assert.ok(build.includes("'riverboat-art.js'"), 'riverboat art module ships');
  const art = fs.readFileSync(path.join(__dirname, '..', 'floor', 'riverboat-art.js'), 'utf8');
  assert.match(art, /river-plate-launch\.js/); assert.match(art, /river-plate-interior\.js/);
  const rb = fs.readFileSync(path.join(__dirname, '..', 'floor', 'riverboat.js'), 'utf8');
  assert.match(rb, /riverboat-art\.js/);
});
