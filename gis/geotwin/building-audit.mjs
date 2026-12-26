// Development-only aggregate evidence audit for the existing KC v1 tile.
// Never fetches data, exports coordinates/addresses, or changes the map.
export const GRID = Object.freeze({lat0: 38.82, lon0: -94.784, dLat: .004, dLon: .005, rows: 145, cols: 88});
const CORE = {c0:44,c1:47,r0:67,r1:73};
const INPUTS = new Set(['legacy-unverified', 'repository-reference-fixture', 'synthetic-fixture']);
const LIMIT = 10000;
const MAX_VERTICES = 512;
const MAX_RING_WORK = 4_000_000; // cap worst-case pair checks across one audit
const MAX_OFFSET = 1000000; // QA guard: not a statement about the size of real buildings.
const ptKey = ([x,y]) => x + ',' + y;
const compare = (a,b) => a[0]-b[0] || a[1]-b[1];
const rotate = (p,i) => p.slice(i).concat(p.slice(0,i));
const sign = x => Math.sign(x);
const cross = (a,b,c) => (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
function between(a,b,c) {
  return c[0]>=Math.min(a[0],b[0]) && c[0]<=Math.max(a[0],b[0]) &&
    c[1]>=Math.min(a[1],b[1]) && c[1]<=Math.max(a[1],b[1]);
}
function intersects(a,b,c,d) {
  const abC = cross(a,b,c), abD = cross(a,b,d), cdA = cross(c,d,a), cdB = cross(c,d,b);
  return (sign(abC)*sign(abD)<0 && sign(cdA)*sign(cdB)<0) ||
    (abC===0 && between(a,b,c)) || (abD===0 && between(a,b,d)) ||
    (cdA===0 && between(c,d,a)) || (cdB===0 && between(c,d,b));
}
function validRing(flat) {
  if (!Array.isArray(flat) || flat.length<6 || flat.length%2 || flat.length>2*MAX_VERTICES ||
      !flat.every(v=>Number.isSafeInteger(v) && Math.abs(v)<=MAX_OFFSET)) return null;
  const p=[];
  for(let i=0;i<flat.length;i+=2)p.push([flat[i],flat[i+1]]);
  // v1 stores an open ring; accept a single explicit redundant closing point.
  if(ptKey(p[0])===ptKey(p.at(-1)))p.pop();
  if(p.length<3 || new Set(p.map(ptKey)).size!==p.length)return null;
  let twiceArea=0;
  for(let i=0;i<p.length;i++) {
    const a=p[i], b=p[(i+1)%p.length], c=p[(i+2)%p.length];
    twiceArea+=a[0]*b[1]-a[1]*b[0];
    // Reject adjacent backtracking (collinear straight consecutive edges are fine).
    if(cross(a,b,c)===0 && (b[0]-a[0])*(c[0]-b[0])+(b[1]-a[1])*(c[1]-b[1])<0)return null;
    for(let j=i+2;j<p.length;j++) {
      if(i===0 && j===p.length-1)continue;
      if(intersects(a,b,p[j],p[(j+1)%p.length]))return null;
    }
  }
  if(twiceArea===0)return null;
  const min=p.reduce((best,v,i)=>compare(v,p[best])<0?i:best,0);
  const normal=rotate(p,min), reverse=[normal[0],...normal.slice(1).reverse()];
  const a=normal.map(ptKey).join(';'), b=reverse.map(ptKey).join(';');
  return a<b?a:b;
}
function countProjection(buildings, rawCount, missing) {
  if(buildings===null)return null;
  if(!Array.isArray(buildings) || buildings.length>2*LIMIT)throw Error('unsupported projection size');
  let generated=0, carried=0, invalidFlags=0;
  for(const b of buildings) {
    if(!b || typeof b!=='object' || (Object.hasOwn(b,'made') && b.made!==true && b.made!==false))invalidFlags++;
    else if(b.made===true)generated++;
    else carried++;
  }
  return {entries:buildings.length, legacyOutlineEntries:carried,
    simulatedAddressFillEntries:generated, invalidFlags,
    countConsistent:invalidFlags===0 && carried===rawCount && (!missing || generated===0),
    // Counts only: no correspondence, collision, physical or actual render assertion.
    status:'decoder-projection-only'};
}
export function auditLegacyTile(tile,{inputClass='legacy-unverified', projectedBuildings=null}={}) {
  if(!INPUTS.has(inputClass))throw Error('unknown input class');
  if(!tile || tile.v!==1 || !Number.isInteger(tile.c) || !Number.isInteger(tile.r) ||
     tile.c<0 || tile.r<0 || tile.c>=GRID.cols || tile.r>=GRID.rows ||
     !Array.isArray(tile.b) || tile.b.length>LIMIT ||
     !Array.isArray(tile.missing) || new Set(tile.missing).size!==tile.missing.length ||
     !tile.missing.every(m=>['streets','buildings','addresses'].includes(m)))throw Error('unsupported KC v1 tile');
  let work=0;
  for(const entry of tile.b) {
    const n=Array.isArray(entry)&&Array.isArray(entry[2])?entry[2].length/2:0;
    if(n<=MAX_VERTICES)work+=n*n;
    if(work>MAX_RING_WORK)throw Error('tile exceeds topology work budget');
  }
  const missing=tile.missing.includes('buildings');
  const counts={encodedEntries:tile.b.length, validOutlineEntries:0, invalidOutlineEntries:0,
    exactDuplicateOutlineEntries:0, duplicateHeightOrKindConflicts:0, uniqueValidOutlines:0,
    validEntriesWithReportedHeight:0, validEntriesWithoutReportedHeight:0,
    validEntriesWithInvalidHeight:0, invalidKindEntries:0};
  const seen=new Map();
  for (const entry of tile.b) {
    const ring=Array.isArray(entry)&&entry.length===3?validRing(entry[2]):null;
    if(ring===null){counts.invalidOutlineEntries++;continue;}
    const [h,kind]=entry;
    counts.validOutlineEntries++;
    if(!Number.isInteger(kind) || kind<1 || kind>5)counts.invalidKindEntries++;
    if(!Number.isSafeInteger(h)||h<0)counts.validEntriesWithInvalidHeight++;
    else if(h===0)counts.validEntriesWithoutReportedHeight++;
    else counts.validEntriesWithReportedHeight++;
    if(seen.has(ring)) {
      counts.exactDuplicateOutlineEntries++;
      const first=seen.get(ring);
      if(first.h!==h || first.kind!==kind)counts.duplicateHeightOrKindConflicts++;
    } else seen.set(ring,{h,kind});
  }
  counts.uniqueValidOutlines=seen.size;
  const projection=countProjection(projectedBuildings,tile.b.length,missing||tile.missing.includes('addresses'));
  const sourceStatus=missing?(tile.b.length?'contradictory-missing-layer':'missing-layer'):
    tile.b.length?'entries-present':'empty-response-not-proof-of-no-buildings';
  const core=tile.c>=CORE.c0&&tile.c<=CORE.c1&&tile.r>=CORE.r0&&tile.r<=CORE.r1;
  return {
    schema:1, purpose:'development-only aggregate building QA', inputClass,
    tile:{column:tile.c,row:tile.r,coverage:core?'handbuilt-mission-core-not-verified':'stream-grid-catalog-not-verified',
      playable:null, gridMembership:true, missingLayers:[...tile.missing].sort()},
    layer:{classification:'legacy-static-shape-unverified-origin',sourceStatus,counts,
      reportedHeightFraction: missing||!counts.validOutlineEntries?null:
        counts.validEntriesWithReportedHeight/counts.validOutlineEntries},
    projection,
    evidence:{
      expectedSource:'FEMA / ORNL USA Structures (legacy encoder contract; not authenticated from tile)',
      expectedSourceUrl:'https://gis-fema.hub.arcgis.com/pages/usa-structures',
      expectedLayerUrl:'https://services2.arcgis.com/FiaPA4ga0iQKduv3/arcgis/rest/services/USA_Structures_View/FeatureServer/0',
      sourceFeatureIds:null, acquisitionDate:null, retrievalDate:null, exactDistributionLicense:null,
      horizontalCRS:'EPSG:4326 output', coordinateEncodingDegrees:0.000001,
      reportedHeightEncodingM:0.1, horizontalAccuracyM:null, verticalAccuracyM:null,
      groundElevationM:null, roofElevationM:null, verticalDatum:null,
      sourceTimestampKind:'unknown',
      catalogMetadataReviewDate:'2026-12-26',
      catalogCoverageStatus:'exact-layer-description-conflicts-with-national-catalog; KC coverage unverified',
      sourceCoverageDenominator:null,
      geometryNote:'Outer-ring entries only; holes, source IDs and evidence metadata not carried. Exact repeats are not unique source buildings.',
      heightNote:'Positive HEIGHT field encoding, not proof of a measured height or absolute elevation; zero indicates no reported value.'
    },
    surveyGate:{eligible:false, reasons:[
      'no authenticated per-record source IDs and exact distribution license',
      'no local acquisition date, ground/roof elevation and vertical datum',
      'no independently documented horizontal and vertical error bounds',
      'no parcel/field survey, completeness denominator or playable-area validation'
    ]},
    staticDataReadOnly:true, simulatedGeometrySeparate:true,
    historicalOrLiveOperationalDataIncluded:false
  };
}
