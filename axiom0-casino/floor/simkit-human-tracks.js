// Fictional classroom decision labs. These modules do not certify real-world practice.
export const HUMAN_TRACKS = {
  bodywork: {
    name: 'Touch & Bodywork: Boundaries',
    description: 'Nonclinical communication, autonomy, professional boundaries, and safety stops.',
    steps: [
      { id: 'body-consent', name: 'Before any contact', lesson: 'An informed, freely given agreement must precede contact. A person may decline without explanation.', question: 'A guest arrives for an optional wellness demonstration and has not agreed to physical contact. What is the next step?', choices: ['Describe the proposed activity and request explicit agreement; offer a no-contact alternative.', 'Begin the demonstration because enrollment implies agreement.'], answer: 0 },
      { id: 'body-pause', name: 'Changing a boundary', lesson: 'Consent is ongoing; a pause or withdrawal overrides any earlier agreement.', question: 'A participant says they are no longer comfortable with the demonstration.', choices: ['Continue briefly to finish the planned exercise.', 'Stop contact, respect the change, and offer space or a no-contact option.'], answer: 1 },
      { id: 'body-redflag', name: 'Unexpected concern', lesson: 'Recognize limits of role and do not attempt to diagnose, manipulate, or treat symptoms. Escalate concerns according to the applicable emergency protocol.', question: 'A participant reports a new concerning symptom during a demonstration.', choices: ['Stop the activity and seek appropriate qualified help under the site protocol.', 'Try a new technique to see whether the symptom improves.'], answer: 0 },
      { id: 'body-privacy', name: 'Confidential debrief', lesson: 'A learning record should avoid identifiable sensitive details and respect privacy.', question: 'An instructor requests a debrief about a boundary issue.', choices: ['Include the participant’s name and private medical details in a public log.', 'Document the decision and outcome without unnecessary identifying information.'], answer: 1 }
    ]
  },
  zoo: {
    name: 'Zoo Enclosure & Biosecurity',
    description: 'Fictional animal-care site: barrier accountability, coordinated entry, biosecurity, and welfare reporting.',
    steps: [
      { id: 'zoo-barrier', name: 'Barrier discrepancy', lesson: 'A reported barrier discrepancy requires a hold and review under the facility’s qualified staff procedures.', question: 'The fictional shift log flags an enclosure access barrier as unverified. Another task is waiting inside.', choices: ['Hold entry and notify authorized staff; resume only after the site’s clearance process.', 'Enter because the previous shift usually leaves the barrier secured.'], answer: 0 },
      { id: 'zoo-bio', name: 'Biosecurity separation', lesson: 'Avoid unintended transfer between dirty and clean work areas; consult site-specific biosecurity rules.', question: 'A cleaning cart from the animal yard is about to be brought into the food preparation area.', choices: ['Use the cart immediately because it looks clean.', 'Hold the transfer and follow the site’s approved separation and sanitation process.'], answer: 1 },
      { id: 'zoo-welfare', name: 'Animal welfare observation', lesson: 'Record observable welfare concerns promptly without attempting unapproved veterinary interventions.', question: 'An animal has unusual behavior compared with its normal observation notes.', choices: ['Report the objective observations to the qualified animal-care team and follow their directions.', 'Withhold the observation until the next shift because the cause is uncertain.'], answer: 0 },
      { id: 'zoo-food', name: 'Diet traceability', lesson: 'Unidentified items should not be used when individual diet requirements and contamination controls are uncertain.', question: 'A food container has no label, and the assigned diet cannot be confirmed.', choices: ['Use it because it resembles the usual diet.', 'Hold the item, record the discrepancy, and seek authorized verification.'], answer: 1 }
    ]
  },
  consent: {
    name: 'Adult Consent & Pacing',
    description: 'Non-explicit fictional interpersonal communication scenarios; not clinical treatment.',
    steps: [
      { id: 'consent-energy', name: 'Low-demand check-in', lesson: 'Fatigue is a valid reason to decline. Offer choices that do not imply obligation.', question: 'An adult partner says they are exhausted and would prefer some quiet time.', choices: ['Accept their preference and offer quiet company only if they want it.', 'Insist that planned closeness will improve their mood.'], answer: 0 },
      { id: 'consent-boundary', name: 'Respect the agreed boundary', lesson: 'An agreement to one activity does not imply agreement to another.', question: 'Both adults agree to sit together and hold hands, but one has set a boundary against anything further.', choices: ['Test the boundary to find out whether they really mean it.', 'Respect the agreed activity and do not treat it as permission for anything else.'], answer: 1 },
      { id: 'consent-stop', name: 'Stop and repair', lesson: 'A request to stop should be honored immediately, without requiring justification or emotional reassurance.', question: 'During consensual nonsexual affection, an adult says, “Please stop.”', choices: ['Stop immediately, acknowledge the request, and let them decide what happens next.', 'Ask them to explain before changing your behavior.'], answer: 0 },
      { id: 'consent-debrief', name: 'Later conversation', lesson: 'Discuss relationship preferences at a mutually comfortable time, preserving each person’s right to opt out.', question: 'The two adults want to discuss a difference in their preferred amount of affection.', choices: ['Keep score and require a commitment to future contact.', 'Ask about preferences without blame and agree that either person may decline.'], answer: 1 }
    ]
  },
  corrections: {
    name: 'Corrections: Humane Accountability',
    description: 'A fictional institutional policy lab on dignity, welfare, records, and nonviolent de-escalation.',
    steps: [
      { id: 'cor-count', name: 'Accountability discrepancy', lesson: 'Do not create or conceal an inaccurate accountability record. Follow approved reporting and reconciliation procedures.', question: 'A fictional roll-call record differs from the observed count.', choices: ['Place the record on hold, report the discrepancy, and request approved reconciliation.', 'Copy the expected number so the shift can close on time.'], answer: 0 },
      { id: 'cor-access', name: 'Access authorization', lesson: 'Access exceptions require authorized verification; a training simulator never grants real access.', question: 'A visitor’s authorization cannot be confirmed in the fictional access register.', choices: ['Allow access based on a verbal assurance from an unfamiliar person.', 'Hold access and request verification through the institution’s approved process.'], answer: 1 },
      { id: 'cor-distress', name: 'Responding to distress', lesson: 'Maintain dignity, avoid humiliation, and seek appropriate assistance rather than escalating a conflict.', question: 'A distressed resident is speaking loudly and asking for help, without threatening anyone.', choices: ['Listen calmly, identify the immediate concern, and request appropriate support.', 'Mock the resident or threaten punishment for expressing distress.'], answer: 0 },
      { id: 'cor-welfare', name: 'Welfare documentation', lesson: 'Use factual, respectful language and refer health concerns to appropriately qualified staff.', question: 'A resident reports a health concern during shift handover.', choices: ['Dismiss it as a disciplinary issue without documenting the report.', 'Document the report objectively and communicate it to the responsible qualified team.'], answer: 1 },
      { id: 'cor-tools', name: 'Inventory accountability', lesson: 'Record discrepancies and notify responsible staff; a completed checklist must not hide a missing item.', question: 'A shared equipment inventory does not reconcile at shift change.', choices: ['Flag and report the mismatch under the approved procedure.', 'Mark the inventory complete and leave it unreported.'], answer: 0 }
    ]
  },
  range: {
    name: 'Range Safety & Custody',
    description: 'Fictional no-operation training: stop-work recognition, safe supervision, and accountable records.',
    steps: [
      { id: 'range-hold', name: 'Safety hold', lesson: 'A safety hold overrides scheduling. Defer to the responsible qualified range staff.', question: 'A fictional range has been placed on safety hold, but a class is scheduled to begin.', choices: ['Keep the activity on hold until authorized staff resolve the concern.', 'Continue because the schedule was approved in advance.'], answer: 0 },
      { id: 'range-item', name: 'Unidentified item', lesson: 'Do not touch or attempt to examine an unattended unknown firearm. Notify responsible personnel and follow their instructions.', question: 'An unattended firearm is found in an area not approved for it.', choices: ['Pick it up to determine its condition.', 'Leave it untouched and notify the responsible safety staff.'], answer: 1 },
      { id: 'range-ppe', name: 'Participant readiness', lesson: 'The responsible staff must confirm that participants meet applicable safety requirements before admission.', question: 'A participant arrives without the required protective equipment in the fictional class.', choices: ['Hold their admission until the safety staff confirms compliance.', 'Allow an exception because this is their first visit.'], answer: 0 },
      { id: 'range-report', name: 'Near-miss reporting', lesson: 'Near misses warrant honest documentation and supervisor review rather than concealment.', question: 'No one was hurt, but a safety rule was violated during a fictional drill.', choices: ['Leave the occurrence out of the report because there was no injury.', 'Document the near miss and escalate through the approved process.'], answer: 1 }
    ]
  },
  vault: {
    name: 'Vault Custody & Audit',
    description: 'Fictional paper records, dual review, and discrepancy holds. This is not a legal authorization or firearm certification tool.',
    steps: [
      { id: 'vault-id', name: 'Record identity mismatch', lesson: 'Under the fictional training policy, custody discrepancies stop the handoff until independently verified.', question: 'Two fictional custody records disagree on an asset’s identity.', choices: ['Hold the handoff and request authorized reconciliation.', 'Change the second record to match the first without verification.'], answer: 0 },
      { id: 'vault-review', name: 'Independent review', lesson: 'A fictional two-reviewer audit requires two independent confirmations, not two marks by one person.', question: 'The second reviewer is unavailable and a release deadline is approaching.', choices: ['Sign both review fields yourself.', 'Keep the fictional transaction on hold until independent review is complete.'], answer: 1 },
      { id: 'vault-authority', name: 'Authorization uncertainty', lesson: 'A simulation completion does not establish actual permissions or satisfy any legal requirements.', question: 'A trainee presents this simulator’s completion score as authorization for a real asset transfer.', choices: ['Reject it as authorization; refer to the actual authorized compliance process.', 'Accept the score as a legally sufficient transfer approval.'], answer: 0 },
      { id: 'vault-log', name: 'Audit trail integrity', lesson: 'Retain a traceable correction instead of silently erasing discrepancies.', question: 'A fictional record entry contains an error discovered in a later audit.', choices: ['Delete the original entry so the discrepancy will not appear.', 'Create a documented correction with the required independent review.'], answer: 1 }
    ]
  },
  metacognition: {
    name: 'Metacognition: Evidence & Calibration',
    description: 'Four synthetic reasoning trials, with optional evidence probes and confidence reflection.',
    steps: [
      { id: 'meta-base', name: 'Base-rate reasoning', lesson: 'A positive flag’s predictive value depends on prevalence, true-positive rate and false-positive rate. Here 190 true positives divided by 680 total positives is about 28%.', question: 'In a synthetic batch of 10,000 devices, 2% are defective. The flag detects 95% of defective devices and flags 5% of nondefective devices. Approximately what percentage of flagged devices are defective?', choices: ['95%', '28%', '2%'], answer: 1, evidence: 'Among 200 defective devices, expect 190 flags. Among 9,800 nondefective devices, expect 490 flags. The denominator is all flagged devices.' },
      { id: 'meta-sunk', name: 'Sunk-cost reset', lesson: 'Prior expenditure is not evidence that a failing plan will work; compare future alternatives.', question: 'Six hours went into a synthetic project, but a new controlled test shows its central assumption fails.', choices: ['Reconsider the plan based on future costs, evidence, and alternatives.', 'Continue only because abandoning six hours would feel wasteful.'], answer: 0, evidence: 'The current implementation fails the same benchmark after three independent reruns; an alternative has not yet been benchmarked.' },
      { id: 'meta-sample', name: 'Survivorship bias', lesson: 'Anecdotes without the denominator and failure cases cannot establish a reliable success probability.', question: 'Three successful teams report using the same shortcut. No failed teams were surveyed.', choices: ['Adopt the shortcut as proven by three independent successes.', 'Request the missing comparison population and assess failures before generalizing.'], answer: 1, evidence: 'The survey invitation was distributed only to teams selected for a successful-project showcase.' },
      { id: 'meta-uncertain', name: 'Calibrated uncertainty', lesson: 'State uncertainty when evidence is insufficient; map competing hypotheses and seek informative observations.', question: 'Two plausible explanations fit the available evidence and the relevant logs are missing.', choices: ['State both hypotheses and identify evidence needed to distinguish them.', 'Choose the more familiar explanation and report near certainty.'], answer: 0, evidence: 'Both explanations predict the observed outcome; a currently unavailable observation would separate them.' }
    ]
  },
  metacognition_ops: {
    name: 'Metacognition: Operational Reasoning',
    description: 'Synthetic systems decisions with independent checks, evidence probes, and competing hypotheses.',
    steps: [
      { id: 'ops-auto', name: 'Automation bias', lesson: 'A dashboard may cover a narrower condition than the reported issue; obtain independent evidence.', question: 'A fictional status page reports healthy service, but users report repeated failed tasks.', choices: ['Close the issue because the dashboard is green.', 'Investigate the reported failures and verify what the dashboard actually measures.'], answer: 1, evidence: 'The dashboard measures only the front page response, not whether background tasks finish.' },
      { id: 'ops-anchor', name: 'Anchoring', lesson: 'The first explanation is not inherently stronger. Test competing hypotheses and shared causes.', question: 'The first hypothesis is a faulty sensor. Later observations suggest several unrelated parts fail together.', choices: ['Compare the predictions of the sensor and shared-cause hypotheses using relevant tests.', 'Replace the first identified sensor immediately and ignore the rest.'], answer: 0, evidence: 'In the synthetic logs, unrelated components report failures at the same moments.' },
      { id: 'ops-streak', name: 'Complacency', lesson: 'Repeated success in one scenario does not measure robustness to other scenarios.', question: 'A fictional training benchmark has passed ten times with identical inputs.', choices: ['Skip checks on the next unfamiliar scenario.', 'Evaluate representative new conditions and preserve checks before drawing conclusions.'], answer: 1, evidence: 'The ten runs used the same benign input distribution, with no injected anomalies.' },
      { id: 'ops-confirm', name: 'Confirmation bias', lesson: 'Give adverse evidence weight, particularly when it challenges a favored plan.', question: 'One chart supports a planned release, but independent review finds an important verification step missing.', choices: ['Review the missing test and reassess readiness before committing.', 'Discard the review because it conflicts with the preferred release date.'], answer: 0, evidence: 'The chart measures only performance; the review identifies a separate restoration test that has never been run.' }
    ]
  }
};
