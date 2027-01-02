// Development-only toy spatial join. No network, real CRS, addresses, parcels,
// permit determinations, source imports or production integration.
const SPACE = 'fictional-integer-grid-v1';
const CODES = new Set(['DEMO-A', 'DEMO-B', 'DEMO-C']);
const EXAMPLE_RULES = new Set(['example-allowed', 'example-conditional', 'example-not-listed']);
const MAX_PARCELS = 128, MAX_ZONES = 64, MAX_OVERLAYS = 64, MAX_OFFSET = 4096;
const MAX_CELL_CHECKS = 1_000_000;
const fail = () => { throw new Error('unsupported synthetic parcel fixture'); };
function exact(obj, keys) {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj) ||
      Object.keys(obj).length !== keys.length || !keys.every(k => Object.hasOwn(obj,k))) fail();
}
function date(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s) ||
      !Number.isFinite(Date.parse(s)) || new Date(s).toISOString().slice(0,10) !== s) fail();
  return s;
}
function rect(r) {
  if (!Array.isArray(r) || r.length !== 4 ||
      !r.every(x => Number.isInteger(x) && x >= 0 && x <= MAX_OFFSET) ||
      r[0] >= r[2] || r[1] >= r[3]) fail();
  return r;
}
function array(a, max) {
  if (!Array.isArray(a) || a.length > max || Array.from(a).includes(undefined)) fail();
  return a;
}
const area = r => (r[2]-r[0])*(r[3]-r[1]);
function clip(a,b) {
  const r=[Math.max(a[0],b[0]),Math.max(a[1],b[1]),Math.min(a[2],b[2]),Math.min(a[3],b[3])];
  return r[0]<r[2] && r[1]<r[3] ? r : null; // shared edge is not overlap
}
const ascending = a => [...new Set(a)].sort((x,y)=>x-y);
function baseCoverage(p,zones,work) {
  const hits = zones.map(z => ({code:z.code, box:clip(p,z.box)})).filter(z => z.box);
  const xs=ascending([p[0],p[2],...hits.flatMap(z=>[z.box[0],z.box[2]])]);
  const ys=ascending([p[1],p[3],...hits.flatMap(z=>[z.box[1],z.box[3]])]);
  work.used+=(xs.length-1)*(ys.length-1)*Math.max(1,hits.length);
  if (work.used>MAX_CELL_CHECKS) throw Error('fictional coverage work budget exceeded');
  let gap=0, single=0, overlap=0;
  const codes=new Set();
  // Every cell is uniform because all rectangle edges are partition boundaries.
  for(let i=0;i<xs.length-1;i++)for(let j=0;j<ys.length-1;j++) {
    const cell=[xs[i],ys[j],xs[i+1],ys[j+1]], a=area(cell);
    const covers=hits.filter(z=>z.box[0]<=cell[0] && z.box[1]<=cell[1] &&
      z.box[2]>=cell[2] && z.box[3]>=cell[3]);
    if (!covers.length) gap+=a;
    else if(covers.length===1) { single+=a; codes.add(covers[0].code); }
    else overlap+=a; // even duplicated same-code rectangles remain ambiguous
  }
  return {gap,single,overlap,codes};
}

/**
 * Synthetic rectangles only. The caller supplies toy rules for exactly one
 * fictional use (community workshop). No actual zoning code is interpreted.
 * All outputs aggregate; no raw geometry, IDs, locations or per-parcel rows.
 */
