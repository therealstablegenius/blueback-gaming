// Detached fictional checkpoint comparison; no transport, persistence, authority
// or mutation of a calendar session. Do not deliver these audit receipts as events.
import { createCalendarSession, restoreCalendarSession,
  MAX_DECISION_CHECKPOINT_BYTES } from './decision-checkpoint.mjs';

const actions = Object.freeze(['accept','reschedule','decline','cancel']); // v2 encoding
const freeze = Object.freeze;
const hold = reason => freeze({ok:false,reason});
const encode = value => JSON.stringify(value);
const bytes = text => new TextEncoder().encode(text).length;

function replay(pilot, serialized, {worldId,day}) {
  if(typeof serialized!=='string'||serialized.length>MAX_DECISION_CHECKPOINT_BYTES||
     bytes(serialized)>MAX_DECISION_CHECKPOINT_BYTES)
    throw new RangeError('invalid decision checkpoint size');
  const parsed=JSON.parse(serialized);
  if(parsed?.v!==2)throw new Error('history audit requires v2 checkpoints');
  // The existing restore validates version, scope, roster, clock, bounded
  // commands and all transitions. Use saved availability only to reconstruct
  // historical facts, never as a fresh authorization.
  const scope={worldId,day,minute:parsed.minute,availability:parsed.availability,consent:true};
  const validated=restoreCalendarSession(pilot,serialized,scope);
  if(!validated.ok)throw new Error('checkpoint cannot replay its own history');
  const canonical=JSON.parse(validated.session.exportCheckpoint({consent:true}));
  const session=createCalendarSession(pilot,{...scope,minute:0});
  const receipts=[];
  for(const [residentId,expectedRevision,minute,code,startMinute] of canonical.decisions){
    const action=actions[code];
    const command={worldId,day,residentId,expectedRevision,minute,action};
    if(action==='reschedule')command.startMinute=startMinute;
    const applied=session.apply(command);
    if(!applied.ok)throw new Error('validated checkpoint receipt replay diverged');
    receipts.push(applied.event);
  }
  if(encode(session.snapshot())!==encode(validated.session.snapshot()))
    throw new Error('validated checkpoint receipt projection diverged');
  return {canonical,receipts};
}

/**
 * Compare a caller-held prior v2 fictional checkpoint to a candidate v2
 * checkpoint. Only exact append-only progress against the same historical
 * basis is eligible for audit. Both are fully replayed; changed current
 * advisory free slots still HOLD. No cross-writer choice, cancellation,
 * reissue, cloud sync, actor authentication, delivery or state adoption.
 *
 * Caller must supply its actual latest trusted prior checkpoint and a freshly
 * sampled fictional availability snapshot. Equality/prefix checks are not
 * protection against replacing BOTH checkpoints, forged authority, or
 * concurrent saves. Treat the returned suffix as audit evidence only.
 */
export function auditDecisionHistoryAdvance(pilot,prior,candidate,options={}) {
  if(options.consent!==true)throw new Error('calendar history audit requires opt-in');
  const {worldId,day,minute,availability}=options;
  const a=replay(pilot,prior,{worldId,day});
  const b=replay(pilot,candidate,{worldId,day});
  if(encode(a.canonical.base)!==encode(b.canonical.base)||
     encode(a.canonical.availability)!==encode(b.canonical.availability))
    return hold('historical-basis-changed');
  if(b.canonical.minute<a.canonical.minute)return hold('clock-reversed');
  if(b.receipts.length<a.receipts.length)return hold('history-truncated');
  for(let i=0;i<a.receipts.length;i++){
    // Full immutable payload equality (not merely ID/revision). Different
    // decisions at the same revision can have the same event ID.
    if(encode(a.receipts[i])!==encode(b.receipts[i]))return hold('history-fork');
  }
  // A new suffix must follow the prior logical clock, including idle time
  // persisted after its last decision. An appended history cannot backdate it.
  if(b.receipts.length>a.receipts.length&&b.receipts[a.receipts.length].minute<a.canonical.minute)
    return hold('decision-before-prior-clock');
  const fresh=restoreCalendarSession(pilot,candidate,{worldId,day,minute,availability,consent:true});
  if(!fresh.ok)return hold(fresh.reason);
  const suffix=freeze(b.receipts.slice(a.receipts.length));
  return freeze({ok:true,kind:'fictional-history-audit',worldId,day,
    priorMinute:a.canonical.minute,candidateMinute:b.canonical.minute,
    priorDecisionCount:a.receipts.length,candidateDecisionCount:b.receipts.length,
    appendedReceipts:suffix});
}
