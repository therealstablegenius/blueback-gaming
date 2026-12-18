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

test('floor spin settles through the gate and the Oriole sings', () => {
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

test('tampered floor export makes the Oriole silent with reasons', () => {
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
  assert.match(html, /connect-src 'none'/);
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
  assert.match(html, /connect-src 'none'/);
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
  assert.match(html, /Demo pads only/);
  assert.match(rooms, /AudioContext/);
  assert.ok(!/record your|full DAW|studio-grade recording/i.test(html));
  // Dealer placeholder slot; no campaign photo wired in.
  assert.match(html, /dealer-portrait/);
  assert.match(html, /Howard — your dealer/);
  assert.ok(!/campaign[^"]*\.(jpg|png|webp)/i.test(html));
  // Ezmerelda host presence, guardrail-checked social lines.
  assert.match(html, /id="hostLine"/);
  assert.match(rooms, /isSafeLine/);
  assert.ok(!rooms.includes('innerHTML'));
  // Walkthrough: pinned Three.js, pointer lock + WASD, phone fallback.
  assert.match(walk, /three@0\.160\.0\/build\/three\.module\.js/);
  assert.match(html, /script-src 'self' https:\/\/unpkg\.com/);
  assert.match(walk, /requestPointerLock/);
  assert.match(walk, /data-move/);
  assert.match(html, /data-move="forward"/);
  // Mystique without obscuring honesty; reduced motion respected.
  assert.match(walk, /FogExp2/);
  assert.match(css, /prefers-reduced-motion/);
  assert.match(rooms, /prefers-reduced-motion/);
  assert.match(html, /93\.74%/);
});