export function auditSyntheticZoning(input) {
  exact(input,['coordinateSpace','parcelAsOf','zoningAsOf','overlayAsOf','overlaysComplete',
    'ruleFrom','ruleThrough','parcels','zones','overlays','rules']);
  if(input.coordinateSpace!==SPACE || typeof input.overlaysComplete!=='boolean')fail();
  const parcelDate=date(input.parcelAsOf), zoningDate=date(input.zoningAsOf);
  const overlayDate=input.overlayAsOf===null?null:date(input.overlayAsOf);
  if(input.overlaysComplete && overlayDate===null)fail();
  const from=date(input.ruleFrom), through=date(input.ruleThrough);
  if(from>through)fail();
  const parcels=array(input.parcels,MAX_PARCELS).map(rect);
  const zones=array(input.zones,MAX_ZONES).map(z=>{
    exact(z,['code','box']); if(!CODES.has(z.code))fail(); return {code:z.code,box:rect(z.box)};
  });
  const overlays=array(input.overlays,MAX_OVERLAYS).map(rect);
  if (!input.rules || typeof input.rules!=='object' || Array.isArray(input.rules))fail();
  for(const [code,rule] of Object.entries(input.rules))if(!CODES.has(code)||!EXAMPLE_RULES.has(rule))fail();
  const aligned=parcelDate===zoningDate && overlayDate===parcelDate;
  const effective=from<=parcelDate && parcelDate<=through;
  const parcelOverlap=new Set();
  for(let i=0;i<parcels.length;i++)for(let j=i+1;j<parcels.length;j++)
    if(clip(parcels[i],parcels[j])){parcelOverlap.add(i);parcelOverlap.add(j);}
  const counts={parcels:parcels.length,overlappingParcelRecords:parcelOverlap.size,
    noBaseCoverage:0,partialBaseCoverage:0,overlappingBaseCoverage:0,
    completeSingleZone:0,completeSplitZone:0,overlayIntersection:0,
    syntheticUseEvaluated:0,syntheticUseHeld:0,
    exampleAllowed:0,exampleConditional:0,exampleNotListed:0};
  const holdReasons={parcelGeometryOverlap:0,baseGeometryAmbiguous:0,overlayUnknownOrPresent:0,
    sourceDateMismatch:0,ruleDateMismatch:0,ruleMissing:0};
  const areas={parcelRecordArea:0,gap:0,singleCoverage:0,multipleCoverage:0};
  const work={used:0};
  for(const [i,p] of parcels.entries()) {
    const c=baseCoverage(p,zones,work);
    areas.parcelRecordArea+=area(p); areas.gap+=c.gap;
    areas.singleCoverage+=c.single; areas.multipleCoverage+=c.overlap;
    const overlay=overlays.some(o=>clip(p,o));
    if(overlay)counts.overlayIntersection++;
    // Exclusive geometry classes; overlap takes precedence over gaps.
    if(c.overlap)counts.overlappingBaseCoverage++;
    else if(c.gap===area(p))counts.noBaseCoverage++;
    else if(c.gap)counts.partialBaseCoverage++;
    else if(c.codes.size===1)counts.completeSingleZone++;
    else counts.completeSplitZone++;
    const usable=c.gap===0 && c.overlap===0 && c.codes.size===1;
    const code=usable?[...c.codes][0]:null;
    const rule=code && Object.hasOwn(input.rules,code)?input.rules[code]:null;
    // Conditions may co-occur; reason counts are not an exclusive partition.
    const reasons=[
      ['parcelGeometryOverlap',parcelOverlap.has(i)],
      ['baseGeometryAmbiguous',!usable],
      ['overlayUnknownOrPresent',!input.overlaysComplete || overlay],
      ['sourceDateMismatch',!aligned],
      ['ruleDateMismatch',!effective],
      ['ruleMissing',usable && !rule]
    ];
    if (reasons.some(([,v])=>v)) {
      counts.syntheticUseHeld++;
      for(const [reason,v] of reasons)if(v)holdReasons[reason]++;
    } else {
      counts.syntheticUseEvaluated++;
      if(rule==='example-allowed')counts.exampleAllowed++;
      else if(rule==='example-conditional')counts.exampleConditional++;
      else counts.exampleNotListed++;
    }
  }
  return {
    purpose:'fictional development QA; not a parcel, zoning or permit determination',
    schema:1, coordinateSpace:SPACE, dataClass:'simulation-only',
    dates:{parcelAsOf:parcelDate,zoningAsOf:zoningDate,overlayAsOf:overlayDate,
      rulesEffectiveFrom:from,rulesEffectiveThrough:through,aligned,effective},
    counts, holdReasons,
    areaQA:{...areas,unit:'fictional grid units squared',
      sumsMatch:areas.parcelRecordArea===areas.gap+areas.singleCoverage+areas.multipleCoverage,
      note:'Parcel-record sums, not unique land area if parcel records overlap.'},
    exampleUse:'fictional community workshop',
    status:'synthetic-only; actual parcel and permitted-use sources held',
    evidence:{source:'original synthetic fixture only',license:null, externalDataUsed:false,
      realCRS:null,horizontalAccuracyM:null,actualCoverageDenominator:null,playable:null,
      actualParcelSource:null,actualZoningSource:null,actualRulesSource:null},
    realWorldEligible:false, permitDetermination:null, historicalOrLiveDataIncluded:false
  };
}
