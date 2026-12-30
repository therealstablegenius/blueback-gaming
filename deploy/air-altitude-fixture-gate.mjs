// Offline synthetic altitude lineage acceptance oracle. NOT a feed adapter.
// Fixed fixture schema only; never accepts provider records or releases a track.
export const SCHEMA='blueback-fictional-air-altitude-v1';
export const FIXTURE_TARGET='FIXTURE_ORTHOMETRIC_MSL';
export const FIXTURE_MODEL='FIXTURE_GEOID_NOT_REAL_DATA';
const FEET_TO_METRES=.3048;
// Tolerances are for synthetic deterministic arithmetic, not physical accuracy.
const TOLERANCE_M=1e-6;
const isNum=v=>typeof v==='number'&&Number.isFinite(v);
const hasOwn=(o,k)=>Object.hasOwn(o,k);
const isRecord=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const within=(n,a,b)=>isNum(n)&&n>=a&&n<=b;
const amountM=(v,unit)=>unit==='M'?v:unit==='FT'?v*FEET_TO_METRES:NaN;
const ready=(r,reason)=>({fixtureEligible:r,reason,productionEligible:false});
const reject=r=>ready(false,r);

export function validateFixture(f){
  if(!isRecord(f)||f.schema!==SCHEMA||f.synthetic!==true)return reject('NOT_SYNTHETIC_SCHEMA');
  if(!isRecord(f.context)||f.context.target!==FIXTURE_TARGET||f.context.horizontal!=='WGS84'||
      f.context.sampleScope!=='FIXTURE_KMKC_ONLY')return reject('TARGET_DATUM_UNVERIFIED');
  if(!isRecord(f.source)||!isRecord(f.normalized))return reject('MISSING_LINEAGE');
  const s=f.source,n=f.normalized;
  // Numeric input may not implicitly become a source altitude; ground string is not a height.
  if(s.onGround!==false)return reject('GROUND_OR_UNKNOWN');
  if(s.type==='PRESSURE')return reject('PRESSURE_NOT_MSL');
  if(!hasOwn(s,'value')||!isNum(s.value)||!['M','FT'].includes(s.unit))return reject('ALTITUDE_VALUE_OR_UNIT');
  if(!Number.isSafeInteger(f.receivedAtMs)||!Number.isSafeInteger(s.positionAtMs)||
     !Number.isSafeInteger(s.altitudeAtMs)||!within(f.receivedAtMs-s.positionAtMs,-2000,44999)||
     !within(f.receivedAtMs-s.altitudeAtMs,-2000,44999)||
     Math.abs(s.positionAtMs-s.altitudeAtMs)>2000)return reject('ALTITUDE_TIMESTAMP_UNVERIFIED');
  let metres=amountM(s.value,s.unit);
  if(!isNum(metres))return reject('ALTITUDE_VALUE_OR_UNIT');
  if(s.type==='ORTHOMETRIC'){
    if(s.reference!==FIXTURE_TARGET||s.geoid!==undefined)return reject('SOURCE_DATUM_MISMATCH');
  }else if(s.type==='GEOMETRIC_ELLIPSOID'){
    if(s.reference!=='WGS84')return reject('SOURCE_DATUM_MISMATCH');
    const g=s.geoid;
    if(!isRecord(g)||g.model!==FIXTURE_MODEL||g.synthetic!==true||
       g.horizontal!=='WGS84'||g.target!==FIXTURE_TARGET||g.unit!=='M'||
       g.sameSample!==true||!within(g.undulation,-200,200))return reject('GEOID_LINEAGE_UNVERIFIED');
    metres-=g.undulation; // H = h - N; synthetic fixture only.
  }else return reject('ALTITUDE_TYPE_UNVERIFIED');
  if(!within(metres,190,8000))return reject('OUTSIDE_FIXTURE_RANGE');
  if(n.datum!==FIXTURE_TARGET||n.unit!=='M'||!within(n.altitude,190,8000)||
     Math.abs(n.altitude-metres)>TOLERANCE_M)return reject('NORMALIZED_HEIGHT_MISMATCH');
  if(n.atMs!==s.positionAtMs)return reject('POSITION_TIMESTAMP_RESTAMPED');
  return ready(true,'SYNTHETIC_ALTITUDE_CONSISTENT');
}

// All examples are synthetic placeholders, not provider samples, actual geoid values, or routes.
export function fixture(){
  const now=1800000000000;
  return {schema:SCHEMA,synthetic:true,receivedAtMs:now,
    context:{target:FIXTURE_TARGET,horizontal:'WGS84',sampleScope:'FIXTURE_KMKC_ONLY'},
    source:{type:'GEOMETRIC_ELLIPSOID',reference:'WGS84',value:1000,unit:'FT',onGround:false,
      positionAtMs:now-1000,altitudeAtMs:now-1000,
      geoid:{model:FIXTURE_MODEL,synthetic:true,horizontal:'WGS84',target:FIXTURE_TARGET,unit:'M',sameSample:true,undulation:-30}},
    normalized:{datum:FIXTURE_TARGET,unit:'M',altitude:334.8,atMs:now-1000}};
}
export function cases(){
  const change=(name,edit,expected)=>{const f=fixture();edit(f);return {name,f,expected};};
  return [
    change('consistent-negative-undulation',()=>{},true),
    change('consistent-positive-undulation',f=>{f.source.geoid.undulation=20;f.normalized.altitude=284.8;},true),
    change('consistent-orthometric-metres',f=>{f.source.type='ORTHOMETRIC';f.source.reference=FIXTURE_TARGET;f.source.value=350;f.source.unit='M';delete f.source.geoid;f.normalized.altitude=350;},true),
    change('ellipsoid-relabel-only',f=>{f.normalized.altitude=304.8;},false),
    change('wrong-geoid-sign',f=>{f.normalized.altitude=274.8;},false),
    change('feet-relabel-as-metres',f=>{f.normalized.altitude=1030;},false),
    change('pressure-relabel-as-msl',f=>{f.source.type='PRESSURE';f.source.reference='STANDARD_PRESSURE';f.normalized.altitude=304.8;},false),
    change('missing-geoid',f=>{delete f.source.geoid;},false),
    change('wrong-horizontal-datum',f=>{f.source.geoid.horizontal='NAD83_2011';},false),
    change('wrong-vertical-datum',f=>{f.source.geoid.target='NAVD88';},false),
    change('not-same-sample',f=>{f.source.geoid.sameSample=false;},false),
    change('unverified-model',f=>{f.source.geoid.model='UNKNOWN';},false),
    change('ground-with-guessed-height',f=>{f.source.onGround=true;f.source.value='ground';f.normalized.altitude=350;},false),
    change('stale-altitude-fresh-position',f=>{f.source.altitudeAtMs=f.receivedAtMs-45000;},false),
    change('missing-altitude-time',f=>{delete f.source.altitudeAtMs;},false),
    change('position-restamp',f=>{f.normalized.atMs=f.receivedAtMs;},false),
    change('unknown-target-datum',f=>{f.context.target='UNKNOWN';},false),
    change('missing-source-kind',f=>{delete f.source.type;},false),
  ];
}
