// Read-only activation preflight. No network access, credentials, or raw positions in reports.
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {normalize, MAX_AGE as AIR_MAX_AGE} from '../src/kmkc-air.mjs';
import {normalizeRail} from '../src/kc-rail.mjs';

const RAIL_MAX_AGE = 30_000;
const present = v => typeof v === 'string' && v.trim().length > 0;
function safeURL(v) {
  try {
    const u = new URL(v);
    // The normalized bridge must be HTTPS with credentials in headers, never the URL.
    return u.protocol === 'https:' && !u.username && !u.password && !u.search && !u.hash;
  } catch { return false; }
}
const item = (name, value, check) => !present(value) ? [name, 'missing'] : !check(value) ? [name, 'invalid'] : null;
const configured = (fields, mode) => {
  const errors = fields.filter(Boolean);
  return {mode, readyForProviderValidation: errors.length === 0,
    missing: errors.filter(x => x[1] === 'missing').map(x => x[0]),
    invalid: errors.filter(x => x[1] === 'invalid').map(x => x[0])};
};

// Approval flags are local operator attestations, NOT licenses or Worker bindings.
// Their presence cannot substitute for checking actual provider permission and cost.
export function inspectConfig(env = {}) {
  return {
    aircraft: configured([
      item('KMKC_FEED_ENABLED',env.KMKC_FEED_ENABLED,v => v === 'true'),
      item('KMKC_FEED_URL',env.KMKC_FEED_URL,safeURL),
      item('KMKC_FEED_TOKEN',env.KMKC_FEED_TOKEN,present),
      item('KMKC_FEED_ATTRIBUTION',env.KMKC_FEED_ATTRIBUTION,v => v.trim().length <= 250),
      item('BLUEBACK_AIR_PUBLIC_DISPLAY_APPROVED',env.BLUEBACK_AIR_PUBLIC_DISPLAY_APPROVED,v => v === 'true'),
    ],'OBSERVED'),
    rail: configured([
      item('KC_RAIL_MODE',env.KC_RAIL_MODE,v => ['LIVE','GTFS_SIM'].includes(v)),
      item('KC_RAIL_URL',env.KC_RAIL_URL,safeURL),
      item('KC_RAIL_ATTRIBUTION',env.KC_RAIL_ATTRIBUTION,v => v.trim().length <= 250),
      item('BLUEBACK_RAIL_PUBLIC_DISPLAY_APPROVED',env.BLUEBACK_RAIL_PUBLIC_DISPLAY_APPROVED,v => v === 'true'),
    ],env.KC_RAIL_MODE === 'LIVE' ? 'LIVE' : env.KC_RAIL_MODE === 'GTFS_SIM' ? 'GTFS_SIM' : 'NONE')
  };
}

const inRange=(v,min,max)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
function validTrack(t,expectedSource) {
  if(!t || t.source!==expectedSource || !inRange(t.heading_deg,0,359.999999)) return false;
  if(expectedSource==='OBSERVED') {
    return /^anon_[a-zA-Z0-9_-]{16,64}$/.test(t.id||'') &&
      inRange(t.lat,38.97,39.28) && inRange(t.lon,-94.80,-94.39) &&
      inRange(t.alt_msl_m,190,8000) && inRange(t.speed_mps,0,350) &&
      typeof t.on_ground==='boolean' &&
      Math.hypot((t.lat-39.122935)*111320,(t.lon+94.5928233)*86400)<=15000;
  }
  return /^[a-zA-Z0-9_-]{1,80}$/.test(t.id||'') && t.kind==='streetcar' &&
    inRange(t.lat,38.99,39.17) && inRange(t.lon,-94.66,-94.49) &&
    (t.speed_mps===null || inRange(t.speed_mps,0,55));
}
function reportResult(frame,now,expectedSource,maxAge) {
  const tracks = Array.isArray(frame?.tracks) ? frame.tracks : [];
  const state = frame?.state;
  const fresh = t => typeof t === 'number' && Number.isFinite(t) && t >= now-maxAge && t <= now+2000;
  if (!['NOT_CONFIGURED','UNAVAILABLE','STALE','AVAILABLE'].includes(state)) return {result:'INVALID_ENVELOPE',count:0};
  if (state !== 'AVAILABLE') return {result:tracks.length === 0 ? state : 'INVALID_ENVELOPE',count:0};
  if (!Array.isArray(frame.tracks) || frame.source !== expectedSource || !fresh(frame.at) ||
      !present(frame.attribution) ||
      tracks.length > (expectedSource==='OBSERVED'?48:64) || new Set(tracks.map(t=>t?.id)).size !== tracks.length ||
      tracks.some(t=>!validTrack(t,expectedSource) || !fresh(t.ts_ms))) {
    return {result:'INVALID_ENVELOPE',count:0};
  }
  return {result:tracks.length === 0 ? 'NO_ELIGIBLE_TRACKS' : expectedSource === 'GTFS_SIM' ? 'SCHEDULED_TRACKS' : 'OBSERVED_TRACKS',
    count:tracks.length};
}

// Validate already-obtained, licensed normalized snapshots locally against the exact
// current adapters. No data is emitted, and fixture success does not prove a provider exists.
export function inspectSnapshots({air,rail,railMode='LIVE',now=Date.now()}) {
  if (!['LIVE','GTFS_SIM'].includes(railMode)) throw new Error('Invalid rail mode');
  const a=normalize(air,now,'Local preflight — not provider verification');
  const r=normalizeRail(rail,now,'Local preflight — not provider verification',railMode);
  return {aircraft:reportResult(a,now,'OBSERVED',AIR_MAX_AGE),rail:reportResult(r,now,railMode,RAIL_MAX_AGE)};
}
export function inspectPublicResponses({air,rail,railMode='LIVE',now=Date.now()}) {
  if (!['LIVE','GTFS_SIM'].includes(railMode)) throw new Error('Invalid rail mode');
  return {aircraft:reportResult(air,now,'OBSERVED',AIR_MAX_AGE),rail:reportResult(rail,now,railMode,RAIL_MAX_AGE)};
}
async function readJSON(path) {
  const raw=await readFile(path,'utf8');
  if (raw.length>500_000) throw new Error('Snapshot too large');
  return JSON.parse(raw);
}
async function main() {
  const [cmd, airPath, railPath, mode='LIVE']=process.argv.slice(2);
  let report, ready;
  if (cmd==='--config' && !airPath) {
    report=inspectConfig(process.env);
    ready=report.aircraft.readyForProviderValidation && report.rail.readyForProviderValidation;
  } else if (['--snapshots','--public-responses'].includes(cmd) && airPath && railPath) {
    const data={air:await readJSON(airPath),rail:await readJSON(railPath),railMode:mode};
    report=cmd==='--snapshots' ? inspectSnapshots(data) : inspectPublicResponses(data);
    // A schedule estimate or legitimately empty feed is useful, but not proof of live tracks.
    ready=report.aircraft.result==='OBSERVED_TRACKS' && report.rail.result==='OBSERVED_TRACKS';
  } else { console.error('Usage: --config | --snapshots AIR_JSON RAIL_JSON [LIVE|GTFS_SIM] | --public-responses AIR_JSON RAIL_JSON [LIVE|GTFS_SIM]'); process.exitCode=2; return; }
  console.log(JSON.stringify(report,null,2));
  if (!ready) process.exitCode=1;
}
if(process.argv[1] && import.meta.url===pathToFileURL(resolve(process.argv[1])).href) {
  main().catch(()=>{console.error('Preflight could not parse or validate its input (no values disclosed).');process.exitCode=2;});
}
