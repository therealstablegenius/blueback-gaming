// Run only against a hash-verified LOCAL normalizer file. No provider calls.
import {resolve} from 'node:path';import {pathToFileURL} from 'node:url';
import {auditRailFixture} from './rail-lineage-fixture-gate.mjs';
import {NOW,fixture,restampedOld} from './rail-lineage-fictional-samples.mjs';
const args=process.argv.slice(2);
if(args.length>1)throw Error('Supply at most one local path');
const modulePath=resolve(args[0]??'src/kc-rail.mjs');
const {normalizeRail}=await import(pathToFileURL(modulePath).href);
const run=f=>{const d=normalizeRail(f.bridge,NOW,'Synthetic fixture only','LIVE');return {normalizerTrackCount:d.tracks.length,oracle:auditRailFixture(f.receipt,f.bridge,d,NOW)};};
const faithful=run(fixture()),restamped=run(restampedOld());
const result={
  evidence:'synthetic decoded receipt, no real provider',
  faithful,restamped,
  preservesOriginalHeader:faithful.oracle.diagnosticPass,
  aloneRejectsRestampedStale:restamped.normalizerTrackCount<=faithful.normalizerTrackCount,
  offlineOracleRejectsRestamped:!restamped.oracle.diagnosticPass,
  actualProviderGate:'BLOCKED'
};
console.log(JSON.stringify(result,null,2));
// Intentionally fails where adapter alone lacks source lineage. Never a deploy gate bypass.
if(!result.preservesOriginalHeader||!result.aloneRejectsRestampedStale||!result.offlineOracleRejectsRestamped)process.exitCode=1;
