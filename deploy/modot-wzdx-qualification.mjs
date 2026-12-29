// Network-free, aggregate-only WZDx 4.1 source qualification. Not an event adapter.
export const SOURCE = Object.freeze({
  url: 'https://traveler.modot.org/timconfig/feed/desktop/mo_wzdx.json',
  publisher: 'Missouri Department of Transportation',
  license: 'https://creativecommons.org/publicdomain/zero/1.0/',
  version: '4.1', sourceId: 'tms_work_zone', frequencySeconds: 180,
  // Diagnostic budgets, not a provider SLA. Exact boundaries expire.
  maxFeedAgeSeconds: 600, maxEventUpdateAgeSeconds: 600,
  maxFeatures: 5000, maxCoordinates: 200000, maxBytes: 5 * 1024 * 1024
});
const limits = SOURCE;
const impacts = new Set(['all-lanes-closed','some-lanes-closed','all-lanes-open','unknown']);
const directions = new Set(['eastbound','westbound','northbound','southbound']);
const flags = ['is_start_date_verified','is_end_date_verified','is_start_position_verified','is_end_position_verified'];
const obj = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const secs = n => BigInt(n) * 1000000000n;
// WZDx sample uses 7 fractional digits. Preserve exact nanosecond ordering; no Date.parse rollover.
export function utcNs(s) {
  if (typeof s !== 'string') return null;
  const m = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2})(?:\.(\d{1,9}))?Z$/.exec(s);
  if (!m) return null;
  const ms = Date.parse(m[1]+'Z');
  if (!Number.isSafeInteger(ms) || new Date(ms).toISOString().slice(0,19) !== m[1]) return null;
  return BigInt(ms)*1000000n + BigInt((m[2]||'').padEnd(9,'0'));
}
const fresh = (stamp, now, max) => stamp !== null && stamp <= now && now-stamp < secs(max);
const ageMs = (stamp, now) => Number(now-stamp)/1e6;
const base = (status,reason) => ({status,reason,sourceClass:'ROAD_EVENT_CATALOG',observedPositions:0,verifiedActiveWorkZones:0,productionAdmitted:false,routeGeometryAdmitted:false,cacheAdmitted:false});
const blank = () => ({records:0,estimatedOrIncompleteDates:0,unverifiedPositions:0,missingEventUpdate:0,invalidOrFutureEventUpdate:0,staleEventUpdate:0,freshEventUpdate:0,invalidWindow:0,windowIncludesReceipt:0,futureWindow:0,endedWindow:0,allMetadataGates:0,impacts:Object.fromEntries([...impacts].map(k=>[k,0]))});
function classify(row,receipt,stats) {
  stats.records++;
  if (!row.datesVerified) stats.estimatedOrIncompleteDates++;
  if (!row.posVerified) stats.unverifiedPositions++;
  if (row.updateClass==='MISSING') stats.missingEventUpdate++;
  else if (row.updateClass==='INVALID_OR_FUTURE') stats.invalidOrFutureEventUpdate++;
  else if (row.updateClass==='STALE') stats.staleEventUpdate++;
  else stats.freshEventUpdate++;
  const validWindow=row.end>row.start;
  const inWindow=validWindow&&row.start<=receipt&&receipt<row.end;
  if(!validWindow)stats.invalidWindow++;
  else if(inWindow)stats.windowIncludesReceipt++;
  else if(row.start>receipt)stats.futureWindow++;
  else stats.endedWindow++;
  // This is only metadata completeness, never proof of current field state.
  if(inWindow&&row.datesVerified&&row.posVerified&&row.updateClass==='FRESH')stats.allMetadataGates++;
  stats.impacts[row.impact]++;
}
// Caller supplies independently trusted HTTPS completion/metadata; cannot authenticate transport here.
export function qualifyModot(feed, transport, registry) {
  const unavailable = reason=>base('UNAVAILABLE',reason);
  if(!obj(registry)||registry.state!=='missouri'||registry.issuingorganization!=='Missouri DOT'||registry.feedname!=='modot'||
    registry.url?.url!==limits.url||registry.format!=='json'||registry.active!==true||registry.datafeed_frequency_update!=='3m'||
    registry.version!==limits.version||registry.needapikey!==false) return unavailable('REGISTRY_PROFILE_CHANGED');
  if(!obj(transport)||transport.url!==limits.url||transport.httpStatus!==200||!['application/json','application/geo+json'].includes(transport.contentType)||
    !Number.isSafeInteger(transport.bytes)||transport.bytes<1||transport.bytes>limits.maxBytes) return unavailable('TRANSPORT_UNREVIEWED');
  const now=utcNs(transport.receivedAt);
  if(now===null)return unavailable('RECEIPT_INVALID');
  if(!obj(feed)||feed.type!=='FeatureCollection'||!obj(feed.feed_info)||!Array.isArray(feed.features)||feed.features.length>limits.maxFeatures)return unavailable('PAYLOAD_PROFILE');
  const info=feed.feed_info;
  if(info.publisher!==limits.publisher||info.version!==limits.version||info.license!==limits.license||info.update_frequency!==limits.frequencySeconds||
    !Array.isArray(info.data_sources)||info.data_sources.length!==1)return unavailable('SOURCE_OR_RIGHTS_CHANGED');
  const source=info.data_sources[0], generated=utcNs(info.update_date);
  if(!obj(source)||source.data_source_id!==limits.sourceId||source.organization_name!==limits.publisher||
    source.update_frequency!==limits.frequencySeconds)return unavailable('SOURCE_IDENTITY_CHANGED');
  const updated=utcNs(source.update_date);
  if(!fresh(generated,now,limits.maxFeedAgeSeconds)||!fresh(updated,now,limits.maxFeedAgeSeconds)||updated>generated)return unavailable('STALE_OR_FUTURE_HEADER');
  const statewide=blank(),directI70=blank(),ids=new Set();
  let coordinateCount=0;
  for(const f of feed.features) {
    if(!obj(f)||f.type!=='Feature'||typeof f.id!=='string'||!f.id||f.id.length>256||ids.has(f.id)||
      !obj(f.properties)||!obj(f.geometry)||f.geometry.type!=='LineString'||!Array.isArray(f.geometry.coordinates)||
      f.geometry.coordinates.length<2)return unavailable('EVENT_PROFILE');
    ids.add(f.id);
    coordinateCount+=f.geometry.coordinates.length;
    if(coordinateCount>limits.maxCoordinates)return unavailable('COORDINATE_BUDGET');
    // Shape structure only, absolutely no geographic alignment claim. No coordinates returned.
    for(const c of f.geometry.coordinates)if(!Array.isArray(c)||c.length!==2||!c.every(Number.isFinite)||Math.abs(c[0])>180||Math.abs(c[1])>90)return unavailable('GEOMETRY_PROFILE');
    const p=f.properties,c=p.core_details;
    if(!obj(c)||c.event_type!=='work-zone'||c.data_source_id!==limits.sourceId||
      !Array.isArray(c.road_names)||c.road_names.length<1||c.road_names.length>32||
      !c.road_names.every(n=>typeof n==='string'&&n.length>0&&n.length<=256)||!directions.has(c.direction)||
      !impacts.has(p.vehicle_impact)||!flags.every(k=>typeof p[k]==='boolean'))return unavailable('EVENT_PROFILE');
    const start=utcNs(p.start_date),end=utcNs(p.end_date);
    if(start===null||end===null)return unavailable('EVENT_WINDOW_INVALID');
    let updateClass='MISSING';
    // Neither feed_info.update_date, HTTP Last-Modified nor receipt can substitute.
    if(Object.hasOwn(c,'update_date')) {
      const eventUpdate=utcNs(c.update_date);
      updateClass=eventUpdate===null||eventUpdate>now||eventUpdate>generated?'INVALID_OR_FUTURE':fresh(eventUpdate,now,limits.maxEventUpdateAgeSeconds)?'FRESH':'STALE';
    }
    const row={start,end,updateClass,datesVerified:p.is_start_date_verified&&p.is_end_date_verified,
      posVerified:p.is_start_position_verified&&p.is_end_position_verified,impact:p.vehicle_impact};
    classify(row,now,statewide);
    // Exact publisher tag only; no bare "70", substring, ramps or geographic inference.
    if(c.road_names.includes('IS 70'))classify(row,now,directI70);
  }
  return {...base('QUALIFIED_CATALOG_ONLY','FIELD_STATE_AND_RUNTIME_NOT_VERIFIED'),feedGeneratedAt:info.update_date,
    sourceUpdatedAt:source.update_date,receivedAt:transport.receivedAt,feedAgeMs:ageMs(generated,now),sourceAgeMs:ageMs(updated,now),
    publisher:limits.publisher,license:limits.license,sourceVersion:limits.version,
    statewide,directI70,directI70Definition:'exact road_names member IS 70; not geometrically verified'};
}
