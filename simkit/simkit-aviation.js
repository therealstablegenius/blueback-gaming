// Original generic high-wing pre-flight learning scenarios, NOT a C172S POH.
const S=(id,name,pos,lesson,question,choices,answer=0)=>({id,name,pos,lesson,question,choices,answer});
export const FLIGHT_STEPS=Object.freeze([
 S('documents','Documents and aircraft status',[0,2.1,.5],'Review the aircraft-specific approved checklist, required documents, maintenance status, and limitations. Resolve discrepancies before a real flight.','Required aircraft inspection status cannot be confirmed.',['Hold and verify status with a qualified instructor.','Assume it is current.']),
 S('cockpit','Cockpit and controls',[-.65,1.6,.7],'Learn the location of controls, instruments, and restraints. A qualified instructor must verify safe operation and aircraft-specific procedures.','A control binds when checked.',['Continue because the engine is off.','Hold and have the discrepancy resolved.'],1),
 S('tail','Empennage and trim',[0,2.2,-4.3],'Inspect the tail, control surfaces, visible hinges and attachment points. Damage or restricted motion requires review.','A visible control hinge is damaged.',['Hold and report the damage.','Proceed to taxi.']),
 S('right-wing','Right wing and control surfaces',[4,2.3,.4],'Inspect the wing, attachments, control surfaces and lighting, and assess the fuel-system items using the actual checklist.','A control surface is obstructed.',['Ignore it if the weather is calm.','Hold and resolve the obstruction.'],1),
 S('right-gear','Right landing gear',[1.3,.42,.1],'Observe the condition of the tire, gear and visible brake equipment.','A tire shows significant visible damage.',['Hold and have the tire inspected.','Proceed if the aircraft can roll.']),
 S('nose','Propeller and cowling',[0,1.25,3.8],'Treat the propeller area as hazardous. Inspect safely with an instructor and the actual checklist; do not rotate the propeller.','The propeller has suspected damage.',['Touch and rotate it to test.','Stay clear, hold and report the damage.'],1),
 S('left-wing','Left wing and air-data system',[-4,2.3,.4],'Inspect the left wing, accessible surfaces, vents and air-data openings. Verify the correct fuel and contamination checks using the aircraft checklist.','An air-data opening is still obstructed.',['Hold; resolve the discrepancy before flight.','Trust the digital speed readout.']),
 S('left-gear','Left and nose gear',[-1.3,.44,.1],'Inspect the remaining gear, tires and visible attachments according to the specific aircraft checklist.','A gear attachment appears damaged.',['Release the aircraft if the ramp is level.','Hold and request qualified inspection.'],1),
 S('environment','Weather, load and performance',[0,2,0],'Real flight requires aircraft-specific performance, weather, weight-and-balance, runway, airspace and instructor or pilot review.','The weather and loading data are missing.',['Do not authorize real operation; obtain the data.','Use the simulator values as real planning data.']),
 S('release','Pre-flight decision',[0,2,.45],'A completed educational checklist is not a real flight release. Review all unresolved discrepancies before starting the virtual exercise.','A safety discrepancy remains unresolved.',['Depart to see how it behaves.','Hold and resolve it.'],1)
]);
export const ATC_STEPS=Object.freeze([
 S('identify','Identify the traffic',[0,0,0],'Use the scenario strips and tower view. Keep fictional callsigns distinct. This is a classroom traffic-management exercise, not real clearance phraseology.','BLUE 21 is on the runway and BLUE 34 is at the holding point. Which aircraft is occupying the runway?',['BLUE 21','BLUE 34']),
 S('occupied','Runway occupancy',[0,0,0],'The runway is a shared safety-critical resource. Verify occupancy before selecting a movement.','An arriving aircraft and the occupied runway conflict.',['Release the waiting aircraft.','Hold the waiting aircraft and resolve the conflict.'],1),
 S('crossing','Ground crossing conflict',[0,0,0],'Use the ground view to track crossing vehicles and aircraft; do not treat uncertain position information as clear.','Maintenance vehicle M1 has not confirmed it has cleared.',['Keep the crossing and movement on hold.','Assume the vehicle cleared.']),
 S('sequence','Arrival sequence',[0,0,0],'Plan a conflict-free simulated sequence with one runway resource. Do not use this scenario as actual separation minima.','BLUE 21 is clear; BLUE 34 is waiting and BLUE 56 is closest on the simulated approach.',['Release both at once.','Preserve the arrival sequence; wait until the runway is verified clear.'],1),
 S('uncertain','Uncertain traffic position',[0,0,0],'Uncertain or missing position reports require a safety hold and verification in this exercise.','BLUE 56 disappears from the simulated display.',['Do not authorize conflicting movement; verify the traffic state.','Mark it departed automatically.']),
 S('debrief','Debrief and coordination',[0,0,0],'Record decisions, conflicts and unresolved observations. A qualified controller/instructor must validate real-world procedures.','The simulated runway is clear and all aircraft are accounted for.',['Delete earlier conflicts from the log.','Record the clear status and keep the original log.'],1)
]);
export const ATC_FRAMES=[
 {runway:'Occupied',items:[['BLUE 21',0,0,'runway'],['BLUE 34',-24,-26,'holding'],['BLUE 56',0,-180,'approach']]},
 {runway:'Occupied',items:[['BLUE 21',0,24,'runway'],['BLUE 34',-24,-26,'holding'],['BLUE 56',0,-115,'approach']]},
 {runway:'Unverified',items:[['M1',12,0,'crossing'],['BLUE 34',-24,-26,'holding'],['BLUE 56',0,-95,'approach']]},
 {runway:'Clear / arrival inbound',items:[['BLUE 21',32,70,'clear'],['BLUE 34',-24,-26,'holding'],['BLUE 56',0,-68,'approach']]},
 {runway:'Unverified',items:[['BLUE 34',-24,-26,'holding'],['BLUE 56',0,-68,'position uncertain']]},
 {runway:'Clear',items:[['BLUE 21',32,70,'clear'],['BLUE 34',-24,-26,'holding'],['BLUE 56',28,48,'clear']]}
];
