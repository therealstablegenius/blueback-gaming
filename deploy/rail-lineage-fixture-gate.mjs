// Offline-only independent fixture oracle. NOT a GTFS-RT decoder, provider
// adapter, credential gate, or source of actual vehicle observations.
export const FIXTURE_KIND='SYNTHETIC_GTFS_RT';
export const MAX_AGE_MS=30_000, FUTURE_SKEW_MS=2_000;
const LIMIT=64;
const keyOK=v=>typeof v==='string'&&/^fixture_[a-z0-9]{1,16}$/.test(v);
const isObject=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const own=(o,k)=>isObject(o)&&Object.hasOwn(o,k);
const secMs=v=>Number.isSafeInteger(v)&&v>0&&v<=Math.floor(Number.MAX_SAFE_INTEGER/1000)?v*1000:null;
const fresh=(t,now)=>Number.isSafeInteger(t)&&t>0&&now-t<MAX_AGE_MS&&t-now<=FUTURE_SKEW_MS;
const fixedRoute='fixture-streetcar-route';

// Receipt is an invented representation of fields a presence-aware decoder
// would expose. No protobuf bytes, real route IDs, vehicle IDs, or positions.
export function auditRailFixture(receipt,bridge,delivered,now){
  const reasons=new Set();
  let sourceCount=0, freshCount=0, bridgeCount=0, deliveredCount=0;
  const result=()=>Object.freeze({
    diagnosticPass:reasons.size===0,
    productionEligible:false,
    evidenceClass:FIXTURE_KIND,
    sourceCount,freshCount,bridgeCount,deliveredCount,
    reasons:Object.freeze([...reasons].sort())
  });
  if(!Number.isSafeInteger(now)||now<=0||now>Number.MAX_SAFE_INTEGER-FUTURE_SKEW_MS){reasons.add('BAD_CLOCK');return result();}
  if(!isObject(receipt)||receipt.evidenceKind!==FIXTURE_KIND||!isObject(receipt.header)||!Array.isArray(receipt.entities)||receipt.entities.length>LIMIT){reasons.add('BAD_FIXTURE');return result();}
  const header=receipt.header, headerMs=own(header,'timestampSec')?secMs(header.timestampSec):null;
  if(header.version!=='2.0'||header.incrementality!=='FULL_DATASET'||!fresh(headerMs,now)){reasons.add('HEADER_UNQUALIFIED');return result();}
  const all=new Set(), qualified=new Map();
  sourceCount=receipt.entities.length;
  for(const entity of receipt.entities){
    if(!isObject(entity)||!keyOK(entity.key)||all.has(entity.key)){reasons.add('SOURCE_ID_AMBIGUOUS');continue;}
    all.add(entity.key);
    const positionMs=own(entity,'positionTimestampSec')?secMs(entity.positionTimestampSec):null;
    // Route and observation class are only fictional acceptance fixture scope.
    if(entity.route!==fixedRoute||entity.kind!=='vehicle-position'||!fresh(positionMs,now)||positionMs>headerMs+FUTURE_SKEW_MS)continue;
    qualified.set(entity.key,positionMs);
  }
  freshCount=qualified.size;
  if(!isObject(bridge)||bridge.source!=='LIVE'||!Array.isArray(bridge.tracks)||bridge.tracks.length>LIMIT){reasons.add('BRIDGE_CLASS_OR_SHAPE');return result();}
  bridgeCount=bridge.tracks.length;
  if(bridge.at!==headerMs)reasons.add('BRIDGE_HEADER_RESTAMPED');
  const bridged=new Map(), bSeen=new Set();
  for(const track of bridge.tracks){
    if(!isObject(track)||!keyOK(track.id)||bSeen.has(track.id)){reasons.add('BRIDGE_ID_AMBIGUOUS');continue;}
    bSeen.add(track.id);
    const original=qualified.get(track.id);
    if(original===undefined){reasons.add('BRIDGE_UNQUALIFIED_POSITION');continue;}
    if(track.source!=='LIVE'||track.kind!=='streetcar'||track.public_eligible!==true){reasons.add('BRIDGE_TRACK_CLASS_OR_FLAG');continue;}
    if(track.ts_ms!==original){reasons.add('BRIDGE_POSITION_RESTAMPED');continue;}
    bridged.set(track.id,original);
  }
  if(!isObject(delivered)||delivered.source!=='LIVE'||!Array.isArray(delivered.tracks)||delivered.tracks.length>LIMIT){reasons.add('DELIVERY_CLASS_OR_SHAPE');return result();}
  deliveredCount=delivered.tracks.length;
  if(delivered.state==='AVAILABLE'){
    if(delivered.at!==headerMs)reasons.add('DELIVERY_HEADER_RESTAMPED');
  }else if(!['STALE','UNAVAILABLE'].includes(delivered.state)||deliveredCount!==0){
    reasons.add('DELIVERY_STATE');
  }
  const dSeen=new Set();
  for(const track of delivered.tracks){
    if(!isObject(track)||!keyOK(track.id)||dSeen.has(track.id)){reasons.add('DELIVERY_ID_AMBIGUOUS');continue;}
    dSeen.add(track.id);
    const original=bridged.get(track.id);
    if(original===undefined){reasons.add('DELIVERY_UNQUALIFIED_POSITION');continue;}
    if(track.source!=='LIVE'||track.kind!=='streetcar'){reasons.add('DELIVERY_TRACK_CLASS');continue;}
    if(track.ts_ms!==original)reasons.add('DELIVERY_POSITION_RESTAMPED');
  }
  return result();
}
