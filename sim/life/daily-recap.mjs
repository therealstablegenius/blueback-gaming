// Detached, consented fictional calendar recap. No runtime integration, writes,
// appointment changes, attendance claims, communication, or real player data.
import { restoreCalendarSession, MAX_DECISION_CHECKPOINT_BYTES } from './decision-checkpoint.mjs';

const kind = 'fictional-daily-recap';
const hold = reason => Object.freeze({kind,status:'hold',reason});
const open = a => a.status==='proposed'||a.status==='accepted';
const timing = (a,minute) => !open(a) ? 'not-open' :
  minute<a.startMinute ? 'upcoming' : minute<a.endMinute ? 'in-progress-window' : 'elapsed-window';

/**
 * Summarize one selected existing fictional pilot resident and the aggregate
 * day board from a caller-held v2 checkpoint. The caller must supply the latest
 * trusted checkpoint and fresh fictional availability. Equal replay cannot
 * establish ownership, prove freshness/attendance or authorize a write.
 * The read uses the same strict restore path as the calendar; an availability
 * change anywhere holds the whole recap instead of showing stale plans.
 * It returns at most one fictional resident record and fixed aggregate counts;
 * there is no session, receipt, full roster, event ID or raw checkpoint.
 * No storage, auto-resume, v1 migration, delivery, or authority. Off frame loop.
 */
export function readDailyRecap(pilot, serialized, options={}) {
  if(options?.consent!==true)return hold('recap-not-consented');
  try {
    const {worldId,day,minute,availability,residentId}=options;
    if(!Array.isArray(pilot?.ids)||!pilot.ids.includes(residentId))return hold('unknown-resident');
    if(typeof serialized!=='string'||serialized.length>MAX_DECISION_CHECKPOINT_BYTES||
       new TextEncoder().encode(serialized).length>MAX_DECISION_CHECKPOINT_BYTES)
      return hold('invalid-checkpoint-or-scope');
    if(JSON.parse(serialized)?.v!==2)return hold('v2-required');
    const restored=restoreCalendarSession(pilot,serialized,{worldId,day,minute,availability,consent:true});
    if(!restored.ok)return hold(restored.reason==='availability-changed'
      ? 'availability-changed' : 'invalid-checkpoint-or-scope');

    const board=restored.session, counts={proposed:0,accepted:0,declined:0,cancelled:0,unavailable:0};
    const windows={upcoming:0,'in-progress-window':0,'elapsed-window':0,'not-open':0};
    let birthdays=0, stageChanges=0;
    for(const appointment of board.snapshot()){
      counts[appointment.status]++;
      windows[timing(appointment,minute)]++;
      const milestone=pilot.residentDay(appointment.residentId,day).summary;
      birthdays+=Number(milestone.birthday); stageChanges+=Number(milestone.stageChanged);
    }
    const life=pilot.residentDay(residentId,day), a=board.read(residentId);
    return Object.freeze({kind,status:'review-only',fictional:true,worldId,day,asOfMinute:minute,
      attendance:'not-tracked',
      resident:Object.freeze({residentId,age:life.age,stage:life.stage,
        birthday:life.summary.birthday,stageChanged:life.summary.stageChanged,
        calendar:Object.freeze({status:a.status,timing:timing(a,minute),
          activity:open(a)?a.activity:null,startMinute:open(a)?a.startMinute:null,
          endMinute:open(a)?a.endMinute:null,revision:a.revision})}),
      cohort:Object.freeze({residents:pilot.ids.length,birthdays,stageChanges,
        statuses:Object.freeze(counts),windows:Object.freeze(windows)})});
  } catch {
    // Never echo parse errors, caller-controlled values, history or checkpoints.
    return hold('invalid-checkpoint-or-scope');
  }
}
