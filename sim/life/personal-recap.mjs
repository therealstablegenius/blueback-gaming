// Detached personal-only projection of the existing fictional daily recap.
// This is a consumer-side fixture contract, NOT an issuer, identity check,
// authorization service, source of freshness, revocation store or cloud sync.
import { MAX_DAY } from './lifecycle.mjs';
import { readDailyRecap } from './daily-recap.mjs';

const kind = 'fictional-personal-recap';
const purpose = 'personal-recap';
const hold = () => Object.freeze({kind,status:'hold',reason:'personal-recap-unavailable'});
const isInt = (v,min,max) => Number.isSafeInteger(v) && v>=min && v<=max;
const grantKeys = ['v','purpose','worldId','day','residentId','revision','state','fromMinute','untilMinute'];
const requestKeys = ['consent','worldId','day','minute','residentId','grantRevision','availability'];
// Plain, own data fields only. Reject unknown fields and accessors without
// evaluating them. This is not protection against a hostile in-process Proxy.
function record(value, keys) {
  if (!value || typeof value !== 'object' ||
      ![Object.prototype,null].includes(Object.getPrototypeOf(value))) return null;
  const d = Object.getOwnPropertyDescriptors(value);
  if (Reflect.ownKeys(d).length!==keys.length ||
      !keys.every(k=>Object.hasOwn(d,k) && Object.hasOwn(d[k],'value'))) return null;
  return Object.fromEntries(keys.map(k=>[k,d[k].value]));
}
function allowed(req, grant) {
  return req && grant && req.consent===true &&
    typeof req.worldId==='string' && req.worldId.length<=28 && /^sim-[a-z0-9-]{1,24}$/.test(req.worldId) &&
    isInt(req.day,0,MAX_DAY) && isInt(req.minute,0,1439) &&
    isInt(req.residentId,0,49999) && isInt(req.grantRevision,1,Number.MAX_SAFE_INTEGER) &&
    grant.v===1 && grant.purpose===purpose && grant.state==='active' &&
    grant.worldId===req.worldId && grant.day===req.day && grant.residentId===req.residentId &&
    grant.revision===req.grantRevision &&
    isInt(grant.fromMinute,0,1439) && isInt(grant.untilMinute,1,1440) &&
    grant.fromMinute<=req.minute && req.minute<grant.untilMinute;
}

/**
 * The caller must supply the current grant from a future trusted authority,
 * NOT a grant copied from a save/device. A stale or forged caller supplying
 * both sides can still fool a fixture. No real consent, credential, owner,
 * token or network is accepted. Request consent is an additional explicit
 * opt-in. Scope is a single existing fictional resident/day/purpose and the
 * validity window is half-open [fromMinute, untilMinute).
 *
 * Never emit cohort counts (even aggregate counts may reveal another person's
 * decision in a tiny cohort), grant data, raw checkpoints, receipts, or
 * diagnostic details. The underlying strict replay still holds on changed
 * availability anywhere; success vs hold is observable, not anonymity.
 * All refusals deliberately share one fixed shape. No storage or mutation.
 */
export function readPersonalRecap(pilot, serialized, request, latestGrant) {
  try {
    const q=record(request,requestKeys), g=record(latestGrant,grantKeys);
    if (!allowed(q,g)) return hold();
    const recap=readDailyRecap(pilot,serialized,{
      consent:true, worldId:q.worldId, day:q.day, minute:q.minute,
      residentId:q.residentId, availability:q.availability
    });
    if (recap.status!=='review-only') return hold();
    const r=recap.resident, c=r.calendar;
    // Explicit allowlist: no spread of an upstream record or future fields.
    return Object.freeze({kind,status:'review-only',fictional:true,
      worldId:recap.worldId,day:recap.day,asOfMinute:recap.asOfMinute,
      attendance:'not-tracked',
      resident:Object.freeze({residentId:r.residentId,age:r.age,stage:r.stage,
        birthday:r.birthday,stageChanged:r.stageChanged,
        calendar:Object.freeze({status:c.status,timing:c.timing,activity:c.activity,
          startMinute:c.startMinute,endMinute:c.endMinute,revision:c.revision})})});
  } catch {
    return hold();
  }
}
