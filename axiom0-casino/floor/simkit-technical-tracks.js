// Blueback University • original educational decision labs, not operational checklists.
// All observations and outcomes are fictional. Escalation goes to qualified personnel.
import { FLIGHT_STEPS } from './simkit-aviation.js';

const S = (id, name, lesson, question, choices, answer, evidence) =>
  Object.freeze({ id, name, lesson, question, choices: Object.freeze(choices), answer, ...(evidence ? {evidence} : {}) });
const track = (name, description, steps) => Object.freeze({ name, description, steps: Object.freeze(steps) });

export const TECHNICAL_TRACKS = Object.freeze({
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
