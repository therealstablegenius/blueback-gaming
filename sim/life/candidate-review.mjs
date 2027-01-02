// Bounded offline proof for two fictional v2 calendar save proposals.
// No state adoption, transport, storage, authority, authentication, or event delivery.
import { auditDecisionHistoryAdvance } from './history-audit.mjs';

const kind = 'fictional-two-candidate-review';
const hold = (stage, reason) => Object.freeze({kind,status:'hold',stage,reason});
const summary = audit => Object.freeze({
  decisionCount:audit.candidateDecisionCount, minute:audit.candidateMinute
});

/**
 * Review TWO caller-held candidate saves independently against the caller's
 * latest trusted checkpoint, then compare them against each other. All three
 * comparisons use the existing full replay, immutable event-payload, clock
 * and fresh-advisory-slot checks. Never infer authority from progress, clock,
 * byte equality, ordering, or a device label. A linear history merely makes
 * a later owner-authorized review possible; it is not permission to adopt it.
 *
 * The interface accepts exactly two positional candidate strings and returns
 * only bounded, detached status metadata. It never returns raw checkpoints,
 * receipts, an active session, or a selected winner. The caller must obtain
 * independent opt-in, fresh fictional availability, latest-trusted prior and
 * eventual authenticated/atomic owner approval outside this proof.
 * Invalid data/scope/clock fails closed without echoing supplied contents.
 * At most three bounded audits; call off the render/frame loop.
 */
export function reviewTwoCalendarCandidates(pilot, prior, candidateA, candidateB, options={}) {
  if(options?.consent!==true)throw new Error('calendar candidate review requires opt-in');
  let stage='prior-to-a';
  try {
    const a=auditDecisionHistoryAdvance(pilot,prior,candidateA,options);
    if(!a.ok)return hold(stage,a.reason);
    stage='prior-to-b';
    const b=auditDecisionHistoryAdvance(pilot,prior,candidateB,options);
    if(!b.ok)return hold(stage,b.reason);

    // Only establish a direction for the comparison, not a preferred writer.
    // When counts match, an idle clock advance still has a direction.
    const aFirst=a.candidateDecisionCount!==b.candidateDecisionCount
      ? a.candidateDecisionCount<b.candidateDecisionCount
      : a.candidateMinute<=b.candidateMinute;
    stage='candidate-pair';
    const pair=auditDecisionHistoryAdvance(pilot,
      aFirst?candidateA:candidateB,aFirst?candidateB:candidateA,options);
    if(!pair.ok)return hold(stage,pair.reason);
    const same=a.candidateDecisionCount===b.candidateDecisionCount &&
      a.candidateMinute===b.candidateMinute;
    return Object.freeze({kind,status:'review-only',
      relation:same?'equivalent':aFirst?'a-prefix-of-b':'b-prefix-of-a',
      candidateA:summary(a),candidateB:summary(b)});
  } catch {
    // Do not expose checkpoint fragments, parsed payloads, or source errors.
    // The entire result is held; neither candidate is partially accepted.
    return hold(stage,'invalid-checkpoint-or-scope');
  }
}
