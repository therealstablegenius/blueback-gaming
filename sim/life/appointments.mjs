// One fictional day of optional personal appointment decisions. Development only.
// This is not a player authorization, a durable calendar, or a route/shift reservation.
import { MAX_DAY, MAX_RESIDENTS } from './lifecycle.mjs';

export const MAX_DECISIONS = 8;
const integer = (v,min,max) => Number.isSafeInteger(v) && v >= min && v <= max;
const slot = v => integer(v,360,1350) && v % 30 === 0;
function slotsOf(slots) {
  if (!Array.isArray(slots) || slots.length > 34 ||
      Array.from(slots).some(x => !slot(x)) || new Set(slots).size !== slots.length)
    throw new RangeError('invalid advisory slots');
  return Object.freeze([...slots].sort((a,b)=>a-b));
}
const exactKeys = (obj, keys) => obj !== null && typeof obj === 'object' &&
  !Array.isArray(obj) && Object.keys(obj).sort().join(',') === [...keys].sort().join(',');

/**
 * Takes canonical IDs from the existing lifecycle pilot and a detached, per-day
 * availability snapshot. Callers must supply only fictional free slots; no PII.
 * A new world/day needs a new board. This board stores one record per resident
 * and never retains command histories. It must not be used for live reservation.
 */
export function createAppointmentDay(pilot, {worldId, day, availability}) {
  if (typeof worldId !== 'string' || !/^sim-[a-z0-9-]{1,24}$/.test(worldId) ||
      !integer(day,0,MAX_DAY)) throw new RangeError('invalid fictional world/day');
  if (!Array.isArray(pilot?.ids) || pilot.ids.length < 1 || pilot.ids.length > MAX_RESIDENTS ||
      !Array.isArray(availability) || availability.length !== pilot.ids.length)
    throw new RangeError('invalid appointment roster');
  const known = new Set(pilot.ids), options = new Map(), states = new Map();
  for (const row of availability) {
    if (!exactKeys(row,['residentId','freeSlots']) || !known.has(row.residentId) ||
        options.has(row.residentId)) throw new RangeError('invalid availability resident');
    options.set(row.residentId,slotsOf(row.freeSlots));
  }
  for (const id of pilot.ids) {
    const template = pilot.residentDay(id,day).appointments[0];
    const free = options.get(id);
    // Preserve the seeded activity/identity. When its original slot no longer
    // fits the sampled routine, choose the nearest available slot, ties earlier.
    const start = !template || !free.length ? null : free.reduce((best,x) =>
      Math.abs(x-template.startMinute) < Math.abs(best-template.startMinute) ? x : best,free[0]);
    states.set(id,Object.freeze({
      worldId, residentId:id, day, fictional:true, appointmentId:
        `life:calendar:v1:${worldId}:${pilot.seed}:${id}:${day}`,
      sourceEventId:template?.id ?? null, activity:template?.activity ?? null,
      status:start === null ? 'unavailable':'proposed', startMinute:start,
      endMinute:start === null ? null:start+30, revision:0, lastCommandMinute:null
    }));
  }
  const read = id => {
    if (!states.has(id)) throw new RangeError('unknown fictional resident ID');
    return states.get(id);
  };
  function apply(command) {
    const action=command?.action;
    const keys=['worldId','day','residentId','expectedRevision','minute','action'];
    if(action==='reschedule')keys.push('startMinute');
    if(!exactKeys(command,keys) || !['accept','reschedule','decline','cancel'].includes(action) ||
       command.worldId!==worldId || command.day!==day ||
       !integer(command.minute,0,1439) || !integer(command.expectedRevision,0,MAX_DECISIONS) ||
       (action==='reschedule' && !slot(command.startMinute)))
      return Object.freeze({ok:false,reason:'invalid-command'});
    const before=states.get(command.residentId);
    const reject=reason=>Object.freeze({ok:false,reason});
    if(!before)return reject('unknown-resident');
    if(before.revision!==command.expectedRevision)return reject('stale-revision');
    if(before.revision>=MAX_DECISIONS)return reject('decision-limit');
    if(!['proposed','accepted'].includes(before.status))return reject('closed-appointment');
    if(command.minute< (before.lastCommandMinute??0) || command.minute>=before.startMinute)
      return reject('appointment-started-or-clock-reversed');
    if((action==='accept'||action==='decline')&&before.status!=='proposed' ||
       action==='cancel'&&before.status!=='accepted')return reject('invalid-transition');
    let start=before.startMinute,status=before.status;
    if(action==='reschedule'){
      // Reserve capacity for an eventual accept and/or cancellation.
      if(before.revision>=MAX_DECISIONS-(before.status==='proposed'?2:1))return reject('reschedule-limit');
      start=command.startMinute;
      if(start<=command.minute||!options.get(command.residentId).includes(start))return reject('slot-unavailable');
      if(start===before.startMinute)return reject('no-change');
    }else status={accept:'accepted',decline:'declined',cancel:'cancelled'}[action];
    const after=Object.freeze({...before,startMinute:start,endMinute:start+30,status,
      revision:before.revision+1,lastCommandMinute:command.minute});
    const event=Object.freeze({
      id:`${after.appointmentId}:revision:${after.revision}`,kind:'appointment-decision',
      fictional:true,worldId,day,residentId:after.residentId,appointmentId:after.appointmentId,
      action,revision:after.revision,minute:command.minute,status,startMinute:start,endMinute:start+30
    });
    states.set(after.residentId,after);
    return Object.freeze({ok:true,appointment:after,event});
  }
  const snapshot=()=>Object.freeze([...states.values()]);
  const summary=()=>{
    const counts={proposed:0,accepted:0,declined:0,cancelled:0,unavailable:0};
    for(const r of states.values())counts[r.status]++;
    return Object.freeze(counts);
  };
  return Object.freeze({worldId,day,read,apply,snapshot,summary});
}
