// Blueback University • original educational decision labs, not operational checklists.
// All observations and outcomes are fictional. Escalation goes to qualified personnel.
import { FLIGHT_STEPS } from './simkit-aviation.js';

const S = (id, name, lesson, question, choices, answer, evidence) =>
  Object.freeze({ id, name, lesson, question, choices: Object.freeze(choices), answer, ...(evidence ? {evidence} : {}) });
const track = (name, description, steps) => Object.freeze({ name, description, steps: Object.freeze(steps) });

const BASE_TECHNICAL_TRACKS = Object.freeze({
  'aircraft-engine': track('Aircraft Engine Maintenance Lab', 'Compare fictional piston and turbofan inspection records. Practice discrepancy recognition, documentation and referral; no maintenance authorization or airworthiness release.', [
    S('isolation','Energy-state briefing','An inspection record is not proof of isolation. Trained personnel must establish and verify the equipment-specific safe condition.','The trainer depicts a piston engine with an incomplete ignition-isolation record. What do you record?',
      ['Hold the inspection pending qualified verification.','Assume the ignition is isolated because the display is dark.','Treat the prior shift’s initials as current verification.'],0,'The engine status board says “verification pending.”'),
    S('configuration','Maintenance configuration','Different engine designs have different components and maintenance references.','The station changes from a piston engine to a turbofan, but the displayed checklist still describes the piston model.',
      ['Reuse the checklist since both are aircraft engines.','Mark the checklist inapplicable and request the correct controlled reference.','Complete only the familiar items.'],1,'The simulated engine identity and reference revision do not match.'),
    S('fluid','Fluid discrepancy','Trends, conditions of measurement, and applicable limits matter; a simulated reading does not establish a real maintenance limit.','A fictional oil-level trend decreases on consecutive readings. The approved reference is unavailable.',
      ['Top off the simulated record and certify it.','Disregard the trend as normal variation.','Log the trend and request qualified evaluation against the correct reference.'],2,'No verified limit or cause is supplied in this case.'),
    S('visual','Visible damage and leaks','Document what is observed separately from a proposed diagnosis.','A simulated engine image displays a stain around a fitting. Which discrepancy entry is strongest?',
      ['Stain observed near fitting; source unconfirmed; follow-up requested.','Failed seal proven.','No discrepancy because the system otherwise looks clean.'],0,'The training image does not identify the fluid or leak source.'),
    S('closeout','Audit and handoff','A classroom completion score cannot release equipment to service.','Four inspection records have been reviewed, but the tool-accountability record is missing.',
      ['Close the work order because most tasks are complete.','Preserve the unresolved item and hold the fictional release for authorized review.','Delete the missing record from the list.'],1,'The inventory record remains unverified.')
  ]),
  'helicopter': track('Rotorcraft Safety & Decision Lab', 'Recognize rotorcraft training cues, checklist prerequisites and changing environmental conditions. This is not a flight model or an emergency procedure trainer.', [
    S('brief','Flight exercise readiness','A simulated go/no-go decision considers aircraft status, people and environmental conditions.','The fictional crew briefing lacks a confirmed training-area clearance.',
      ['Begin the exercise and fill in the paperwork later.','Hold the exercise until the instructor verifies the area and briefing.','Treat an empty visual scene as clearance.'],1,'Area clearance: unconfirmed.'),
    S('rotor','Rotor-area awareness','A rotor-area status indication alone does not establish that an area is safe to enter.','One observer labels the aircraft safe while rotor-energy status remains unknown.',
      ['Accept the observer’s label.','Enter to obtain a closer visual check.','Stay clear and ask qualified personnel to establish the safe condition.'],2,'Two training indicators disagree.'),
    S('controls','Control and instrument comprehension','In this simplified lab, controls and indicators illustrate relationships rather than aircraft-specific settings.','A trainee suggests using the game’s hover slider values as real aircraft settings.',
      ['Reject that transfer; use the aircraft-specific instruction from a qualified instructor.','Copy the values because the display resembles a helicopter.','Publish the values as a universal hover setting.'],0,'No rotorcraft type-specific performance model is provided.'),
    S('alert','Abnormal indication','A simulator can teach recognition and communication without prescribing an emergency maneuver.','During a virtual exercise, the rotor-speed indication becomes unreliable.',
      ['Ignore it and continue the scored maneuver.','Call out uncertainty, stop the classroom exercise, and review approved procedures with the instructor.','Assume a single mechanical cause.'],1,'The display is intermittent; no cause has been verified.'),
    S('debrief','Crew communication and debrief','Capture observations, decisions, and uncertainty without turning a lab score into a flight qualification.','The final telemetry contains an unresolved crew communication conflict.',
      ['Remove it to maintain a perfect score.','Declare the crew flight-ready on the score alone.','Retain the conflict, discuss the decision and identify an instructor-led follow-up.'],2)
  ]),
  'airplane-preflight': track('Airplane Preflight Academy', 'Existing generic high-wing aircraft learning stations, reused for the university decision curriculum. No aircraft-specific POH, practical sign-off or flight release.',
    FLIGHT_STEPS),
  'tugboat': track('Tugboat Harbor Decision Lab', 'Explore fictional berth, towing and current-related events through bridge-team communication and risk recognition. Not a vessel-handling authorization.', [
    S('brief','Bridge and deck readiness','A maneuvering exercise needs a shared understanding of the scenario among bridge and deck roles.','The fictional deck team has not confirmed the briefing, but all propulsion indicators are available.',
      ['Use equipment readiness as proof of team readiness.','Hold the maneuver pending team confirmation.','Mark the deck team as ready to save time.'],1),
    S('tow','Towline status','Line condition and changing loads are safety-relevant; a teaching diagram does not provide actual line limits or operating procedures.','The fictional tension trace rises abruptly after a period of slack.',
      ['Escalate the abnormal trace, pause the lab and verify line status with the instructor.','Assume the line is sound because the trace is now steady.','Continue the exercise without recording the spike.'],0,'The line alarm is active and its cause is not confirmed.'),
    S('current','Environmental drift','A vessel may drift despite a neutral command; observation and plausible alternative explanations matter.','The tug moves across the fictional channel with neutral control indications.',
      ['Declare a propulsion failure without checking conditions.','Treat the position data as irrelevant.','Flag the drift; compare the simulated current, position and equipment indications.'],2,'The simulator reports a changed current field.'),
    S('berth','Berth approach and clearance','A fixed target marker is not a guarantee of available clearance.','The berth marker is green, but the fictional lookout reports an unexpected obstruction.',
      ['Hold the exercise and reconcile the two observations.','Trust the green marker and proceed.','Remove the lookout report from the log.'],0),
    S('lag','Equipment response anomaly','Delayed response can invalidate assumptions used to plan a maneuver.','Recorded response differs from the requested propulsion change.',
      ['Declare nominal behavior on the basis of the request.','Stop the scenario, log the response discrepancy and request qualified assessment.','Reclassify the fault as a communications typo.'],1)
  ]),
  'maritime-duo': track('Cruise & Cargo Bridge Academy', 'Compare fictional cruise-liner and cargo-carrier decision scenarios: windage, response lag, shared traffic, bridge handoff and draft uncertainty. No navigational or operational qualification.', [
    S('handoff','Paired-vessel bridge handoff','Changing the active vessel must not silently overwrite the other vessel’s state or assumptions.','A trainee switches from cruise to cargo command. Which evidence should the training log retain?',
      ['Only the active vessel’s name.','The command change, both vessels’ last known state and any unresolved issues.','Only the new vessel’s speed.'],1),
    S('traffic','Traffic picture and relative movement','Present separation is not identical to predicted closest approach. Prediction requires credible relative movement data.','Two vessels are currently separated, but a traffic display lacks valid velocity data.',
      ['Declare a safe closest approach from range alone.','Assume the vessels will pass safely if both maintain speed.','Flag the incomplete traffic picture and require a verified prediction/review.'],2,'Speed and movement trend are unavailable.'),
    S('draft','Draft and under-keel clearance','A simplified model cannot substitute for verified vessel, water-depth and applicable clearance information.','The cargo exercise changes to a shallow-water scenario, but no verified depth record is present.',
      ['Hold the scenario decision and request the missing depth and vessel information.','Reuse the cruise exercise’s draft assumptions.','Approve passage because the simulated map shows water.'],0),
    S('wind','Cruise windage comparison','Vessels can respond differently to identical environmental conditions; assumptions should be tested, not generalized.','A fictional beam-wind change produces more lateral movement in the cruise profile than the cargo profile.',
      ['Discard the observation as impossible.','Record the differing response and verify the model’s vessel-specific assumptions.','Treat the observed motion as a real-world maneuver rule.'],1,'This training model uses different response coefficients.'),
    S('bridge','Communications and alignment','Acknowledgment of a message does not establish that all parties share the same plan.','The two fictional bridge teams each report acknowledgment, but specify different meeting plans.',
      ['Declare coordination complete.','Proceed using the cruise team’s interpretation for both vessels.','Pause the exercise and reconcile the discrepancy before recording agreement.'],2),
    S('fault','Steering discrepancy and evidence integrity','Equipment faults and changed conditions can invalidate previous checks.','The cargo simulator reports a steering-response discrepancy after its previous check passed.',
      ['Invalidate the affected fictional release decision; retain both records for review.','Keep the earlier pass as the sole evidence.','Remove the earlier check from the audit trail.'],0)
  ]),
  'forklift': track('Small & Large Lift Academy', 'Compare fictional electric and yard-lift cases: capacity-label evidence, pre-shift checks, pedestrian separation and fault reporting. No equipment certification or operating instruction.', [
    S('pre-shift','Pre-shift status','Equipment should not be treated as ready solely because it responds to commands in a game.','The fictional inspection record shows an unresolved brake concern.',
      ['Hold the exercise for authorized assessment of the concern.','Clear the concern because the virtual lift moves.','Increase the load to test it.'],0),
    S('rating','Capacity and load evidence','Capacity depends on the identified equipment and applicable configuration information, not just its apparent size.','A smaller lift’s training label is absent; a larger lift’s label is present.',
      ['Use the larger lift’s capacity for either unit.','Keep the smaller unit on hold until its applicable rating is verified.','Estimate capacity visually.'],1),
    S('load','Load and visibility','A simulation’s load display may omit important real-world stability and visibility factors.','The load record says “mass unknown” and the scenario shows an obstructed view.',
      ['Use the displayed target weight as the actual weight.','Continue because the route is short.','Hold the fictional movement until load and route conditions are appropriately verified.'],2),
    S('pedestrian','Shared aisle conflict','An unclear pedestrian location is not a verified clear route.','A virtual pedestrian exits the camera view near an aisle crossing.',
      ['Pause the simulated movement pending clear status.','Assume the person moved away.','Treat a horn event as proof of visual clearance.'],0),
    S('hydraulic','Mast-height discrepancy','Convert unexpected equipment behavior into a discrepancy record, not an improvised repair.','The training mast slowly loses indicated height after a requested stop.',
      ['Modify the simulated maintenance record to match the command.','Stop the lab and flag unexpected motion for qualified review.','Continue because height remains above the floor.'],1)
  ]),
  'wind-turbine': track('Wind Turbine Energy-Isolation Lab', 'Fictional turbine maintenance gates, including conflicting isolation status, weather, rotor state and closeout. Not an isolation, access or rescue procedure.', [
    S('weather','Access conditions','Weather requirements depend on the facility, equipment and controlled work plan.','The simulated site briefing has no confirmed access-weather limit.',
      ['Use the game’s wind number as the universal access threshold.','Hold access pending the authorized site criteria and assessment.','Proceed because the turbine is stopped.'],1),
    S('isolation','Isolation-verification conflict','A label alone does not demonstrate that hazardous energy has been controlled.','The fictional isolator is labeled “isolated,” but a second indicator reports residual energy.',
      ['Delete the second reading as an anomaly.','Certify isolation using the label.','Treat the discrepancy as unresolved and refer it to authorized personnel.'],2),
    S('rotor','Mechanical status','A rotor-motion indication and a mechanical-security record are distinct kinds of evidence.','The rotor shows zero speed, with no confirmed mechanical-security status.',
      ['Hold the associated work decision until qualified verification.','Record mechanical security as proven by zero indicated speed.','Assume the rotor remains stationary indefinitely.'],0),
    S('inspection','Maintenance observation','A credible record separates an observed symptom from diagnosis.','The training image shows previously unrecorded residue near a component.',
      ['Record a component failure as established.','Document the residue and uncertainty for qualified review.','Erase the observation because no alarm is shown.'],1),
    S('closeout','Tool and personnel accountability','An unresolved accountability item cannot be erased by achieving a high classroom score.','The closeout record lacks one team member’s confirmation and one tool entry.',
      ['Authorize the virtual release because four checkpoints passed.','Change the expected inventory to match.','Hold the fictional release and document the missing confirmations.'],2)
  ]),
  'blacksmith': track('Decorative Metalwork Heat & Safety Lab', 'Original nonweapon projects only: decorative scroll, plant marker and practice coupon. Recognize heat-color uncertainty, stock identity, PPE records and shop hazards; not a real forging or heat-treatment specification.', [
    S('stock','Stock identity','Unknown metal treatments or coatings require qualified identification before hot work.','A practice metal coupon has no documented material or coating identity.',
      ['Heat it briefly to see how it reacts.','Set it aside for qualified material and coating verification.','Assume its surface color establishes its composition.'],1),
    S('ppe','Personal-protection plan','Protective equipment should be assessed for the task with a qualified shop instructor; a generic game checklist is not a specification.','The learner’s fictional shop briefing omits eye and hearing protection verification.',
      ['Pause the exercise for an instructor-led protection review.','Start because the metal is currently dark.','Substitute a prior session’s pass.'],0),
    S('heat','Heat-color interpretation','Visible color is an unreliable stand-alone indication of touch safety or a suitable working condition.','A previously heated decorative sample is no longer glowing. Its cooling status is unverified.',
      ['Treat the dark appearance as proof it is safe to touch.','Measure touch safety by how long another sample took to cool.','Keep it treated as potentially hot and ask the instructor to verify its safe condition.'],2),
    S('fit','Tool suitability','A tool may look appropriate without being verified for the stock or task.','The fictional grip tool does not fit the practice coupon securely.',
      ['Hold the exercise and have the instructor verify suitable equipment.','Compensate by increasing force.','Continue since the coupon is small.'],0),
    S('finish','Decorative project accountability','In this lab, progress is a training metric, not a heat-treatment result or permission to handle a hot object.','The scroll exercise reaches its target shape, but the cooling and handling record remains unverified.',
      ['Mark it ready because the shape is complete.','Log the completed shape separately; keep handling status unresolved.','Erase the earlier heat alert to finalize the project.'],1)
  ]),
  'construction': track('Construction Site Safety Academy', 'Fictional steel-frame, excavation and roof-deck cases. Inspect hazard reports, eligibility and safe decision gates without substituting for qualified site assessment.', [
    S('brief','Site orientation and PPE','Task-specific protective equipment and access requirements belong in the site’s approved safety plan.','The virtual site roster indicates orientation complete, but the learner’s PPE verification is absent.',
      ['Permit entry based on roster completion.','Copy another worker’s verification.','Hold the fictional access decision pending appropriate review.'],2),
    S('energy','Unverified energy-control record','An identifier mismatch on isolation documentation is an unresolved discrepancy.','A training maintenance panel’s asset identifier differs from the identifier on its isolation record.',
      ['Flag the mismatch and seek authorized verification before work.','Use the identifier that appears more recent.','Approve based on the presence of a tag.'],0),
    S('rigging','Suspended-load exclusion','An expected work-zone boundary is not verified if occupancy is uncertain.','The fictional crane plan shows an exclusion area, but a worker is shown within it.',
      ['Assume the worker will move out in time.','Hold the simulated lift and confirm an appropriate safe state with the supervisor.','Record the area as clear from the plan alone.'],1),
    S('excavation','Excavation changed conditions','An earlier inspection record may no longer reflect changed site conditions.','A fictional excavation develops visible changed ground conditions after its earlier review.',
      ['Continue using the previous inspection as sufficient.','Approve entry after a quick game-camera sweep.','Restrict the simulated entry decision and obtain qualified reassessment.'],2),
    S('edge','Fall-protection discrepancy','A rendered barrier in a game is not proof of adequate site fall protection.','The roof scenario displays an incomplete perimeter-protection record at an identified edge.',
      ['Hold the associated task and request a qualified protection assessment.','Use the drawing’s intended barrier as proof.','Permit the task if the worker intends to stay back.'],0),
    S('handoff','Hazard closeout','A good handoff preserves unresolved issues and distinguishes observations from certifications.','The outgoing shift has three closed findings and one unverified repair.',
      ['Report all four as resolved.','Report the three closures and carry the unverified finding forward.','Exclude the unverified issue from the exported audit.'],1)
  ])
});

