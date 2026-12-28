// Original offline, fictional, single-day calendar session. No persistence,
// external contact, player authentication, cloud, or live city authority.
import { MAX_CHECKPOINT_BYTES, MAX_RESIDENTS } from './lifecycle.mjs';
import { createAppointmentDay, MAX_DECISIONS } from './appointments.mjs';

export const MAX_DECISION_CHECKPOINT_BYTES = 65536;
const MAX_COMMANDS = MAX_RESIDENTS * MAX_DECISIONS;
const actions = Object.freeze(['accept','reschedule','decline','cancel']);
const minuteOK = m => Number.isSafeInteger(m) && m >= 0 && m <= 1439;
const exact = (o, keys) => o !== null && typeof o === 'object' &&
  !Array.isArray(o) && Object.keys(o).length === keys.length &&
  keys.every(k => Object.hasOwn(o,k));
const bytes = s => new TextEncoder().encode(s).length;
const reject = reason => Object.freeze({ok:false,reason});

function assertMinute(minute) {
  if (!minuteOK(minute)) throw new RangeError('invalid fictional clock minute');
}
function checkedAvailability(pilot, worldId, day, availability) {
  // Reuse the day board's strict roster/slot validation, then detach the arrays
  // in canonical ID and slot order. No real locations or routine descriptions.
  const board = createAppointmentDay(pilot,{worldId,day,availability});
  const slots = new Map(availability.map(r=>[r.residentId,[...r.freeSlots].sort((a,b)=>a-b)]));
  return {board, rows:pilot.ids.map(id=>({residentId:id,freeSlots:slots.get(id)}))};
}

function makeSession(pilot, {worldId,day,availability,minute=0}) {
  assertMinute(minute);
  const {board,rows} = checkedAvailability(pilot,worldId,day,availability);
  const base = JSON.parse(pilot.exportCheckpoint(day,{consent:true}));
  // Only successful transitions for this single day; max 8 per ID, 800 total.
  const decisions = [];
  let cursor = minute;
  function apply(command) {
    if (!minuteOK(command?.minute)) return reject('invalid-command');
    // Session-wide clock: even different residents cannot rewrite earlier time.
    if (command.minute < cursor) return reject('clock-reversed');
    if (decisions.length >= MAX_COMMANDS) return reject('checkpoint-decision-limit');
    const result = board.apply(command);
    if (!result.ok) return result;
    const e = result.event;
    const record=[e.residentId,e.revision-1,e.minute,actions.indexOf(e.action)];
    if (e.action==='reschedule') record.push(e.startMinute);
    decisions.push(record); cursor=e.minute;
    return result;
  }
  function exportCheckpoint({consent=false}={}) {
    if (consent!==true) return null;
    const s = JSON.stringify({v:2,worldId,base,minute:cursor,availability:rows,decisions});
    if (bytes(s)>MAX_DECISION_CHECKPOINT_BYTES) throw new RangeError('decision checkpoint too large');
    return s;
  }
  // Deliberately private: only restore calls this after complete replay/validation.
  function resume(minute) {
    assertMinute(minute);
    if(minute<cursor) throw new Error('checkpoint clock reversed');
    cursor=minute;
  }
  return {api:Object.freeze({
    worldId,day,read:board.read,snapshot:board.snapshot,summary:board.summary,
    apply,exportCheckpoint,minute:()=>cursor
  }),resume,rows};
}

export function createCalendarSession(pilot, options) {
  return makeSession(pilot,options).api;
}

/**
 * Explicit migration from v1 projection-only checkpoint: user must select the
 * fictional world/day and fresh availability; no previous decisions existed.
 * v2 restores only with exact scoped day/roster/seed, chronological replay and
 * a refreshed availability snapshot matching the original. Changed slots are
 * reported, never silently remapped or accepted. No active session is returned
 * on failure; caller must reconcile elsewhere. Replay emits no external events.
 */
export function restoreCalendarSession(pilot, serialized, {
  consent=false,worldId,day,minute,availability
}={}) {
  if (consent!==true) throw new Error('decision checkpoint restore requires opt-in');
  assertMinute(minute);
  if (typeof serialized!=='string' || serialized.length>MAX_DECISION_CHECKPOINT_BYTES ||
      bytes(serialized)>MAX_DECISION_CHECKPOINT_BYTES)
    throw new RangeError('invalid decision checkpoint size');
  const saved=JSON.parse(serialized);
  if (saved?.v===1) {
    if(bytes(serialized)>MAX_CHECKPOINT_BYTES || saved.day!==day)
      throw new Error('incompatible v1 day or size');
    pilot.restoreCheckpoint(serialized,{consent:true});
    return Object.freeze({ok:true,migratedFrom:1,session:createCalendarSession(pilot,{worldId,day,minute,availability})});
  }
  if (!exact(saved,['v','worldId','base','minute','availability','decisions']) ||
      saved.v!==2 || saved.worldId!==worldId || saved.base?.day!==day ||
      saved.base?.v!==1 || !minuteOK(saved.minute) || minute<saved.minute ||
      !Array.isArray(saved.decisions) || saved.decisions.length>MAX_COMMANDS ||
      saved.decisions.length>pilot.ids.length*MAX_DECISIONS)
    throw new Error('unsupported or incompatible decision checkpoint');
  // This checks version, original seed and roster compatibility; it is
  // validation, NOT authentication/signature or rollback protection.
  pilot.restoreCheckpoint(JSON.stringify(saved.base),{consent:true});
  const fresh=checkedAvailability(pilot,worldId,day,availability).rows;
  const restored=makeSession(pilot,{worldId,day,availability:saved.availability});
  for(const r of saved.decisions) {
    if(!Array.isArray(r) || (r.length!==4 && r.length!==5) ||
       !Number.isSafeInteger(r[3]) || r[3]<0 || r[3]>=actions.length ||
       (r[3]===1 ? r.length!==5 : r.length!==4))
      throw new Error('invalid saved decision');
    const command={worldId,day,residentId:r[0],expectedRevision:r[1],minute:r[2],action:actions[r[3]]};
    if(r[3]===1)command.startMinute=r[4];
    if(!restored.api.apply(command).ok)throw new Error('invalid decision replay');
  }
  // The saved cursor may be ahead of the final decision after an idle restore.
  restored.resume(saved.minute);
  const changed=[], conflicts=[];
  for(let i=0;i<fresh.length;i++){
    const row=fresh[i], before=restored.rows[i];
    if(JSON.stringify(row.freeSlots)===JSON.stringify(before.freeSlots))continue;
    changed.push(row.residentId);
    const a=restored.api.read(row.residentId);
    if(['proposed','accepted'].includes(a.status) && a.endMinute>minute &&
       !row.freeSlots.includes(a.startMinute))
      conflicts.push(Object.freeze({residentId:a.residentId,status:a.status,
        appointmentId:a.appointmentId,startMinute:a.startMinute}));
  }
  // Even an unrelated free-slot change blocks resume: the replay board would
  // otherwise authorize future commands against stale options. No event ID is
  // reused with a different payload, and no plan is silently discarded.
  if(changed.length) return Object.freeze({ok:false,reason:'availability-changed',
    changedResidentIds:Object.freeze(changed),conflicts:Object.freeze(conflicts)});
  restored.resume(minute);
  return Object.freeze({ok:true,migratedFrom:2,session:restored.api});
}
