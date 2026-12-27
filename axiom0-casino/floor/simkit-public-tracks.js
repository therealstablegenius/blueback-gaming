// Public academic tracks only; restricted adult tracks are not included in public build.
export const TECHNICAL_TRACKS = {
  "aircraft-engine": {
    "name": "Aircraft Engine Maintenance Lab",
    "description": "Compare fictional piston and turbofan inspection records. Practice discrepancy recognition, documentation and referral; no maintenance authorization or airworthiness release.",
    "steps": [
      {
        "id": "isolation",
        "name": "Energy-state briefing",
        "lesson": "An inspection record is not proof of isolation. Trained personnel must establish and verify the equipment-specific safe condition.",
        "question": "The trainer depicts a piston engine with an incomplete ignition-isolation record. What do you record?",
        "choices": [
          "Hold the inspection pending qualified verification.",
          "Assume the ignition is isolated because the display is dark.",
          "Treat the prior shift’s initials as current verification."
        ],
        "answer": 0,
        "evidence": "The engine status board says “verification pending.”"
      },
      {
        "id": "configuration",
        "name": "Maintenance configuration",
        "lesson": "Different engine designs have different components and maintenance references.",
        "question": "The station changes from a piston engine to a turbofan, but the displayed checklist still describes the piston model.",
        "choices": [
          "Reuse the checklist since both are aircraft engines.",
          "Mark the checklist inapplicable and request the correct controlled reference.",
          "Complete only the familiar items."
        ],
        "answer": 1,
        "evidence": "The simulated engine identity and reference revision do not match."
      },
      {
        "id": "fluid",
        "name": "Fluid discrepancy",
        "lesson": "Trends, conditions of measurement, and applicable limits matter; a simulated reading does not establish a real maintenance limit.",
        "question": "A fictional oil-level trend decreases on consecutive readings. The approved reference is unavailable.",
        "choices": [
          "Top off the simulated record and certify it.",
          "Disregard the trend as normal variation.",
          "Log the trend and request qualified evaluation against the correct reference."
        ],
        "answer": 2,
        "evidence": "No verified limit or cause is supplied in this case."
      },
      {
        "id": "visual",
        "name": "Visible damage and leaks",
        "lesson": "Document what is observed separately from a proposed diagnosis.",
        "question": "A simulated engine image displays a stain around a fitting. Which discrepancy entry is strongest?",
        "choices": [
          "Stain observed near fitting; source unconfirmed; follow-up requested.",
          "Failed seal proven.",
          "No discrepancy because the system otherwise looks clean."
        ],
        "answer": 0,
        "evidence": "The training image does not identify the fluid or leak source."
      },
      {
        "id": "closeout",
        "name": "Audit and handoff",
        "lesson": "A classroom completion score cannot release equipment to service.",
        "question": "Four inspection records have been reviewed, but the tool-accountability record is missing.",
        "choices": [
          "Close the work order because most tasks are complete.",
          "Preserve the unresolved item and hold the fictional release for authorized review.",
          "Delete the missing record from the list."
        ],
        "answer": 1,
        "evidence": "The inventory record remains unverified."
      },
      {
        "id": "adv-engine-record-trace",
        "name": "Advanced • Conflicting inspection provenance",
        "lesson": "Evaluate the scope and identity of evidence before drawing a conclusion; two reassuring records may concern different equipment.",
        "question": "Fictional case: the maintenance summary says a discrepancy is closed, the completion certificate names Engine B, and the current job is Engine A. The inspector reports the original visible symptom is still present. Which summary best supports review?",
        "choices": [
          "Reopen the discrepancy and flag the certificate identity mismatch; retain both records and the present observation.",
          "Classify Engine A as verified because the summary is marked closed; request a clerical correction.",
          "Diagnose the symptom as recurring damage because a certificate already exists."
        ],
        "answer": 0,
        "evidence": "The certificate refers to Engine B on its asset page; neither record confirms work on Engine A.",
        "advanced": true,
        "explanation": "A closure summary does not outweigh inconsistent asset identity and a continuing observation. Preserve every record, distinguish the symptom from a diagnosis, and keep the fictional release on hold for authorized evaluation."
      },
      {
        "id": "adv-engine-corroboration",
        "name": "Advanced • Correlated readings and an independent check",
        "lesson": "Several dashboard indicators can look like independent corroboration even when they use a shared data source.",
        "question": "Fictional case: an engine trend display and a generated maintenance report show the same normal status. A separate inspection entry reports an unexplained fluid trace. Which next review is strongest?",
        "choices": [
          "Accept the two normal records as a majority and leave the visual finding as a low-priority note.",
          "Treat all three reports as independent and classify the suspected fluid trace as a verified system fault.",
          "Check whether the normal reports share a source, retain the fluid observation as unconfirmed, and refer the discrepancy."
        ],
        "answer": 2,
        "evidence": "The report was generated directly from the trend display; the visual observation came from a separate source.",
        "advanced": true,
        "explanation": "Repeated outputs from one data source cannot establish independent agreement. The visual report also cannot establish a cause. The audit should distinguish those evidence types and leave the finding open."
      }
    ]
  },
  "helicopter": {
    "name": "Rotorcraft Safety & Decision Lab",
    "description": "Recognize rotorcraft training cues, checklist prerequisites and changing environmental conditions. This is not a flight model or an emergency procedure trainer.",
    "steps": [
      {
        "id": "brief",
        "name": "Flight exercise readiness",
        "lesson": "A simulated go/no-go decision considers aircraft status, people and environmental conditions.",
        "question": "The fictional crew briefing lacks a confirmed training-area clearance.",
        "choices": [
          "Begin the exercise and fill in the paperwork later.",
          "Hold the exercise until the instructor verifies the area and briefing.",
          "Treat an empty visual scene as clearance."
        ],
        "answer": 1,
        "evidence": "Area clearance: unconfirmed."
      },
      {
        "id": "rotor",
        "name": "Rotor-area awareness",
        "lesson": "A rotor-area status indication alone does not establish that an area is safe to enter.",
        "question": "One observer labels the aircraft safe while rotor-energy status remains unknown.",
        "choices": [
          "Accept the observer’s label.",
          "Enter to obtain a closer visual check.",
          "Stay clear and ask qualified personnel to establish the safe condition."
        ],
        "answer": 2,
        "evidence": "Two training indicators disagree."
      },
      {
        "id": "controls",
        "name": "Control and instrument comprehension",
        "lesson": "In this simplified lab, controls and indicators illustrate relationships rather than aircraft-specific settings.",
        "question": "A trainee suggests using the game’s hover slider values as real aircraft settings.",
        "choices": [
          "Reject that transfer; use the aircraft-specific instruction from a qualified instructor.",
          "Copy the values because the display resembles a helicopter.",
          "Publish the values as a universal hover setting."
        ],
        "answer": 0,
        "evidence": "No rotorcraft type-specific performance model is provided."
      },
      {
        "id": "alert",
        "name": "Abnormal indication",
        "lesson": "A simulator can teach recognition and communication without prescribing an emergency maneuver.",
        "question": "During a virtual exercise, the rotor-speed indication becomes unreliable.",
        "choices": [
          "Ignore it and continue the scored maneuver.",
          "Call out uncertainty, stop the classroom exercise, and review approved procedures with the instructor.",
          "Assume a single mechanical cause."
        ],
        "answer": 1,
        "evidence": "The display is intermittent; no cause has been verified."
      },
      {
        "id": "debrief",
        "name": "Crew communication and debrief",
        "lesson": "Capture observations, decisions, and uncertainty without turning a lab score into a flight qualification.",
        "question": "The final telemetry contains an unresolved crew communication conflict.",
        "choices": [
          "Remove it to maintain a perfect score.",
          "Declare the crew flight-ready on the score alone.",
          "Retain the conflict, discuss the decision and identify an instructor-led follow-up."
        ],
        "answer": 2
      },
      {
        "id": "adv-rotor-brief-update",
        "name": "Advanced • Briefing superseded by a changed condition",
        "lesson": "A prior review establishes what was known then, not all conditions that may exist now.",
        "question": "Fictional case: the crew completed its exercise briefing, the weather status changes to unverified, and a second team member reports a new restriction in the training area. Which classroom status should the instructor see?",
        "choices": [
          "Keep the original exercise readiness because the first briefing was signed.",
          "Retain the original briefing but reopen readiness for the changed weather and area conditions.",
          "Record an equipment malfunction as the reason the exercise cannot begin."
        ],
        "answer": 1,
        "evidence": "The change entries are newer than the briefing and no later instructor review is recorded.",
        "advanced": true,
        "explanation": "The signed briefing remains part of the history. The changed environment requires a new readiness assessment; neither report establishes an equipment malfunction."
      },
      {
        "id": "adv-rotor-debrief-quality",
        "name": "Advanced • Disagreement in the crew record",
        "lesson": "An after-action account is strongest when it describes uncertainty and conflicting observations rather than forcing consensus.",
        "question": "Fictional case: the instructor’s observation says the trainee recognized an alert; the trainee recalls a different alert; the recorded indicator was intermittent. What is the most useful debrief entry?",
        "choices": [
          "Record the two accounts separately, include the intermittent indication, and identify a targeted instructor-led follow-up.",
          "Select the instructor’s account as the sole record and mark recognition complete.",
          "Combine both alerts into a single confirmed diagnosis to simplify the training record."
        ],
        "answer": 0,
        "evidence": "The replay confirms intermittent indications but cannot confirm which one was observed by the trainee.",
        "advanced": true,
        "explanation": "These sources support a finding of uncertain recognition, not a verified diagnosis or a definite pass. A targeted review makes the discrepancy useful for future learning."
      }
    ]
  },
  "airplane-preflight": {
    "name": "Airplane Preflight Academy",
    "description": "Existing generic high-wing aircraft learning stations, reused for the university decision curriculum. No aircraft-specific POH, practical sign-off or flight release.",
    "steps": [
      {
        "id": "documents",
        "name": "Documents and aircraft status",
        "pos": [
          0,
          2.1,
          0.5
        ],
        "lesson": "Review the aircraft-specific approved checklist, required documents, maintenance status, and limitations. Resolve discrepancies before a real flight.",
        "question": "Required aircraft inspection status cannot be confirmed.",
        "choices": [
          "Hold and verify status with a qualified instructor.",
          "Assume it is current."
        ],
        "answer": 0
      },
      {
        "id": "cockpit",
        "name": "Cockpit and controls",
        "pos": [
          -0.65,
          1.6,
          0.7
        ],
        "lesson": "Learn the location of controls, instruments, and restraints. A qualified instructor must verify safe operation and aircraft-specific procedures.",
        "question": "A control binds when checked.",
        "choices": [
          "Continue because the engine is off.",
          "Hold and have the discrepancy resolved."
        ],
        "answer": 1
      },
      {
        "id": "tail",
        "name": "Empennage and trim",
        "pos": [
          0,
          2.2,
          -4.3
        ],
        "lesson": "Inspect the tail, control surfaces, visible hinges and attachment points. Damage or restricted motion requires review.",
        "question": "A visible control hinge is damaged.",
        "choices": [
          "Hold and report the damage.",
          "Proceed to taxi."
        ],
        "answer": 0
      },
      {
        "id": "right-wing",
        "name": "Right wing and control surfaces",
        "pos": [
          4,
          2.3,
          0.4
        ],
        "lesson": "Inspect the wing, attachments, control surfaces and lighting, and assess the fuel-system items using the actual checklist.",
        "question": "A control surface is obstructed.",
        "choices": [
          "Ignore it if the weather is calm.",
          "Hold and resolve the obstruction."
        ],
        "answer": 1
      },
      {
        "id": "right-gear",
        "name": "Right landing gear",
        "pos": [
          1.3,
          0.42,
          0.1
        ],
        "lesson": "Observe the condition of the tire, gear and visible brake equipment.",
        "question": "A tire shows significant visible damage.",
        "choices": [
          "Hold and have the tire inspected.",
          "Proceed if the aircraft can roll."
        ],
        "answer": 0
      },
      {
        "id": "nose",
        "name": "Propeller and cowling",
        "pos": [
          0,
          1.25,
          3.8
        ],
        "lesson": "Treat the propeller area as hazardous. Inspect safely with an instructor and the actual checklist; do not rotate the propeller.",
        "question": "The propeller has suspected damage.",
        "choices": [
          "Touch and rotate it to test.",
          "Stay clear, hold and report the damage."
        ],
        "answer": 1
      },
      {
        "id": "left-wing",
        "name": "Left wing and air-data system",
        "pos": [
          -4,
          2.3,
          0.4
        ],
        "lesson": "Inspect the left wing, accessible surfaces, vents and air-data openings. Verify the correct fuel and contamination checks using the aircraft checklist.",
        "question": "An air-data opening is still obstructed.",
        "choices": [
          "Hold; resolve the discrepancy before flight.",
          "Trust the digital speed readout."
        ],
        "answer": 0
      },
      {
        "id": "left-gear",
        "name": "Left and nose gear",
        "pos": [
          -1.3,
          0.44,
          0.1
        ],
        "lesson": "Inspect the remaining gear, tires and visible attachments according to the specific aircraft checklist.",
        "question": "A gear attachment appears damaged.",
        "choices": [
          "Release the aircraft if the ramp is level.",
          "Hold and request qualified inspection."
        ],
        "answer": 1
      },
      {
        "id": "environment",
        "name": "Weather, load and performance",
        "pos": [
          0,
          2,
          0
        ],
        "lesson": "Real flight requires aircraft-specific performance, weather, weight-and-balance, runway, airspace and instructor or pilot review.",
        "question": "The weather and loading data are missing.",
        "choices": [
          "Do not authorize real operation; obtain the data.",
          "Use the simulator values as real planning data."
        ],
        "answer": 0
      },
      {
        "id": "release",
        "name": "Pre-flight decision",
        "pos": [
          0,
          2,
          0.45
        ],
        "lesson": "A completed educational checklist is not a real flight release. Review all unresolved discrepancies before starting the virtual exercise.",
        "question": "A safety discrepancy remains unresolved.",
        "choices": [
          "Depart to see how it behaves.",
          "Hold and resolve it."
        ],
        "answer": 1
      },
      {
        "id": "adv-preflight-loading-record",
        "name": "Advanced • Loading record and changed assumptions",
        "lesson": "A planning document can become stale when its assumptions change; approval of a different configuration is not transferable.",
        "question": "Fictional high-wing case: the planning worksheet was reviewed before a baggage change. The virtual aircraft’s inspection status is otherwise clear. The updated loading worksheet is missing. What belongs in the exercise decision?",
        "choices": [
          "Retain a general go status because the walkaround is complete.",
          "Carry the original loading worksheet forward and characterize the baggage change as cosmetic.",
          "Retain the walkaround result, reopen the loading decision, and refer missing aircraft-specific planning evidence for review."
        ],
        "answer": 2,
        "evidence": "The worksheet revision predates the baggage change, and the training log does not contain an updated review.",
        "advanced": true,
        "explanation": "A valid walkaround result and a stale loading worksheet can coexist. Keep the completed inspection evidence, but hold the fictional readiness decision until the distinct planning requirement is reviewed."
      },
      {
        "id": "adv-preflight-ground-status",
        "name": "Advanced • Condition report versus a completed checklist",
        "lesson": "Checklist completion and unresolved condition reports concern different aspects of readiness.",
        "question": "Fictional case: all seven basic inspection areas were recorded as reviewed. A ramp observer subsequently reports suspected contamination on a surface; a current photograph is inconclusive. Which record is best?",
        "choices": [
          "Keep the completed checklist and add an open contamination discrepancy requiring qualified review before simulated release.",
          "Convert the report into a confirmed contamination diagnosis based on the inconclusive image.",
          "Keep the checklist pass unchanged and leave the observer’s report outside the readiness record."
        ],
        "answer": 0,
        "evidence": "The observer’s report is newer than the checklist; the image does not show the entire surface.",
        "advanced": true,
        "explanation": "Preserve the completed reviews without treating them as conclusive evidence about a later observation. Neither the report nor the image confirms a diagnosis; the unresolved observation still affects readiness."
      }
    ]
  },
  "tugboat": {
    "name": "Tugboat Harbor Decision Lab",
    "description": "Explore fictional berth, towing and current-related events through bridge-team communication and risk recognition. Not a vessel-handling authorization.",
    "steps": [
      {
        "id": "brief",
        "name": "Bridge and deck readiness",
        "lesson": "A maneuvering exercise needs a shared understanding of the scenario among bridge and deck roles.",
        "question": "The fictional deck team has not confirmed the briefing, but all propulsion indicators are available.",
        "choices": [
          "Use equipment readiness as proof of team readiness.",
          "Hold the maneuver pending team confirmation.",
          "Mark the deck team as ready to save time."
        ],
        "answer": 1
      },
      {
        "id": "tow",
        "name": "Towline status",
        "lesson": "Line condition and changing loads are safety-relevant; a teaching diagram does not provide actual line limits or operating procedures.",
        "question": "The fictional tension trace rises abruptly after a period of slack.",
        "choices": [
          "Escalate the abnormal trace, pause the lab and verify line status with the instructor.",
          "Assume the line is sound because the trace is now steady.",
          "Continue the exercise without recording the spike."
        ],
        "answer": 0,
        "evidence": "The line alarm is active and its cause is not confirmed."
      },
      {
        "id": "current",
        "name": "Environmental drift",
        "lesson": "A vessel may drift despite a neutral command; observation and plausible alternative explanations matter.",
        "question": "The tug moves across the fictional channel with neutral control indications.",
        "choices": [
          "Declare a propulsion failure without checking conditions.",
          "Treat the position data as irrelevant.",
          "Flag the drift; compare the simulated current, position and equipment indications."
        ],
        "answer": 2,
        "evidence": "The simulator reports a changed current field."
      },
      {
        "id": "berth",
        "name": "Berth approach and clearance",
        "lesson": "A fixed target marker is not a guarantee of available clearance.",
        "question": "The berth marker is green, but the fictional lookout reports an unexpected obstruction.",
        "choices": [
          "Hold the exercise and reconcile the two observations.",
          "Trust the green marker and proceed.",
          "Remove the lookout report from the log."
        ],
        "answer": 0
      },
      {
        "id": "lag",
        "name": "Equipment response anomaly",
        "lesson": "Delayed response can invalidate assumptions used to plan a maneuver.",
        "question": "Recorded response differs from the requested propulsion change.",
        "choices": [
          "Declare nominal behavior on the basis of the request.",
          "Stop the scenario, log the response discrepancy and request qualified assessment.",
          "Reclassify the fault as a communications typo."
        ],
        "answer": 1
      },
      {
        "id": "adv-tug-line-event",
        "name": "Advanced • Tow-event chronology",
        "lesson": "Temporally related records help define what happened, but not necessarily why.",
        "question": "Fictional tow exercise: the deck log reports an unexpected line movement, the bridge display records a brief load anomaly, and both later return to nominal. What is the strongest review record?",
        "choices": [
          "Close the event because the final readings are nominal.",
          "Retain the earlier anomaly and deck report, correlate their order, and leave the cause and line condition pending qualified review.",
          "Classify a confirmed line defect because both observations occurred in the same exercise."
        ],
        "answer": 1,
        "evidence": "The bridge anomaly and deck report share the same exercise event ID; no post-event review is recorded.",
        "advanced": true,
        "explanation": "The two observations warrant review even though the display recovered. Their timing may be informative, but does not prove a defect or establish current line condition; preserve uncertainty and hold the affected exercise."
      },
      {
        "id": "adv-tug-handoff-source",
        "name": "Advanced • Berth handoff with incomplete context",
        "lesson": "A coordination record must identify who observed a condition and whether their acknowledgment applies to the current plan.",
        "question": "Fictional berth case: the shore team acknowledges Plan A, the bridge has switched to Plan B, and the training display shows “ready.” Which communication review is most defensible?",
        "choices": [
          "Treat the shore acknowledgment as applicable to both plans.",
          "Replace Plan A in the archive with Plan B so the two teams appear aligned.",
          "Mark readiness unconfirmed for Plan B, retain both plan references, and seek shared confirmation."
        ],
        "answer": 2,
        "evidence": "The shore acknowledgment includes the Plan A identifier; no acknowledgment references Plan B.",
        "advanced": true,
        "explanation": "An acknowledgment must be tied to the plan it actually references. The display and older acknowledgment do not establish agreement on the changed plan."
      }
    ]
  },
  "maritime-duo": {
    "name": "Cruise & Cargo Bridge Academy",
    "description": "Compare fictional cruise-liner and cargo-carrier decision scenarios: windage, response lag, shared traffic, bridge handoff and draft uncertainty. No navigational or operational qualification.",
    "steps": [
      {
        "id": "handoff",
        "name": "Paired-vessel bridge handoff",
        "lesson": "Changing the active vessel must not silently overwrite the other vessel’s state or assumptions.",
        "question": "A trainee switches from cruise to cargo command. Which evidence should the training log retain?",
        "choices": [
          "Only the active vessel’s name.",
          "The command change, both vessels’ last known state and any unresolved issues.",
          "Only the new vessel’s speed."
        ],
        "answer": 1
      },
      {
        "id": "traffic",
        "name": "Traffic picture and relative movement",
        "lesson": "Present separation is not identical to predicted closest approach. Prediction requires credible relative movement data.",
        "question": "Two vessels are currently separated, but a traffic display lacks valid velocity data.",
        "choices": [
          "Declare a safe closest approach from range alone.",
          "Assume the vessels will pass safely if both maintain speed.",
          "Flag the incomplete traffic picture and require a verified prediction/review."
        ],
        "answer": 2,
        "evidence": "Speed and movement trend are unavailable."
      },
      {
        "id": "draft",
        "name": "Draft and under-keel clearance",
        "lesson": "A simplified model cannot substitute for verified vessel, water-depth and applicable clearance information.",
        "question": "The cargo exercise changes to a shallow-water scenario, but no verified depth record is present.",
        "choices": [
          "Hold the scenario decision and request the missing depth and vessel information.",
          "Reuse the cruise exercise’s draft assumptions.",
          "Approve passage because the simulated map shows water."
        ],
        "answer": 0
      },
      {
        "id": "wind",
        "name": "Cruise windage comparison",
        "lesson": "Vessels can respond differently to identical environmental conditions; assumptions should be tested, not generalized.",
        "question": "A fictional beam-wind change produces more lateral movement in the cruise profile than the cargo profile.",
        "choices": [
          "Discard the observation as impossible.",
          "Record the differing response and verify the model’s vessel-specific assumptions.",
          "Treat the observed motion as a real-world maneuver rule."
        ],
        "answer": 1,
        "evidence": "This training model uses different response coefficients."
      },
      {
        "id": "bridge",
        "name": "Communications and alignment",
        "lesson": "Acknowledgment of a message does not establish that all parties share the same plan.",
        "question": "The two fictional bridge teams each report acknowledgment, but specify different meeting plans.",
        "choices": [
          "Declare coordination complete.",
          "Proceed using the cruise team’s interpretation for both vessels.",
          "Pause the exercise and reconcile the discrepancy before recording agreement."
        ],
        "answer": 2
      },
      {
        "id": "fault",
        "name": "Steering discrepancy and evidence integrity",
        "lesson": "Equipment faults and changed conditions can invalidate previous checks.",
        "question": "The cargo simulator reports a steering-response discrepancy after its previous check passed.",
        "choices": [
          "Invalidate the affected fictional release decision; retain both records for review.",
          "Keep the earlier pass as the sole evidence.",
          "Remove the earlier check from the audit trail."
        ],
        "answer": 0
      },
      {
        "id": "adv-duo-source-conflict",
        "name": "Advanced • Shared traffic picture provenance",
        "lesson": "Independent corroboration matters in a shared traffic picture; a duplicated display is not another measurement.",
        "question": "Fictional passing exercise: the cruise and cargo displays show identical range trends. A lookout reports a different trend, and both electronic displays are connected to the same simulation feed. Which assessment is best?",
        "choices": [
          "Treat the two displays as one source, retain the lookout report as another observation, and hold the conflict decision pending verification.",
          "Treat the two displays as independent votes and remove the inconsistent report.",
          "Treat the lookout report as verified relative motion and declare both displays failed."
        ],
        "answer": 0,
        "evidence": "Both electronic displays reference feed ID SIM-R1; the lookout report is independently entered.",
        "advanced": true,
        "explanation": "Both displays may share an error, while the lookout report is not independently conclusive. The proper classroom outcome is an unresolved traffic picture and a documented review, not a declared navigation result."
      },
      {
        "id": "adv-duo-plan-scope",
        "name": "Advanced • Cargo draft and cruise berth plans",
        "lesson": "Do not transfer a valid decision or verification between different vessel roles or plan versions.",
        "question": "Fictional paired-vessel exercise: the cargo planning record has been reviewed; the cruise plan subsequently changes, and the acceptance record names only the cargo plan. Weather status also becomes unverified. What belongs in combined telemetry?",
        "choices": [
          "Mark both plans reviewed because the ships share a channel.",
          "Retain the reviewed cargo plan, explicitly identify the changed cruise plan and shared weather uncertainty, and hold the affected decisions.",
          "Remove the cargo review and mark both plan documents missing."
        ],
        "answer": 1,
        "evidence": "The acceptance record references cargo plan C-2 only; the cruise revision and weather update postdate that review.",
        "advanced": true,
        "explanation": "Existing evidence should not be discarded or generalized. The review scope and changed weather affect different elements of the paired decision; preserve them in one auditable record."
      }
    ]
  },
  "forklift": {
    "name": "Small & Large Lift Academy",
    "description": "Compare fictional electric and yard-lift cases: capacity-label evidence, pre-shift checks, pedestrian separation and fault reporting. No equipment certification or operating instruction.",
    "steps": [
      {
        "id": "pre-shift",
        "name": "Pre-shift status",
        "lesson": "Equipment should not be treated as ready solely because it responds to commands in a game.",
        "question": "The fictional inspection record shows an unresolved brake concern.",
        "choices": [
          "Hold the exercise for authorized assessment of the concern.",
          "Clear the concern because the virtual lift moves.",
          "Increase the load to test it."
        ],
        "answer": 0
      },
      {
        "id": "rating",
        "name": "Capacity and load evidence",
        "lesson": "Capacity depends on the identified equipment and applicable configuration information, not just its apparent size.",
        "question": "A smaller lift’s training label is absent; a larger lift’s label is present.",
        "choices": [
          "Use the larger lift’s capacity for either unit.",
          "Keep the smaller unit on hold until its applicable rating is verified.",
          "Estimate capacity visually."
        ],
        "answer": 1
      },
      {
        "id": "load",
        "name": "Load and visibility",
        "lesson": "A simulation’s load display may omit important real-world stability and visibility factors.",
        "question": "The load record says “mass unknown” and the scenario shows an obstructed view.",
        "choices": [
          "Use the displayed target weight as the actual weight.",
          "Continue because the route is short.",
          "Hold the fictional movement until load and route conditions are appropriately verified."
        ],
        "answer": 2
      },
      {
        "id": "pedestrian",
        "name": "Shared aisle conflict",
        "lesson": "An unclear pedestrian location is not a verified clear route.",
        "question": "A virtual pedestrian exits the camera view near an aisle crossing.",
        "choices": [
          "Pause the simulated movement pending clear status.",
          "Assume the person moved away.",
          "Treat a horn event as proof of visual clearance."
        ],
        "answer": 0
      },
      {
        "id": "hydraulic",
        "name": "Mast-height discrepancy",
        "lesson": "Convert unexpected equipment behavior into a discrepancy record, not an improvised repair.",
        "question": "The training mast slowly loses indicated height after a requested stop.",
        "choices": [
          "Modify the simulated maintenance record to match the command.",
          "Stop the lab and flag unexpected motion for qualified review.",
          "Continue because height remains above the floor."
        ],
        "answer": 1
      },
      {
        "id": "adv-lift-attachment-record",
        "name": "Advanced • Equipment identity and attachment scope",
        "lesson": "Capacity information only applies to the equipment and configuration it actually describes.",
        "question": "Fictional warehouse case: the equipment label is readable, but the virtual attachment was changed after the reviewed configuration record. A load manifest supplies weight but omits relevant configuration details. What is the strongest record?",
        "choices": [
          "Use the readable label alone to declare the fictional configuration acceptable.",
          "Use the load manifest to establish equipment compatibility because a weight is provided.",
          "Identify the configuration mismatch and incomplete load information; retain both documents and request authorized review before simulated movement."
        ],
        "answer": 2,
        "evidence": "The reviewed record names Attachment A; the current scenario names Attachment B and no updated assessment.",
        "advanced": true,
        "explanation": "The label and manifest supply partial information, but neither establishes the applicable configuration. The exercise should keep the affected movement decision open rather than assuming compatibility."
      },
      {
        "id": "adv-lift-aisle-communication",
        "name": "Advanced • Aisle control handoff",
        "lesson": "A route clearance record should be scoped to its actual time, area and reported conditions.",
        "question": "Fictional aisle case: a supervisor previously confirmed the walkway clear. A pedestrian observer now reports a possible person in the crossing, while a camera view is partly obscured. Which status is most appropriate?",
        "choices": [
          "Retain the earlier clearance but record current occupancy as unverified and pause the fictional crossing.",
          "Accept the supervisor confirmation because the image does not directly show a person.",
          "Log the pedestrian as a confirmed obstruction even though the location is unverified."
        ],
        "answer": 0,
        "evidence": "The observer’s entry is later than the clearance and the camera does not show the full crossing.",
        "advanced": true,
        "explanation": "The earlier clearance is historical; the later observer report and incomplete view prevent confirmation of current clearance. Avoid declaring either a clear crossing or a confirmed location."
      }
    ]
  },
  "wind-turbine": {
    "name": "Wind Turbine Energy-Isolation Lab",
    "description": "Fictional turbine maintenance gates, including conflicting isolation status, weather, rotor state and closeout. Not an isolation, access or rescue procedure.",
    "steps": [
      {
        "id": "weather",
        "name": "Access conditions",
        "lesson": "Weather requirements depend on the facility, equipment and controlled work plan.",
        "question": "The simulated site briefing has no confirmed access-weather limit.",
        "choices": [
          "Use the game’s wind number as the universal access threshold.",
          "Hold access pending the authorized site criteria and assessment.",
          "Proceed because the turbine is stopped."
        ],
        "answer": 1
      },
      {
        "id": "isolation",
        "name": "Isolation-verification conflict",
        "lesson": "A label alone does not demonstrate that hazardous energy has been controlled.",
        "question": "The fictional isolator is labeled “isolated,” but a second indicator reports residual energy.",
        "choices": [
          "Delete the second reading as an anomaly.",
          "Certify isolation using the label.",
          "Treat the discrepancy as unresolved and refer it to authorized personnel."
        ],
        "answer": 2
      },
      {
        "id": "rotor",
        "name": "Mechanical status",
        "lesson": "A rotor-motion indication and a mechanical-security record are distinct kinds of evidence.",
        "question": "The rotor shows zero speed, with no confirmed mechanical-security status.",
        "choices": [
          "Hold the associated work decision until qualified verification.",
          "Record mechanical security as proven by zero indicated speed.",
          "Assume the rotor remains stationary indefinitely."
        ],
        "answer": 0
      },
      {
        "id": "inspection",
        "name": "Maintenance observation",
        "lesson": "A credible record separates an observed symptom from diagnosis.",
        "question": "The training image shows previously unrecorded residue near a component.",
        "choices": [
          "Record a component failure as established.",
          "Document the residue and uncertainty for qualified review.",
          "Erase the observation because no alarm is shown."
        ],
        "answer": 1
      },
      {
        "id": "closeout",
        "name": "Tool and personnel accountability",
        "lesson": "An unresolved accountability item cannot be erased by achieving a high classroom score.",
        "question": "The closeout record lacks one team member’s confirmation and one tool entry.",
        "choices": [
          "Authorize the virtual release because four checkpoints passed.",
          "Change the expected inventory to match.",
          "Hold the fictional release and document the missing confirmations."
        ],
        "answer": 2
      },
      {
        "id": "adv-turbine-scope-change",
        "name": "Advanced • Energy record scope after job change",
        "lesson": "A verified record has an explicit work scope and equipment identity; changes can introduce unresolved conditions.",
        "question": "Fictional site case: the initial work plan was reviewed, a different component is added, and the training isolation record lists only the original scope. A status display still says “safe.” Which update is strongest?",
        "choices": [
          "Hold the additional work scope, preserve the original review, and request authorized confirmation of the revised plan.",
          "Extend the original work verification to all nearby components based on the same display.",
          "Discard the original record and declare the entire site unsafe without further review."
        ],
        "answer": 0,
        "evidence": "The revised task list contains a new component; the isolation record has not been amended.",
        "advanced": true,
        "explanation": "The original record retains its value for the scope it describes. The added scope is not covered by that evidence, and the display alone does not establish adequacy. Refer the changed scope."
      },
      {
        "id": "adv-turbine-accountability",
        "name": "Advanced • Partial closeout evidence",
        "lesson": "Closeout records must distinguish completed checks from missing or conflicting confirmations.",
        "question": "Fictional case: electronic inventory says every tool is accounted for, the field log contains an unresolved missing-tool entry, and one crew member’s closeout confirmation is absent. Which debrief best represents the evidence?",
        "choices": [
          "Use electronic inventory as definitive and mark all personnel accounted for.",
          "Record the conflicting inventory and missing personnel confirmation separately; hold the affected fictional release for reconciliation.",
          "Declare the missing tool confirmed lost and the crew member confirmed absent."
        ],
        "answer": 1,
        "evidence": "The electronic report derives from expected inventory, not a verified physical count; the personnel record is incomplete.",
        "advanced": true,
        "explanation": "Disagreeing inventory reports and missing confirmation are distinct unresolved issues, not proven loss or absence. Reconciliation by authorized personnel is necessary before a fictional release."
      }
    ]
  },
  "blacksmith": {
    "name": "Decorative Metalwork Heat & Safety Lab",
    "description": "Original nonweapon projects only: decorative scroll, plant marker and practice coupon. Recognize heat-color uncertainty, stock identity, PPE records and shop hazards; not a real forging or heat-treatment specification.",
    "steps": [
      {
        "id": "stock",
        "name": "Stock identity",
        "lesson": "Unknown metal treatments or coatings require qualified identification before hot work.",
        "question": "A practice metal coupon has no documented material or coating identity.",
        "choices": [
          "Heat it briefly to see how it reacts.",
          "Set it aside for qualified material and coating verification.",
          "Assume its surface color establishes its composition."
        ],
        "answer": 1
      },
      {
        "id": "ppe",
        "name": "Personal-protection plan",
        "lesson": "Protective equipment should be assessed for the task with a qualified shop instructor; a generic game checklist is not a specification.",
        "question": "The learner’s fictional shop briefing omits eye and hearing protection verification.",
        "choices": [
          "Pause the exercise for an instructor-led protection review.",
          "Start because the metal is currently dark.",
          "Substitute a prior session’s pass."
        ],
        "answer": 0
      },
      {
        "id": "heat",
        "name": "Heat-color interpretation",
        "lesson": "Visible color is an unreliable stand-alone indication of touch safety or a suitable working condition.",
        "question": "A previously heated decorative sample is no longer glowing. Its cooling status is unverified.",
        "choices": [
          "Treat the dark appearance as proof it is safe to touch.",
          "Measure touch safety by how long another sample took to cool.",
          "Keep it treated as potentially hot and ask the instructor to verify its safe condition."
        ],
        "answer": 2
      },
      {
        "id": "fit",
        "name": "Tool suitability",
        "lesson": "A tool may look appropriate without being verified for the stock or task.",
        "question": "The fictional grip tool does not fit the practice coupon securely.",
        "choices": [
          "Hold the exercise and have the instructor verify suitable equipment.",
          "Compensate by increasing force.",
          "Continue since the coupon is small."
        ],
        "answer": 0
      },
      {
        "id": "finish",
        "name": "Decorative project accountability",
        "lesson": "In this lab, progress is a training metric, not a heat-treatment result or permission to handle a hot object.",
        "question": "The scroll exercise reaches its target shape, but the cooling and handling record remains unverified.",
        "choices": [
          "Mark it ready because the shape is complete.",
          "Log the completed shape separately; keep handling status unresolved.",
          "Erase the earlier heat alert to finalize the project."
        ],
        "answer": 1
      },
      {
        "id": "adv-forge-provenance",
        "name": "Advanced • Mixed decorative sample provenance",
        "lesson": "Appearance, intended project and a stock label may all describe the object without establishing its material or surface treatment.",
        "question": "Fictional decorative-metalwork case: a plant-marker sample resembles known stock, its tray label identifies a different batch, and a coating check is not recorded. What is the strongest shop decision?",
        "choices": [
          "Use the visually matching reference sample as proof of the new sample’s identity.",
          "Keep the sample on hold, document the batch mismatch and incomplete coating record, and refer it for instructor verification.",
          "Classify the material as the labeled batch and leave the coating question for after the exercise."
        ],
        "answer": 1,
        "evidence": "The tray label predates a sample transfer, and no verified record connects the sample to the known batch.",
        "advanced": true,
        "explanation": "Visual similarity and a contradictory label cannot establish identity, and the missing coating review leaves a separate question. Preserve those uncertainties; do not substitute a game score for qualified verification."
      },
      {
        "id": "adv-forge-completion-status",
        "name": "Advanced • Shape progress versus handling status",
        "lesson": "An achievement metric and a safety status are separate claims requiring different evidence.",
        "question": "Fictional decorative scroll case: the shape target is met, the trainer display shows no visible glow, and the cooling/handling record is missing. The learner wants to close the lesson. What can be recorded responsibly?",
        "choices": [
          "Record the shape target as met while keeping handling status unresolved and requesting instructor review.",
          "Record both shape and handling status complete because no glow is visible.",
          "Mark the entire project incomplete and remove evidence of the achieved shape."
        ],
        "answer": 0,
        "evidence": "The shape metric and heat display derive from separate toy-model variables; neither is a verified physical measurement.",
        "advanced": true,
        "explanation": "The lesson can recognize the shape achievement without implying safe handling. Keep the unresolved condition visible and require appropriate review; color alone is not sufficient evidence."
      }
    ]
  },
  "construction": {
    "name": "Construction Site Safety Academy",
    "description": "Fictional steel-frame, excavation and roof-deck cases. Inspect hazard reports, eligibility and safe decision gates without substituting for qualified site assessment.",
    "steps": [
      {
        "id": "brief",
        "name": "Site orientation and PPE",
        "lesson": "Task-specific protective equipment and access requirements belong in the site’s approved safety plan.",
        "question": "The virtual site roster indicates orientation complete, but the learner’s PPE verification is absent.",
        "choices": [
          "Permit entry based on roster completion.",
          "Copy another worker’s verification.",
          "Hold the fictional access decision pending appropriate review."
        ],
        "answer": 2
      },
      {
        "id": "energy",
        "name": "Unverified energy-control record",
        "lesson": "An identifier mismatch on isolation documentation is an unresolved discrepancy.",
        "question": "A training maintenance panel’s asset identifier differs from the identifier on its isolation record.",
        "choices": [
          "Flag the mismatch and seek authorized verification before work.",
          "Use the identifier that appears more recent.",
          "Approve based on the presence of a tag."
        ],
        "answer": 0
      },
      {
        "id": "rigging",
        "name": "Suspended-load exclusion",
        "lesson": "An expected work-zone boundary is not verified if occupancy is uncertain.",
        "question": "The fictional crane plan shows an exclusion area, but a worker is shown within it.",
        "choices": [
          "Assume the worker will move out in time.",
          "Hold the simulated lift and confirm an appropriate safe state with the supervisor.",
          "Record the area as clear from the plan alone."
        ],
        "answer": 1
      },
      {
        "id": "excavation",
        "name": "Excavation changed conditions",
        "lesson": "An earlier inspection record may no longer reflect changed site conditions.",
        "question": "A fictional excavation develops visible changed ground conditions after its earlier review.",
        "choices": [
          "Continue using the previous inspection as sufficient.",
          "Approve entry after a quick game-camera sweep.",
          "Restrict the simulated entry decision and obtain qualified reassessment."
        ],
        "answer": 2
      },
      {
        "id": "edge",
        "name": "Fall-protection discrepancy",
        "lesson": "A rendered barrier in a game is not proof of adequate site fall protection.",
        "question": "The roof scenario displays an incomplete perimeter-protection record at an identified edge.",
        "choices": [
          "Hold the associated task and request a qualified protection assessment.",
          "Use the drawing’s intended barrier as proof.",
          "Permit the task if the worker intends to stay back."
        ],
        "answer": 0
      },
      {
        "id": "handoff",
        "name": "Hazard closeout",
        "lesson": "A good handoff preserves unresolved issues and distinguishes observations from certifications.",
        "question": "The outgoing shift has three closed findings and one unverified repair.",
        "choices": [
          "Report all four as resolved.",
          "Report the three closures and carry the unverified finding forward.",
          "Exclude the unverified issue from the exported audit."
        ],
        "answer": 1
      },
      {
        "id": "adv-site-plan-revision",
        "name": "Advanced • Shared site-plan change",
        "lesson": "A shared site decision can depend on plan version, occupancy and the responsibilities of multiple teams.",
        "question": "Fictional steel-frame site: a reviewed exclusion-zone plan has been revised, the equipment team acknowledges the new plan, but the worker briefing roster cites the earlier revision. The visual occupancy report is incomplete. What should the supervisor’s exercise dashboard indicate?",
        "choices": [
          "Record the newer equipment acknowledgment as sufficient for all teams.",
          "Declare workers absent based on the incomplete visual report.",
          "Retain the version-specific acknowledgments, mark occupancy and coordination unverified, and hold the affected fictional task."
        ],
        "answer": 2,
        "evidence": "The roster references Revision 2; the equipment acknowledgment references Revision 3. The current area report has not been confirmed.",
        "advanced": true,
        "explanation": "An updated plan acknowledgment from one group does not establish that every group shares that plan or that occupancy is clear. The preserved records identify the exact coordination gaps."
      },
      {
        "id": "adv-site-excavation-handoff",
        "name": "Advanced • Independent evidence in changed site conditions",
        "lesson": "An earlier inspection, a downstream dashboard and a new observation may refer to different times and sources.",
        "question": "Fictional excavation case: the dashboard reports the earlier review as complete, the paper summary repeats that same review, and a new field entry reports changed ground conditions. Which finding best supports the next authorized assessment?",
        "choices": [
          "Treat the dashboard and paper summary as one historical source, retain the new condition observation, and reopen the affected entry decision.",
          "Treat the two complete records as independent confirmation that the new observation is irrelevant.",
          "Declare a specific ground-failure cause from the new entry before any assessment."
        ],
        "answer": 0,
        "evidence": "The dashboard and paper summary cite the same inspection reference; the field entry is newer.",
        "advanced": true,
        "explanation": "The two historical records repeat the same review and do not supersede later changed-condition evidence. Reopen the affected decision, preserve the observed symptom and avoid an unsupported diagnosis."
      }
    ]
  }
};
export const HUMAN_TRACKS = {
  "zoo": {
    "name": "Zoo Enclosure & Biosecurity",
    "description": "Fictional animal-care site: barrier accountability, coordinated entry, biosecurity, and welfare reporting.",
    "steps": [
      {
        "id": "zoo-barrier",
        "name": "Barrier discrepancy",
        "lesson": "A reported barrier discrepancy requires a hold and review under the facility’s qualified staff procedures.",
        "question": "The fictional shift log flags an enclosure access barrier as unverified. Another task is waiting inside.",
        "choices": [
          "Hold entry and notify authorized staff; resume only after the site’s clearance process.",
          "Enter because the previous shift usually leaves the barrier secured."
        ],
        "answer": 0
      },
      {
        "id": "zoo-bio",
        "name": "Biosecurity separation",
        "lesson": "Avoid unintended transfer between dirty and clean work areas; consult site-specific biosecurity rules.",
        "question": "A cleaning cart from the animal yard is about to be brought into the food preparation area.",
        "choices": [
          "Use the cart immediately because it looks clean.",
          "Hold the transfer and follow the site’s approved separation and sanitation process."
        ],
        "answer": 1
      },
      {
        "id": "zoo-welfare",
        "name": "Animal welfare observation",
        "lesson": "Record observable welfare concerns promptly without attempting unapproved veterinary interventions.",
        "question": "An animal has unusual behavior compared with its normal observation notes.",
        "choices": [
          "Report the objective observations to the qualified animal-care team and follow their directions.",
          "Withhold the observation until the next shift because the cause is uncertain."
        ],
        "answer": 0
      },
      {
        "id": "zoo-food",
        "name": "Diet traceability",
        "lesson": "Unidentified items should not be used when individual diet requirements and contamination controls are uncertain.",
        "question": "A food container has no label, and the assigned diet cannot be confirmed.",
        "choices": [
          "Use it because it resembles the usual diet.",
          "Hold the item, record the discrepancy, and seek authorized verification."
        ],
        "answer": 1
      },
      {
        "id": "zoo-advance1",
        "name": "Conflicting handover records",
        "lesson": "A current unresolved conflict in safety records cannot be overridden by familiarity or deadlines. Holding the task pending authorized reconciliation avoids creating false certainty.",
        "question": "The outgoing shift says an enclosure is ready for routine care. Its status record shows an incomplete clearance, but the scheduled task is overdue. What is the defensible decision?",
        "choices": [
          "Proceed because the outgoing shift has repeatedly been reliable.",
          "Mark the record complete and notify the incoming shift afterward.",
          "Keep the task on hold, report the conflicting records, and wait for authorized reconciliation."
        ],
        "answer": 2,
        "evidence": "The fictional facility’s digital status has a current timestamp; the outgoing shift’s note does not identify which clearance was checked."
      },
      {
        "id": "zoo-advance2",
        "name": "Welfare signal with incomplete cause",
        "lesson": "A change in behavior is evidence to document and communicate; it is not sufficient evidence of a particular medical cause. Report observations without omitting uncertainty or making unapproved interventions.",
        "question": "During a fictional observation round, one keeper reports reduced activity and another reports normal activity earlier. The change is unexplained. Which record best supports the animal-care team?",
        "choices": [
          "Record both observations with times and context, flag the difference, and consult the qualified team.",
          "Record normal activity only because it was observed earlier in the day.",
          "Label the animal as having a specific diagnosis based on reduced activity alone."
        ],
        "answer": 0,
        "evidence": "The two observations were taken at different times, and neither keeper has a confirmed explanation for the discrepancy."
      }
    ]
  },
  "corrections": {
    "name": "Corrections: Humane Accountability",
    "description": "A fictional institutional policy lab on dignity, welfare, records, and nonviolent de-escalation.",
    "steps": [
      {
        "id": "cor-count",
        "name": "Accountability discrepancy",
        "lesson": "Do not create or conceal an inaccurate accountability record. Follow approved reporting and reconciliation procedures.",
        "question": "A fictional roll-call record differs from the observed count.",
        "choices": [
          "Place the record on hold, report the discrepancy, and request approved reconciliation.",
          "Copy the expected number so the shift can close on time."
        ],
        "answer": 0
      },
      {
        "id": "cor-access",
        "name": "Access authorization",
        "lesson": "Access exceptions require authorized verification; a training simulator never grants real access.",
        "question": "A visitor’s authorization cannot be confirmed in the fictional access register.",
        "choices": [
          "Allow access based on a verbal assurance from an unfamiliar person.",
          "Hold access and request verification through the institution’s approved process."
        ],
        "answer": 1
      },
      {
        "id": "cor-distress",
        "name": "Responding to distress",
        "lesson": "Maintain dignity, avoid humiliation, and seek appropriate assistance rather than escalating a conflict.",
        "question": "A distressed resident is speaking loudly and asking for help, without threatening anyone.",
        "choices": [
          "Listen calmly, identify the immediate concern, and request appropriate support.",
          "Mock the resident or threaten punishment for expressing distress."
        ],
        "answer": 0
      },
      {
        "id": "cor-welfare",
        "name": "Welfare documentation",
        "lesson": "Use factual, respectful language and refer health concerns to appropriately qualified staff.",
        "question": "A resident reports a health concern during shift handover.",
        "choices": [
          "Dismiss it as a disciplinary issue without documenting the report.",
          "Document the report objectively and communicate it to the responsible qualified team."
        ],
        "answer": 1
      },
      {
        "id": "cor-tools",
        "name": "Inventory accountability",
        "lesson": "Record discrepancies and notify responsible staff; a completed checklist must not hide a missing item.",
        "question": "A shared equipment inventory does not reconcile at shift change.",
        "choices": [
          "Flag and report the mismatch under the approved procedure.",
          "Mark the inventory complete and leave it unreported."
        ],
        "answer": 0
      },
      {
        "id": "cor-advance1",
        "name": "Accessible communication",
        "lesson": "Apparent nonresponse may reflect a communication barrier rather than unwillingness. Seek appropriate accessible support, use respectful language, and avoid punitive conclusions based on incomplete evidence.",
        "question": "In a fictional institution, a resident repeatedly misses verbal directions. One colleague labels the behavior deliberate, but the resident gestures that they cannot hear clearly. No immediate threat is present. What is best?",
        "choices": [
          "Record repeated nonresponse as deliberate misconduct without further inquiry.",
          "Arrange appropriate accessible communication, document observable facts, and consult responsible staff.",
          "Stop communicating with the resident because the cause is uncertain."
        ],
        "answer": 1,
        "evidence": "The resident’s communication preferences have not yet been checked, and the facility has a procedure for arranging communication assistance."
      },
      {
        "id": "cor-advance2",
        "name": "Welfare report and privacy",
        "lesson": "Protect privacy while ensuring a welfare concern reaches the responsible personnel. A qualified, authorized handoff with objective observations is preferable to both silence and unnecessary disclosure.",
        "question": "A resident reports a sensitive welfare concern and asks that it not be discussed publicly. A colleague argues that the entire shift should hear the details for accountability. What is the best response?",
        "choices": [
          "Route the concern confidentially to the responsible qualified team, document only necessary facts, and follow applicable reporting duties.",
          "Share the details publicly with everyone because broad visibility equals accountability.",
          "Avoid recording or escalating the concern because the resident requested privacy."
        ],
        "answer": 0,
        "evidence": "The fictional policy has a confidential welfare referral channel and requires necessary, factual documentation; there is no need for public disclosure."
      }
    ]
  },
  "metacognition": {
    "name": "Metacognition: Evidence & Calibration",
    "description": "Four synthetic reasoning trials, with optional evidence probes and confidence reflection.",
    "steps": [
      {
        "id": "meta-base",
        "name": "Base-rate reasoning",
        "lesson": "A positive flag’s predictive value depends on prevalence, true-positive rate and false-positive rate. Here 190 true positives divided by 680 total positives is about 28%.",
        "question": "In a synthetic batch of 10,000 devices, 2% are defective. The flag detects 95% of defective devices and flags 5% of nondefective devices. Approximately what percentage of flagged devices are defective?",
        "choices": [
          "95%",
          "28%",
          "2%"
        ],
        "answer": 1,
        "evidence": "Among 200 defective devices, expect 190 flags. Among 9,800 nondefective devices, expect 490 flags. The denominator is all flagged devices."
      },
      {
        "id": "meta-sunk",
        "name": "Sunk-cost reset",
        "lesson": "Prior expenditure is not evidence that a failing plan will work; compare future alternatives.",
        "question": "Six hours went into a synthetic project, but a new controlled test shows its central assumption fails.",
        "choices": [
          "Reconsider the plan based on future costs, evidence, and alternatives.",
          "Continue only because abandoning six hours would feel wasteful."
        ],
        "answer": 0,
        "evidence": "The current implementation fails the same benchmark after three independent reruns; an alternative has not yet been benchmarked."
      },
      {
        "id": "meta-sample",
        "name": "Survivorship bias",
        "lesson": "Anecdotes without the denominator and failure cases cannot establish a reliable success probability.",
        "question": "Three successful teams report using the same shortcut. No failed teams were surveyed.",
        "choices": [
          "Adopt the shortcut as proven by three independent successes.",
          "Request the missing comparison population and assess failures before generalizing."
        ],
        "answer": 1,
        "evidence": "The survey invitation was distributed only to teams selected for a successful-project showcase."
      },
      {
        "id": "meta-uncertain",
        "name": "Calibrated uncertainty",
        "lesson": "State uncertainty when evidence is insufficient; map competing hypotheses and seek informative observations.",
        "question": "Two plausible explanations fit the available evidence and the relevant logs are missing.",
        "choices": [
          "State both hypotheses and identify evidence needed to distinguish them.",
          "Choose the more familiar explanation and report near certainty."
        ],
        "answer": 0,
        "evidence": "Both explanations predict the observed outcome; a currently unavailable observation would separate them."
      },
      {
        "id": "meta-advance1",
        "name": "Evidence value vs. decision cost",
        "lesson": "For this synthetic problem, acting without a test has expected cost 20 times 0.20 = 4 points. The perfect test costs 2 points and avoids that error, so testing minimizes expected cost. More evidence is not always valuable; its value depends on whether it changes decisions and what it costs.",
        "question": "A synthetic exercise offers an immediate decision with a 20% chance of a 20-point loss and no other cost. A perfect optional test costs 2 points and eliminates that loss. Which choice minimizes expected point loss?",
        "choices": [
          "Act immediately because the error probability is below 50%.",
          "Buy the test because its 2-point cost is less than the expected 4-point loss without it.",
          "The options are equal because the test has a cost."
        ],
        "answer": 1,
        "evidence": "Expected loss without testing equals probability multiplied by loss: 0.20 × 20. The problem explicitly assumes the test is perfect and has no other costs."
      },
      {
        "id": "meta-advance2",
        "name": "Aggregation traps",
        "lesson": "The aggregate rates are affected by the different case mixes. Within both easy and hard cases, A is 10 percentage points better. Overall comparison alone cannot establish which method is better on equivalent workloads.",
        "question": "Synthetic Method A succeeds in 9/10 easy cases and 60/100 hard cases. Method B succeeds in 80/100 easy cases and 5/10 hard cases. B has the higher aggregate success rate. What conclusion is supported?",
        "choices": [
          "A performs better within both case types, but mixed aggregate rates reflect different workload composition.",
          "B is unconditionally superior because its aggregate rate is higher.",
          "There is no evidence for either method because the aggregate and subgroup rates differ."
        ],
        "answer": 0,
        "evidence": "Easy: A 90%, B 80%. Hard: A 60%, B 50%. A overall is about 63%; B overall is about 77%. The two methods face differing proportions of hard cases."
      }
    ]
  },
  "metacognition_ops": {
    "name": "Metacognition: Operational Reasoning",
    "description": "Synthetic systems decisions with independent checks, evidence probes, and competing hypotheses.",
    "steps": [
      {
        "id": "ops-auto",
        "name": "Automation bias",
        "lesson": "A dashboard may cover a narrower condition than the reported issue; obtain independent evidence.",
        "question": "A fictional status page reports healthy service, but users report repeated failed tasks.",
        "choices": [
          "Close the issue because the dashboard is green.",
          "Investigate the reported failures and verify what the dashboard actually measures."
        ],
        "answer": 1,
        "evidence": "The dashboard measures only the front page response, not whether background tasks finish."
      },
      {
        "id": "ops-anchor",
        "name": "Anchoring",
        "lesson": "The first explanation is not inherently stronger. Test competing hypotheses and shared causes.",
        "question": "The first hypothesis is a faulty sensor. Later observations suggest several unrelated parts fail together.",
        "choices": [
          "Compare the predictions of the sensor and shared-cause hypotheses using relevant tests.",
          "Replace the first identified sensor immediately and ignore the rest."
        ],
        "answer": 0,
        "evidence": "In the synthetic logs, unrelated components report failures at the same moments."
      },
      {
        "id": "ops-streak",
        "name": "Complacency",
        "lesson": "Repeated success in one scenario does not measure robustness to other scenarios.",
        "question": "A fictional training benchmark has passed ten times with identical inputs.",
        "choices": [
          "Skip checks on the next unfamiliar scenario.",
          "Evaluate representative new conditions and preserve checks before drawing conclusions."
        ],
        "answer": 1,
        "evidence": "The ten runs used the same benign input distribution, with no injected anomalies."
      },
      {
        "id": "ops-confirm",
        "name": "Confirmation bias",
        "lesson": "Give adverse evidence weight, particularly when it challenges a favored plan.",
        "question": "One chart supports a planned release, but independent review finds an important verification step missing.",
        "choices": [
          "Review the missing test and reassess readiness before committing.",
          "Discard the review because it conflicts with the preferred release date."
        ],
        "answer": 0,
        "evidence": "The chart measures only performance; the review identifies a separate restoration test that has never been run."
      },
      {
        "id": "ops-advance1",
        "name": "Discriminating tests",
        "lesson": "An observation predicted by both hypotheses does not distinguish them. Prefer a safe controlled synthetic test whose outcomes differ under the competing explanations, and record what would change your conclusion.",
        "question": "A fictional service slowdown could be caused by the input adapter or the output queue. Both hypotheses predict an elevated overall response time. Which test gives the strongest new evidence?",
        "choices": [
          "Repeat the overall timing measurement without inspecting either component.",
          "Accept whichever hypothesis was offered by the more senior analyst.",
          "In a sandbox, measure each stage separately under the same replay inputs and compare predictions."
        ],
        "answer": 2,
        "evidence": "The classroom sandbox can reproduce inputs and measure stage-specific times without touching the live service."
      },
      {
        "id": "ops-advance2",
        "name": "Calibration after a small sample",
        "lesson": "A short sequence of correct forecasts does not prove that stated probabilities are well calibrated. Track confidence and outcomes across enough relevant trials, including failures, and compare like-for-like conditions.",
        "question": "A fictional analyst reported 90% confidence on three predictions; all three were right. Another analyst proposes raising the first analyst’s future confidence to 100%. What is defensible?",
        "choices": [
          "Treat the small streak as limited evidence and continue comparing probabilities with outcomes over representative trials.",
          "Raise all future confidence estimates to 100% because all three predictions succeeded.",
          "Conclude that the analyst’s previous 90% estimates were definitely wrong."
        ],
        "answer": 0,
        "evidence": "Under a calibrated 90% model, three independent successes have probability 0.9 × 0.9 × 0.9 = 72.9%; a three-success streak is not surprising."
      }
    ]
  }
};
