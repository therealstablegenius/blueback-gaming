// Offline recovery review for a single fictional day. This is not a
// cancellation provider, new calendar authority, or cloud/device sync.
import { createCalendarSession, restoreCalendarSession, MAX_DECISION_CHECKPOINT_BYTES } from './decision-checkpoint.mjs';

const freeze = Object.freeze;
const no = reason => freeze({ok:false,reason});
const bytes = s => new TextEncoder().encode(s).length;

// The existing restore path is the sole schema/roster/clock/availability and
// decision-replay validator. Keep the original v2 checkpoint immutable.
function readV2(serialized) {
  if(typeof serialized!=='string' || serialized.length>MAX_DECISION_CHECKPOINT_BYTES ||
    bytes(serialized)>MAX_DECISION_CHECKPOINT_BYTES) throw new RangeError('invalid decision checkpoint size');
  const saved=JSON.parse(serialized);
  if(saved?.v!==2)throw new Error('review requires a v2 checkpoint');
  return saved;
}

/**
 * No session, commands or decision events are emitted. Only changed fictional
 * resident rows are shown, ordered by canonical ID, with fresh future options
 * sorted by start minute. Alternatives are advisory, never authorized slots.
 */
export function reviewCalendarResume(pilot, serialized, options={}) {
  if(options.consent!==true)throw new Error('calendar review requires opt-in');
  const saved=readV2(serialized);
  const {worldId,day,minute,availability}=options;
  const scope={worldId,day,minute,availability,consent:true};
  const current=restoreCalendarSession(pilot,serialized,scope);
  const common={worldId,day,minute,seed:pilot.seed,decisionCount:saved.decisions.length};
  if(current.ok)return freeze({...common,kind:'unchanged',canRestartUncommitted:false,restartBlocked:'no-availability-change',rows:freeze([])});
  if(current.reason!=='availability-changed')throw new Error('unexpected calendar restore result');
  // Original replay has already passed the same restore validator; recover
  // its last immutable projection with saved availability for review only.
  const original=restoreCalendarSession(pilot,serialized,{...scope,availability:saved.availability});
  if(!original.ok)throw new Error('original checkpoint no longer replays');
  const oldSlots=new Map(saved.availability.map(row=>[row.residentId,row.freeSlots]));
  const newSlots=new Map(availability.map(row=>[row.residentId,row.freeSlots]));
  const freshProjection=saved.decisions.length===0?createCalendarSession(pilot,scope):null;
  const rows=current.changedResidentIds.map(id=>{
    const a=original.session.read(id);
    const before=freeze([...oldSlots.get(id)].sort((x,y)=>x-y));
    const fresh=freeze([...newSlots.get(id)].sort((x,y)=>x-y));
    const open=a.status==='proposed'||a.status==='accepted';
    const upcoming=open&&minute<a.startMinute;
    const underway=open&&minute>=a.startMinute&&minute<a.endMinute;
    const conflict=(upcoming||underway)&&!fresh.includes(a.startMinute);
    const disposition=conflict ? (underway?'in-progress-conflict':'upcoming-conflict') :
      upcoming?'upcoming-still-available':underway?'in-progress-still-available':
      open?'elapsed':a.status==='unavailable'?'unavailable':'closed';
    const alternatives=freeze(upcoming||(a.status==='unavailable'&&a.sourceEventId!==null)?
      fresh.filter(x=>x>minute&&x!==a.startMinute):[]);
    return freeze({residentId:id,appointmentId:a.appointmentId,revision:a.revision,
      status:a.status,startMinute:a.startMinute,endMinute:a.endMinute,disposition,
      oldSlots:before,freshSlots:fresh,alternatives,
      freshProposedStartMinute:freshProjection?.read(id).startMinute??null});
  });
  // Never rebuild a changed plan that has started or would be placed in the
  // past by the fresh default selection, even if no decision was recorded.
  const restartBlocked=saved.decisions.length?'committed-decisions-held':
    rows.some(row=>(row.startMinute!==null&&row.startMinute<=minute)||
      (row.freshProposedStartMinute!==null&&row.freshProposedStartMinute<=minute))?'started-or-elapsed-plan-held':null;
  return freeze({...common,kind:'availability-changed',
    canRestartUncommitted:restartBlocked===null,restartBlocked,rows:freeze(rows)});
}

/**
 * Explicit narrow recovery: only a v2 projection with NO successful decisions
 * may be rebuilt using new availability. The caller must supply the exact
 * reviewed projection again. This is an offline preview guard, not an auth,
 * signature, atomic multi-device compare-and-swap, or rollback protection.
 * A caller must ensure the supplied checkpoint remains its latest local state.
 * No decision ID is reissued or replayed externally. Committed sessions HOLD.
 */
export function restartUncommittedCalendar(pilot,serialized,options={}) {
  if(options.consent!==true||options.confirmRestart!==true)return no('restart-not-confirmed');
  const review=reviewCalendarResume(pilot,serialized,options);
  if(review.kind!=='availability-changed')return no('no-availability-change');
  if(!review.canRestartUncommitted)return no(review.restartBlocked);
  // Treat the reviewed value as data: the report is bounded, but do not
  // stringify caller-controlled arbitrary structures. Exact bounded report
  // equality is a local review guard, not authentication or a signature.
  if(!matchesReview(options.reviewed,review))return no('review-mismatch');
  // Fresh scope/cursor; no history discarded because decisions were empty.
  const session=createCalendarSession(pilot,options);
  return freeze({ok:true,session});
}
function matchesReview(candidate,expected) {
  // Compare only the bounded shape produced by review, reject unknown keys.
  const same=(a,b)=>{
    if(b===null||typeof b!=='object')return a===b;
    if(a===null||typeof a!=='object'||Array.isArray(a)!==Array.isArray(b))return false;
    if(Array.isArray(b)){
      if(a.length!==b.length)return false;
      for(let i=0;i<b.length;i++)if(!Object.hasOwn(a,i)||!same(a[i],b[i]))return false;
      return true;
    }
    const keys=Object.keys(b), actual=Object.keys(a);
    return actual.length===keys.length&&keys.every(k=>Object.hasOwn(a,k)&&same(a[k],b[k]));
  };
  return same(candidate,expected);
}
