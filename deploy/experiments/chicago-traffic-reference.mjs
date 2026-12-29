// Blueback offline source qualification and fictional demand bench.
// No provider request, no real payload parser, no map or runtime wiring.
// Daily rolling mean != instantaneous congestion or a daily observation.
const DAY_MS=86_400_000;
export const DAY_SECONDS=86_400;
export const PREVIEW_MAX_DAILY=8_640;
export const REFERENCE_MAX_AGE_DAYS=14;
export const REFERENCE_ID='gc7y-n4xa';
const ARCHIVES=Object.freeze(['n4j6-wkkf','t2qc-9pjd','4g9f-3jbs','kf7e-cur8','sxs8-h27x','77hq-huss']);
const qualified=new WeakSet(), plans=new WeakSet();
const exactKeys=(obj,keys)=>{
 if(!obj||Object.getPrototypeOf(obj)!==Object.prototype)return false;
 const actual=Reflect.ownKeys(obj);
 return actual.length===keys.length&&keys.every(k=>Object.hasOwn(obj,k)&&Object.hasOwn(Object.getOwnPropertyDescriptor(obj,k),'value'));
};
const int=(v,lo,hi)=>Number.isSafeInteger(v)&&v>=lo&&v<=hi;
const fail=reason=>Object.freeze({ok:false,reason});
export function classifyChicagoTraffic(datasetId){
 if(ARCHIVES.includes(datasetId))return Object.freeze({sourceClass:'ARCHIVED_CONGESTION',live:false,requestAllowed:false,seriesLastPossibleDate:'2026-04-30'});
 if(datasetId==='pfsx-4n4m')return Object.freeze({sourceClass:'HISTORICAL_2006_STUDY',live:false,requestAllowed:false});
 if(datasetId===REFERENCE_ID)return Object.freeze({sourceClass:'ROLLING_30_DAY_REFERENCE',live:false,requestAllowed:false,providerRights:'HOLD'});
 return Object.freeze({sourceClass:'UNKNOWN',live:false,requestAllowed:false});
}
function civilDay(value){
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return null;
 const n=Date.parse(value+'T00:00:00.000Z');
 if(!Number.isFinite(n)||new Date(n).toISOString().slice(0,10)!==value)return null;
 return n/DAY_MS;
}
// Normalized internal SYNTHETIC fixture, not the unknown provider JSON schema.
// Fixture units are milli-vehicles/day. Complete days are an explicit lab assumption.
export function qualifySyntheticReference(input){
 const keys=['datasetId','mode','measure','unit','windowDays','completeDays','windowEnd','asOfDay','meanDailyMilli'];
 if(!exactKeys(input,keys))return fail('INVALID_FIXTURE_SHAPE');
 const source=classifyChicagoTraffic(input.datasetId);
 if(source.sourceClass!=='ROLLING_30_DAY_REFERENCE')return fail('NOT_ROLLING_REFERENCE');
 if(input.mode!=='SYNTHETIC_FIXTURE')return fail('PROVIDER_ACCESS_NOT_APPROVED');
 if(input.measure!=='ROLLING_DAILY_MEAN'||input.unit!=='MILLI_VEHICLES_PER_DAY'||input.windowDays!==30||input.completeDays!==30)
  return fail('UNSUPPORTED_MEASURE_OR_INCOMPLETE_WINDOW');
 const end=civilDay(input.windowEnd),asOf=civilDay(input.asOfDay);
 if(end===null||asOf===null||end<civilDay('2020-10-30')||asOf<end)return fail('INVALID_REFERENCE_DAYS');
 if(asOf-end>REFERENCE_MAX_AGE_DAYS)return fail('STALE_REFERENCE_DAY');
 if(!int(input.meanDailyMilli,0,500_000_000))return fail('INVALID_MEAN');
 const value=Object.freeze({ok:true,sourceClass:'SYNTHETIC_ROLLING_REFERENCE',live:false,providerDataUsed:false,windowEnd:input.windowEnd,
  windowStart:new Date((end-29)*DAY_MS).toISOString().slice(0,10),referenceAgeDays:asOf-end,windowDays:30,meanDailyMilli:input.meanDailyMilli});
 qualified.add(value);return value;
}
// A bounded count-only fictional day; no inferred peak profile, directions, speeds,
// vehicle identities, current occupancy, actual routes or timing. Uniform demand
// is a deliberately simplistic model. Scale is an authored tuning parameter.
export function createSyntheticDemand(reference,scalePermille){
 if(!qualified.has(reference))return fail('UNQUALIFIED_REFERENCE');
 if(!int(scalePermille,0,1000))return fail('INVALID_SCALE');
 const scaled=Math.floor(reference.meanDailyMilli*scalePermille/1_000_000);
 const plan=Object.freeze({ok:true,sourceClass:'SIMULATED_DEMAND',live:false,providerDataUsed:false,
  model:'UNIFORM_FICTIONAL_DAY',dailyCount:Math.min(PREVIEW_MAX_DAILY,scaled),capped:scaled>PREVIEW_MAX_DAILY,scalePermille});
 plans.add(plan);return plan;
}
// Integer cumulative differencing ensures exact conservation for any partition.
// Synthetic seconds only; independent of local clock/DST, query rate and frame grouping.
export function demandBetween(plan,startSecond,endSecond){
 if(!plans.has(plan))return fail('UNQUALIFIED_PLAN');
 if(!int(startSecond,0,DAY_SECONDS)||!int(endSecond,startSecond,DAY_SECONDS))return fail('INVALID_INTERVAL');
 return Object.freeze({ok:true,count:Math.floor(plan.dailyCount*endSecond/DAY_SECONDS)-Math.floor(plan.dailyCount*startSecond/DAY_SECONDS)});
}
