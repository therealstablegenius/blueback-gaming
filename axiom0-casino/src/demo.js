'use strict';
/**
 * CLI demo — the whole loop, end to end, in the open:
 * commit -> reveal -> verdict -> settle -> Ezmerelda narrates the
 * settled record -> the Oriole re-verifies from the export alone.
 * Then a tampered export, and the Oriole goes silent.
 *
 *   node src/demo.js [--spins 5] [--bet 10] [--export evidence.json]
 * Sandbox mode is explicit: play credits, ephemeral verdict key.
 */
const fs = require('node:fs');
const { CasinoFloor } = require('./settlement');
const { witness } = require('./oriole');
const { narrate } = require('./ezmerelda');
const { MACHINE, rtpLabel } = require('./machine');

function arg(name, fallback) {
  const i = process.argv.indexOf('--' + name);
  return i >= 0 ? process.argv[i + 1] : fallback;
}

const spins = Math.max(1, Math.min(100, parseInt(arg('spins', '5'), 10) || 5));
const bet = Math.max(1, parseInt(arg('bet', '10'), 10) || 10);

console.log('AXIOM0 CASINO — prototype core (SANDBOX: play credits, ephemeral verdict key)');
console.log(`${MACHINE.name} · ${rtpLabel()} · weights and paytable published in src/machine.js`);
console.log('Ezmerelda hosts. AXIOM0 proves. The Oriole testifies.\n');

const floor = new CasinoFloor({ mode: 'sandbox', startingBalance: 1000 });
for (let i = 0; i < spins; i++) {
  const commit = floor.commitSpin({ bet, clientNonce: 'demo-player' });
  console.log(`${commit.spinId}: committed seedHash=${commit.seedHash.slice(0, 16)}… bet=${bet} escrowed, balance=${commit.balance}`);
  const result = floor.revealAndSettle(commit.spinId);
  console.log(`  revealed reels=${result.reels.join(' · ')} payout=${result.payout} net=${result.net} verdict=${result.verdict.decision} balance=${result.balance}`);
  const line = narrate(result.record.payload);
  if (line.spoken) console.log(`  Ezmerelda: "${line.line}"`);
}

const exported = floor.exportEvidence();
const verdict = witness(exported);
console.log(`\nOriole witness over ${verdict.checked.records} exported records ` +
  `(${verdict.checked.settlements} settlements, final balance ${verdict.checked.finalBalance}): ${verdict.state}`);
if (verdict.reasons.length) console.log('  reasons:', verdict.reasons);

const tampered = JSON.parse(JSON.stringify(exported));
const target = tampered.records.find((r) => r.type === 'SETTLEMENT');
if (target) target.payload.payout += 500;
const tamperVerdict = witness(tampered);
console.log(`\nSame export with one payout quietly raised by 500: Oriole is ${tamperVerdict.state}`);
tamperVerdict.reasons.forEach((r) => console.log('  - ' + r));

const exportPath = arg('export', null);
if (exportPath) {
  fs.writeFileSync(exportPath, JSON.stringify(exported, null, 2));
  console.log(`\nEvidence exported to ${exportPath} — verify it with src/oriole.js, no floor access needed.`);
}