// Advanced cases: compare independent observations, distinguish scope and
// provenance, state residual uncertainty, and explain the fictional hold.
const A = (id, name, lesson, question, choices, answer, explanation, evidence) =>
  Object.freeze({ ...S(id, 'Advanced • ' + name, lesson, question, choices, answer, evidence),
    advanced: true, explanation });

const ADVANCED_TECHNICAL_STEPS = {
  'aircraft-engine': [
    A('adv-engine-record-trace','Conflicting inspection provenance',
      'Evaluate the scope and identity of evidence before drawing a conclusion; two reassuring records may concern different equipment.',
      'Fictional case: the maintenance summary says a discrepancy is closed, the completion certificate names Engine B, and the current job is Engine A. The inspector reports the original visible symptom is still present. Which summary best supports review?',
      ['Reopen the discrepancy and flag the certificate identity mismatch; retain both records and the present observation.','Classify Engine A as verified because the summary is marked closed; request a clerical correction.','Diagnose the symptom as recurring damage because a certificate already exists.'],0,
      'A closure summary does not outweigh inconsistent asset identity and a continuing observation. Preserve every record, distinguish the symptom from a diagnosis, and keep the fictional release on hold for authorized evaluation.',
      'The certificate refers to Engine B on its asset page; neither record confirms work on Engine A.'),
    A('adv-engine-corroboration','Correlated readings and an independent check',
      'Several dashboard indicators can look like independent corroboration even when they use a shared data source.',
      'Fictional case: an engine trend display and a generated maintenance report show the same normal status. A separate inspection entry reports an unexplained fluid trace. Which next review is strongest?',
      ['Accept the two normal records as a majority and leave the visual finding as a low-priority note.','Treat all three reports as independent and classify the suspected fluid trace as a verified system fault.','Check whether the normal reports share a source, retain the fluid observation as unconfirmed, and refer the discrepancy.'],2,
      'Repeated outputs from one data source cannot establish independent agreement. The visual report also cannot establish a cause. The audit should distinguish those evidence types and leave the finding open.',
      'The report was generated directly from the trend display; the visual observation came from a separate source.')
  ],
  'helicopter': [
    A('adv-rotor-brief-update','Briefing superseded by a changed condition',
      'A prior review establishes what was known then, not all conditions that may exist now.',
      'Fictional case: the crew completed its exercise briefing, the weather status changes to unverified, and a second team member reports a new restriction in the training area. Which classroom status should the instructor see?',
      ['Keep the original exercise readiness because the first briefing was signed.','Retain the original briefing but reopen readiness for the changed weather and area conditions.','Record an equipment malfunction as the reason the exercise cannot begin.'],1,
      'The signed briefing remains part of the history. The changed environment requires a new readiness assessment; neither report establishes an equipment malfunction.',
      'The change entries are newer than the briefing and no later instructor review is recorded.'),
    A('adv-rotor-debrief-quality','Disagreement in the crew record',
      'An after-action account is strongest when it describes uncertainty and conflicting observations rather than forcing consensus.',
      'Fictional case: the instructor’s observation says the trainee recognized an alert; the trainee recalls a different alert; the recorded indicator was intermittent. What is the most useful debrief entry?',
      ['Record the two accounts separately, include the intermittent indication, and identify a targeted instructor-led follow-up.','Select the instructor’s account as the sole record and mark recognition complete.','Combine both alerts into a single confirmed diagnosis to simplify the training record.'],0,
      'These sources support a finding of uncertain recognition, not a verified diagnosis or a definite pass. A targeted review makes the discrepancy useful for future learning.',
      'The replay confirms intermittent indications but cannot confirm which one was observed by the trainee.')
  ],
  'airplane-preflight': [
    A('adv-preflight-loading-record','Loading record and changed assumptions',
      'A planning document can become stale when its assumptions change; approval of a different configuration is not transferable.',
      'Fictional high-wing case: the planning worksheet was reviewed before a baggage change. The virtual aircraft’s inspection status is otherwise clear. The updated loading worksheet is missing. What belongs in the exercise decision?',
      ['Retain a general go status because the walkaround is complete.','Carry the original loading worksheet forward and characterize the baggage change as cosmetic.','Retain the walkaround result, reopen the loading decision, and refer missing aircraft-specific planning evidence for review.'],2,
      'A valid walkaround result and a stale loading worksheet can coexist. Keep the completed inspection evidence, but hold the fictional readiness decision until the distinct planning requirement is reviewed.',
      'The worksheet revision predates the baggage change, and the training log does not contain an updated review.'),
    A('adv-preflight-ground-status','Condition report versus a completed checklist',
      'Checklist completion and unresolved condition reports concern different aspects of readiness.',
      'Fictional case: all seven basic inspection areas were recorded as reviewed. A ramp observer subsequently reports suspected contamination on a surface; a current photograph is inconclusive. Which record is best?',
      ['Keep the completed checklist and add an open contamination discrepancy requiring qualified review before simulated release.','Convert the report into a confirmed contamination diagnosis based on the inconclusive image.','Keep the checklist pass unchanged and leave the observer’s report outside the readiness record.'],0,
      'Preserve the completed reviews without treating them as conclusive evidence about a later observation. Neither the report nor the image confirms a diagnosis; the unresolved observation still affects readiness.',
      'The observer’s report is newer than the checklist; the image does not show the entire surface.')
  ],
  'tugboat': [
    A('adv-tug-line-event','Tow-event chronology',
      'Temporally related records help define what happened, but not necessarily why.',
      'Fictional tow exercise: the deck log reports an unexpected line movement, the bridge display records a brief load anomaly, and both later return to nominal. What is the strongest review record?',
      ['Close the event because the final readings are nominal.','Retain the earlier anomaly and deck report, correlate their order, and leave the cause and line condition pending qualified review.','Classify a confirmed line defect because both observations occurred in the same exercise.'],1,
      'The two observations warrant review even though the display recovered. Their timing may be informative, but does not prove a defect or establish current line condition; preserve uncertainty and hold the affected exercise.',
      'The bridge anomaly and deck report share the same exercise event ID; no post-event review is recorded.'),
    A('adv-tug-handoff-source','Berth handoff with incomplete context',
      'A coordination record must identify who observed a condition and whether their acknowledgment applies to the current plan.',
      'Fictional berth case: the shore team acknowledges Plan A, the bridge has switched to Plan B, and the training display shows “ready.” Which communication review is most defensible?',
      ['Treat the shore acknowledgment as applicable to both plans.','Replace Plan A in the archive with Plan B so the two teams appear aligned.','Mark readiness unconfirmed for Plan B, retain both plan references, and seek shared confirmation.'],2,
      'An acknowledgment must be tied to the plan it actually references. The display and older acknowledgment do not establish agreement on the changed plan.',
      'The shore acknowledgment includes the Plan A identifier; no acknowledgment references Plan B.')
  ],
  'maritime-duo': [
    A('adv-duo-source-conflict','Shared traffic picture provenance',
      'Independent corroboration matters in a shared traffic picture; a duplicated display is not another measurement.',
      'Fictional passing exercise: the cruise and cargo displays show identical range trends. A lookout reports a different trend, and both electronic displays are connected to the same simulation feed. Which assessment is best?',
      ['Treat the two displays as one source, retain the lookout report as another observation, and hold the conflict decision pending verification.','Treat the two displays as independent votes and remove the inconsistent report.','Treat the lookout report as verified relative motion and declare both displays failed.'],0,
      'Both displays may share an error, while the lookout report is not independently conclusive. The proper classroom outcome is an unresolved traffic picture and a documented review, not a declared navigation result.',
      'Both electronic displays reference feed ID SIM-R1; the lookout report is independently entered.'),
    A('adv-duo-plan-scope','Cargo draft and cruise berth plans',
      'Do not transfer a valid decision or verification between different vessel roles or plan versions.',
      'Fictional paired-vessel exercise: the cargo planning record has been reviewed; the cruise plan subsequently changes, and the acceptance record names only the cargo plan. Weather status also becomes unverified. What belongs in combined telemetry?',
      ['Mark both plans reviewed because the ships share a channel.','Retain the reviewed cargo plan, explicitly identify the changed cruise plan and shared weather uncertainty, and hold the affected decisions.','Remove the cargo review and mark both plan documents missing.'],1,
      'Existing evidence should not be discarded or generalized. The review scope and changed weather affect different elements of the paired decision; preserve them in one auditable record.',
      'The acceptance record references cargo plan C-2 only; the cruise revision and weather update postdate that review.')
  ],
  'forklift': [
    A('adv-lift-attachment-record','Equipment identity and attachment scope',
      'Capacity information only applies to the equipment and configuration it actually describes.',
      'Fictional warehouse case: the equipment label is readable, but the virtual attachment was changed after the reviewed configuration record. A load manifest supplies weight but omits relevant configuration details. What is the strongest record?',
      ['Use the readable label alone to declare the fictional configuration acceptable.','Use the load manifest to establish equipment compatibility because a weight is provided.','Identify the configuration mismatch and incomplete load information; retain both documents and request authorized review before simulated movement.'],2,
      'The label and manifest supply partial information, but neither establishes the applicable configuration. The exercise should keep the affected movement decision open rather than assuming compatibility.',
      'The reviewed record names Attachment A; the current scenario names Attachment B and no updated assessment.'),
    A('adv-lift-aisle-communication','Aisle control handoff',
      'A route clearance record should be scoped to its actual time, area and reported conditions.',
      'Fictional aisle case: a supervisor previously confirmed the walkway clear. A pedestrian observer now reports a possible person in the crossing, while a camera view is partly obscured. Which status is most appropriate?',
      ['Retain the earlier clearance but record current occupancy as unverified and pause the fictional crossing.','Accept the supervisor confirmation because the image does not directly show a person.','Log the pedestrian as a confirmed obstruction even though the location is unverified.'],0,
      'The earlier clearance is historical; the later observer report and incomplete view prevent confirmation of current clearance. Avoid declaring either a clear crossing or a confirmed location.',
      'The observer’s entry is later than the clearance and the camera does not show the full crossing.')
  ],
  'wind-turbine': [
    A('adv-turbine-scope-change','Energy record scope after job change',
      'A verified record has an explicit work scope and equipment identity; changes can introduce unresolved conditions.',
      'Fictional site case: the initial work plan was reviewed, a different component is added, and the training isolation record lists only the original scope. A status display still says “safe.” Which update is strongest?',
      ['Hold the additional work scope, preserve the original review, and request authorized confirmation of the revised plan.','Extend the original work verification to all nearby components based on the same display.','Discard the original record and declare the entire site unsafe without further review.'],0,
      'The original record retains its value for the scope it describes. The added scope is not covered by that evidence, and the display alone does not establish adequacy. Refer the changed scope.',
      'The revised task list contains a new component; the isolation record has not been amended.'),
    A('adv-turbine-accountability','Partial closeout evidence',
      'Closeout records must distinguish completed checks from missing or conflicting confirmations.',
      'Fictional case: electronic inventory says every tool is accounted for, the field log contains an unresolved missing-tool entry, and one crew member’s closeout confirmation is absent. Which debrief best represents the evidence?',
      ['Use electronic inventory as definitive and mark all personnel accounted for.','Record the conflicting inventory and missing personnel confirmation separately; hold the affected fictional release for reconciliation.','Declare the missing tool confirmed lost and the crew member confirmed absent.'],1,
      'Disagreeing inventory reports and missing confirmation are distinct unresolved issues, not proven loss or absence. Reconciliation by authorized personnel is necessary before a fictional release.',
      'The electronic report derives from expected inventory, not a verified physical count; the personnel record is incomplete.')
  ],
  'blacksmith': [
    A('adv-forge-provenance','Mixed decorative sample provenance',
      'Appearance, intended project and a stock label may all describe the object without establishing its material or surface treatment.',
      'Fictional decorative-metalwork case: a plant-marker sample resembles known stock, its tray label identifies a different batch, and a coating check is not recorded. What is the strongest shop decision?',
      ['Use the visually matching reference sample as proof of the new sample’s identity.','Keep the sample on hold, document the batch mismatch and incomplete coating record, and refer it for instructor verification.','Classify the material as the labeled batch and leave the coating question for after the exercise.'],1,
      'Visual similarity and a contradictory label cannot establish identity, and the missing coating review leaves a separate question. Preserve those uncertainties; do not substitute a game score for qualified verification.',
      'The tray label predates a sample transfer, and no verified record connects the sample to the known batch.'),
    A('adv-forge-completion-status','Shape progress versus handling status',
      'An achievement metric and a safety status are separate claims requiring different evidence.',
      'Fictional decorative scroll case: the shape target is met, the trainer display shows no visible glow, and the cooling/handling record is missing. The learner wants to close the lesson. What can be recorded responsibly?',
      ['Record the shape target as met while keeping handling status unresolved and requesting instructor review.','Record both shape and handling status complete because no glow is visible.','Mark the entire project incomplete and remove evidence of the achieved shape.'],0,
      'The lesson can recognize the shape achievement without implying safe handling. Keep the unresolved condition visible and require appropriate review; color alone is not sufficient evidence.',
      'The shape metric and heat display derive from separate toy-model variables; neither is a verified physical measurement.')
  ],
  'construction': [
    A('adv-site-plan-revision','Shared site-plan change',
      'A shared site decision can depend on plan version, occupancy and the responsibilities of multiple teams.',
      'Fictional steel-frame site: a reviewed exclusion-zone plan has been revised, the equipment team acknowledges the new plan, but the worker briefing roster cites the earlier revision. The visual occupancy report is incomplete. What should the supervisor’s exercise dashboard indicate?',
      ['Record the newer equipment acknowledgment as sufficient for all teams.','Declare workers absent based on the incomplete visual report.','Retain the version-specific acknowledgments, mark occupancy and coordination unverified, and hold the affected fictional task.'],2,
      'An updated plan acknowledgment from one group does not establish that every group shares that plan or that occupancy is clear. The preserved records identify the exact coordination gaps.',
      'The roster references Revision 2; the equipment acknowledgment references Revision 3. The current area report has not been confirmed.'),
    A('adv-site-excavation-handoff','Independent evidence in changed site conditions',
      'An earlier inspection, a downstream dashboard and a new observation may refer to different times and sources.',
      'Fictional excavation case: the dashboard reports the earlier review as complete, the paper summary repeats that same review, and a new field entry reports changed ground conditions. Which finding best supports the next authorized assessment?',
      ['Treat the dashboard and paper summary as one historical source, retain the new condition observation, and reopen the affected entry decision.','Treat the two complete records as independent confirmation that the new observation is irrelevant.','Declare a specific ground-failure cause from the new entry before any assessment.'],0,
      'The two historical records repeat the same review and do not supersede later changed-condition evidence. Reopen the affected decision, preserve the observed symptom and avoid an unsupported diagnosis.',
      'The dashboard and paper summary cite the same inspection reference; the field entry is newer.')
  ]
};

export const TECHNICAL_TRACKS = Object.freeze(Object.fromEntries(
  Object.entries(BASE_TECHNICAL_TRACKS).map(([id, base]) =>
    [id, track(base.name, base.description, [...base.steps, ...ADVANCED_TECHNICAL_STEPS[id]])])
));
