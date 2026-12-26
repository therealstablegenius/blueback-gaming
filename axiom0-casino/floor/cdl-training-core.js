// Blueback University training only — original Class A tractor-semitrailer practice scenarios.
// Curriculum reference: Missouri CDL Manual sections 2.1, 5, 6 and 11M (Sept 2022 modernized test).
export const PRETRIP = Object.freeze([
  {
    "id": "overview",
    "name": "Arrival and previous report",
    "zone": "overview",
    "lesson": "Walk around the combination before moving. Look for a lean, new damage, pooling fluid, obstacles and people. Review the prior inspection report and confirm safety defects were addressed.",
    "question": "Fresh fluid is pooling below the tractor.",
    "choices": [
      "Report and resolve the leak before driving.",
      "Ignore it if the warning lights are off."
    ],
    "answer": 0
  },
  {
    "id": "secure",
    "name": "Secure the vehicle",
    "zone": "cab",
    "lesson": "Park at a suitable inspection area, select neutral, apply parking brakes, and use wheel chocks as appropriate. Face the vehicle and keep three points of contact when entering or leaving.",
    "question": "You need to leave the cab to inspect the tires.",
    "choices": [
      "Leave the transmission in gear and jump down.",
      "Secure the rig first and use three points of contact."
    ],
    "answer": 1
  },
  {
    "id": "air-gauge",
    "name": "Air brake: build pressure",
    "zone": "cab",
    "lesson": "On a secured, chocked air-brake combination, check that both gauges respond and that pressure builds to the vehicle's specified governor cutoff. For this training rig the example target is 125 psi.",
    "question": "The gauge fails to build to the specified cutoff.",
    "choices": [
      "Stop the inspection and have the fault addressed.",
      "Drive and see whether pressure improves."
    ],
    "answer": 0
  },
  {
    "id": "air-leak",
    "name": "Air brake: applied leakage",
    "zone": "cab",
    "lesson": "In this chocked simulation, engine off and electrical power on, release the parking and trailer supply controls as directed by the test procedure. Apply the service brake; after pressure settles, monitor for one minute. The Missouri Class A example limit is 4 psi in a minute for an air-braked combination. Follow actual equipment specifications.",
    "question": "The simulated applied pressure falls from 125 to 119 psi in one minute.",
    "choices": [
      "Pass because the pressure is still over 100 psi.",
      "Fail the check: 6 psi loss exceeds the 4 psi example limit."
    ],
    "answer": 1
  },
  {
    "id": "air-warning",
    "name": "Air brake: low-air warning",
    "zone": "cab",
    "lesson": "With power on and engine off in the secured practice vehicle, reduce air pressure by applying and releasing the service brake. Identify whether the low-air indicator activates before the specified threshold. Missouri's example is before 55 psi, or the manufacturer's specified value.",
    "question": "This rig's warning first activates at 40 psi instead of its specified threshold above 55 psi.",
    "choices": [
      "Mark the warning check as failed.",
      "Pass because a warning eventually sounded."
    ],
    "answer": 0
  },
  {
    "id": "air-emergency",
    "name": "Air brake: emergency activation",
    "zone": "cab",
    "lesson": "Continue the supervised, secured pressure-loss check. Observe whether the emergency controls activate in the manufacturer-specified range. The Missouri example is 20 to 45 psi, with the trailer control activating at the same time as, or before, the tractor. Designs differ.",
    "question": "The conventional valves on the training rig activate at 12 psi.",
    "choices": [
      "Pass because the valves did move.",
      "Fail the check and report it."
    ],
    "answer": 1
  },
  {
    "id": "park-brake",
    "name": "Parking and trailer holding brakes",
    "zone": "cab",
    "lesson": "After normal air pressure is restored, test the tractor and trailer parking brakes separately according to the vehicle instructions in an authorized safe test area. Verify each holds during a controlled gentle tug; never attempt on an uncontrolled public roadway.",
    "question": "The trailer moves when its holding brake is set in the supervised check.",
    "choices": [
      "Stop and report the defective holding brake.",
      "Use the tractor brake instead and depart."
    ],
    "answer": 0
  },
  {
    "id": "service-brake",
    "name": "Service brake response",
    "zone": "cab",
    "lesson": "In a controlled test area, with a qualified instructor, verify low-speed service braking. A properly operating system stops predictably without unusual pulling, delay or pedal response.",
    "question": "The vehicle pulls sharply to one side during the simulated brake check.",
    "choices": [
      "Steer against the pull and keep driving.",
      "Stop and arrange inspection or repair."
    ],
    "answer": 1
  },
  {
    "id": "dash",
    "name": "Dashboard indicators and gauges",
    "zone": "cab",
    "lesson": "Check instrument operation and warning indicators, including ABS, turn signals, flashers, high beam and DEF or DPF indications when fitted. Know what the vehicle's warning messages require.",
    "question": "The ABS warning remains on after its expected self-check.",
    "choices": [
      "Investigate and report the fault before operating.",
      "Cover the warning light."
    ],
    "answer": 0
  },
  {
    "id": "emergency",
    "name": "Emergency equipment",
    "zone": "cab",
    "lesson": "Locate required warning devices, a secured serviceable fire extinguisher and the fuse or circuit-breaker arrangement. Check accessibility and condition, not merely presence.",
    "question": "The fire extinguisher is loose and discharged.",
    "choices": [
      "Count it as present and proceed.",
      "Replace or service it and secure it before departure."
    ],
    "answer": 1
  },
  {
    "id": "visibility",
    "name": "Windshield, mirrors and monitoring",
    "zone": "cab",
    "lesson": "Check glass and the driver's view for damage or obstruction. Verify mirrors and installed camera systems are firmly attached, clean, adjusted and functional.",
    "question": "A damaged mirror cannot provide a safe view.",
    "choices": [
      "Correct or replace it before moving.",
      "Rely on a passenger to look."
    ],
    "answer": 0
  },
  {
    "id": "wipers",
    "name": "Wipers and washer",
    "zone": "cab",
    "lesson": "Operate the wipers and washers. Check blades, arms, secure attachment, fluid and effective clearing.",
    "question": "A blade detaches when operated.",
    "choices": [
      "Wait until rain begins.",
      "Correct the defect."
    ],
    "answer": 1
  },
  {
    "id": "heater",
    "name": "Heater and defroster",
    "zone": "cab",
    "lesson": "Confirm the heater and defroster can clear condensation and maintain visibility.",
    "question": "The defroster cannot clear the windshield.",
    "choices": [
      "Resolve the condition rather than drive blind.",
      "Open the door while moving."
    ],
    "answer": 0
  },
  {
    "id": "horn",
    "name": "Horn operation",
    "zone": "cab",
    "lesson": "Test the installed horn or horns where safe and permitted. Confirm the audible warning works from the normal seated driving position.",
    "question": "The horn does not sound.",
    "choices": [
      "Use the radio instead.",
      "Report and correct the failure."
    ],
    "answer": 1
  },
  {
    "id": "lights",
    "name": "External lamp operation",
    "zone": "front",
    "lesson": "Use a safe inspection procedure or helper to verify headlamps, high beams, signals, hazard flashers, clearance and marker lamps, tail and stop lamps and any required trailer lamps. Check lenses and correct colors.",
    "question": "A trailer brake lamp fails when brakes are applied.",
    "choices": [
      "Repair the failed light before the training departure.",
      "Assume other drivers will notice the tractor lights."
    ],
    "answer": 0
  },
  {
    "id": "fluids",
    "name": "Engine compartment: fluids and belts",
    "zone": "hood",
    "lesson": "With the vehicle secured and engine condition appropriate for the manufacturer's instructions, check oil, coolant, steering fluid when applicable, washer fluid, belts and accessible hoses. Never remove a hot pressurized cap.",
    "question": "A coolant hose is split and leaking.",
    "choices": [
      "Open the hot cap to see how much remains.",
      "Keep the vehicle out of service until checked and repaired."
    ],
    "answer": 1
  },
  {
    "id": "leaks",
    "name": "Engine compartment: fluid and air leaks",
    "zone": "hood",
    "lesson": "Inspect accessible engine and air-system areas for loose connections, wear, wet spots or audible escaping air. Do not crawl under the rig.",
    "question": "There is an active fuel leak.",
    "choices": [
      "Do not start or drive; report and secure the area.",
      "Wipe it off and depart."
    ],
    "answer": 0
  },
  {
    "id": "steering",
    "name": "Steering system",
    "zone": "steer",
    "lesson": "Identify the steering gear, mounts, hoses, links and visible joints. Look for damage, leakage, loose hardware and missing retainers.",
    "question": "A steering linkage fastener is missing.",
    "choices": [
      "Drive only on straight roads.",
      "Stop and get the fault repaired."
    ],
    "answer": 1
  },
  {
    "id": "steer-tire",
    "name": "Steering axle: tires",
    "zone": "steer",
    "lesson": "Check every steering tire with an appropriate pressure gauge. Examine tread, sidewall, stems and caps; look for cuts, bulges or exposed material and use the applicable tread standard.",
    "question": "A steer tire has a sidewall bulge.",
    "choices": [
      "Reject the tire and report the defect.",
      "Reduce its air pressure and use it."
    ],
    "answer": 0
  },
  {
    "id": "steer-wheel",
    "name": "Steering axle: rims, nuts and seals",
    "zone": "steer",
    "lesson": "Check rims for damage or improper repairs, fasteners for security and missing pieces, and hub seals for leaks. Look for rust or movement clues.",
    "question": "A wheel has a loose lug and visible movement marks.",
    "choices": [
      "Wait for the next service interval.",
      "Do not operate until corrected."
    ],
    "answer": 1
  },
  {
    "id": "steer-susp",
    "name": "Steering axle: suspension",
    "zone": "steer",
    "lesson": "Look at springs, mountings, airbags where fitted, U-bolts and shocks for cracks, displacement, damage or leaks.",
    "question": "A spring mount is broken.",
    "choices": [
      "Stop and report the suspension fault.",
      "Keep speed low and ignore it."
    ],
    "answer": 0
  },
  {
    "id": "steer-brakes",
    "name": "Steering axle: brake lines and friction area",
    "zone": "steer",
    "lesson": "Inspect accessible lines and hoses for rubbing, damage, leakage and secure routing. Look for oil, grease or other contamination on visible friction components and other visible brake defects.",
    "question": "Oil is contaminating a visible brake surface.",
    "choices": [
      "Wipe the outside only and drive.",
      "Arrange a qualified repair; do not depart."
    ],
    "answer": 1
  },
  {
    "id": "drive-tires",
    "name": "Drive axles: tires, duals and wheels",
    "zone": "drive",
    "lesson": "Repeat tire, rim, lug, hub and seal checks on both sides of both drive axles. Check dual spacing, matching tires and objects trapped between them.",
    "question": "Two dual tires are touching and one is damaged.",
    "choices": [
      "Resolve the tire problem before departure.",
      "Assume the second tire will carry the load."
    ],
    "answer": 0
  },
  {
    "id": "drive-susp",
    "name": "Drive axles: suspension and brakes",
    "zone": "drive",
    "lesson": "Repeat spring, airbag, shock, mount, hose and brake-contamination checks on both drive axles. Inspect visible components without going under the rig.",
    "question": "A rear airbag is damaged and leaking.",
    "choices": [
      "Add air repeatedly instead.",
      "Report and arrange repair."
    ],
    "answer": 1
  },
  {
    "id": "side",
    "name": "Tractor sides: lights, mirrors and steps",
    "zone": "side",
    "lesson": "Look along both sides for clean intact reflectors and lamp lenses, sound steps and handles, and secure mirror or monitoring equipment.",
    "question": "The cab entry step is loose.",
    "choices": [
      "Repair it before use.",
      "Jump to avoid using it."
    ],
    "answer": 0
  },
  {
    "id": "battery",
    "name": "Battery and electrical equipment",
    "zone": "side",
    "lesson": "Where visible or accessible, check batteries are held securely and cables are protected and tight; identify inaccessible components without unsafe access.",
    "question": "A battery tie-down is broken.",
    "choices": [
      "Use an improvised loose strap for the trip.",
      "Have the battery properly secured."
    ],
    "answer": 1
  },
  {
    "id": "tanks",
    "name": "Fuel and DEF tanks",
    "zone": "side",
    "lesson": "Inspect tanks, caps, mounts and connections for damage, leakage and security. Verify required fluids as appropriate.",
    "question": "A fuel tank strap is broken.",
    "choices": [
      "Do not drive until the tank is secured correctly.",
      "Assume the other strap is enough."
    ],
    "answer": 0
  },
  {
    "id": "frame",
    "name": "Frame and structure",
    "zone": "side",
    "lesson": "Inspect visible tractor and trailer frames, supports, crossmembers and attachments for cracks, damage or unauthorized repairs.",
    "question": "A structural crossmember is cracked.",
    "choices": [
      "Continue with a lighter load.",
      "Request qualified inspection before departure."
    ],
    "answer": 1
  },
  {
    "id": "lines",
    "name": "Combination: air and electrical connections",
    "zone": "couple",
    "lesson": "Check both tractor and trailer ends of air lines and electrical cord. Verify secure couplers, seals, routing, support, connection and absence of damage or leaks.",
    "question": "An air line is chafed through.",
    "choices": [
      "Replace or repair it before movement.",
      "Wrap it with paper and drive."
    ],
    "answer": 0
  },
  {
    "id": "plate",
    "name": "Combination: fifth wheel and mount",
    "zone": "couple",
    "lesson": "Identify the fifth-wheel plate, platform and mounting hardware. Check its condition, secure mounting, wear and lubrication requirements.",
    "question": "Mounting hardware is visibly loose.",
    "choices": [
      "Tighten by guess and drive.",
      "Keep the unit out of service pending repair."
    ],
    "answer": 1
  },
  {
    "id": "kingpin",
    "name": "Combination: kingpin, apron and contact",
    "zone": "couple",
    "lesson": "Examine the visible kingpin and apron relationship and look for an improper gap between the trailer apron and fifth wheel. Verify the coupling according to the manufacturer's instructions.",
    "question": "A visible gap suggests the trailer is not seated correctly.",
    "choices": [
      "Do not pull onto the road; resolve and recheck the coupling.",
      "Trust the trailer's weight to settle it."
    ],
    "answer": 0
  },
  {
    "id": "lock",
    "name": "Combination: locking jaws and safety devices",
    "zone": "couple",
    "lesson": "Verify the lock has engaged properly around the kingpin, the release handle and safety latch are secured, and any applicable slider locks and pins are engaged. Use authorized coupling verification procedures.",
    "question": "The locking jaws are not fully engaged.",
    "choices": [
      "Pull onto the road to force them closed.",
      "Do not move; recouple safely under qualified supervision and verify."
    ],
    "answer": 1
  },
  {
    "id": "landing",
    "name": "Trailer: landing gear and turning clearance",
    "zone": "landing",
    "lesson": "Inspect both supports and pads, fully raised gear, secure crank and mounting. Check the tractor can turn without striking the landing gear.",
    "question": "The landing gear is partly down.",
    "choices": [
      "Stop and resolve the condition before travel.",
      "Let the legs scrape until they rise."
    ],
    "answer": 0
  },
  {
    "id": "trailer-side",
    "name": "Trailer: sides, doors, reflective tape and cargo",
    "zone": "trailer",
    "lesson": "Inspect trailer body, structural condition, reflective material, side lamps and fasteners. Verify cargo is properly distributed and secured, doors and seals secure, and loading documents and route restrictions checked.",
    "question": "The cargo is not restrained and can shift.",
    "choices": [
      "Drive slowly and hope it stays in place.",
      "Correct cargo securement before travel."
    ],
    "answer": 1
  },
  {
    "id": "trailer-tires",
    "name": "Trailer axles: tires, wheels and duals",
    "zone": "trailer-axle",
    "lesson": "Repeat tire, dual spacing, rim, lug, hub and seal checks on every trailer axle and both sides. Look for damaged tires, loose wheels and foreign objects.",
    "question": "A trailer tire has exposed cord.",
    "choices": [
      "Remove the vehicle from use until corrected.",
      "Move it to the inside dual and depart."
    ],
    "answer": 0
  },
  {
    "id": "trailer-susp",
    "name": "Trailer axles: suspension and brakes",
    "zone": "trailer-axle",
    "lesson": "Repeat suspension, air hose, damage, leakage and brake-contamination checks for both trailer axles. Inspect visible mounts and attachments.",
    "question": "A brake hose is leaking air.",
    "choices": [
      "Increase the engine idle and depart.",
      "Stop and repair it before moving."
    ],
    "answer": 1
  },
  {
    "id": "rear",
    "name": "Trailer rear: doors, lamps and reflectors",
    "zone": "rear",
    "lesson": "Verify door latches, hinges, rear lamps, reflectors, conspicuity material and visible rear protection are sound and secured.",
    "question": "A trailer door latch is broken.",
    "choices": [
      "Secure and repair it before departure.",
      "Use the trailer weight to keep it closed."
    ],
    "answer": 0
  },
  {
    "id": "dispatch",
    "name": "Final review and release decision",
    "zone": "overview",
    "lesson": "Confirm no safety-critical defect remains, required paperwork and route checks are complete, doors and load secure, inspection tools removed and area clear before movement. This simulation does not authorize a real vehicle.",
    "question": "A safety-critical fault remains unresolved.",
    "choices": [
      "Depart because all other items passed.",
      "Do not release the rig; report the issue and arrange repair."
    ],
    "answer": 1
  }
]);
export const TRAINING_KEY = 'bb-school-cdl-v1';
export const CITY_URL = '/casino-floor/kc-3d.html?cdl=1';
export const HIGHWAY_URL = '/casino-floor/i70.html?cdl=1';
export const SCHOOL_URL = '/casino-floor/cdl-school.html';
export const CDL_EXIT = '4B';
export const ROUTES = Object.freeze([{id:'local',name:'Eastern KC approaches · mile 8.08',mile:8.08},{id:'independence',name:'Independence · mile 12.60',mile:12.60},{id:'blue-springs',name:'Blue Springs · mile 20.39',mile:20.39}]);
export function passed(answers) { return PRETRIP.every(s=>answers?.[s.id]===s.answer); }
export function score(answers) { return PRETRIP.filter(s=>answers?.[s.id]===s.answer).length; }
export function getSchoolProgress(storage) {
  try {const raw=JSON.parse(storage.getItem(TRAINING_KEY)||'null'); if(raw?.v!==1)return {}; const answers={}; for(const s of PRETRIP) if(raw.answers?.[s.id]===0||raw.answers?.[s.id]===1) answers[s.id]=raw.answers[s.id]; return {answers, highway:raw.highway===true, route:ROUTES.some(x=>x.id===raw.route)?raw.route:'local', city:raw.city===true};}
  catch{return {};}
}
export function writeSchoolProgress(storage, rec) {
  try { storage.setItem(TRAINING_KEY,JSON.stringify({v:1,answers:rec.answers||{},route:rec.route||'local',highway:rec.highway===true,city:rec.city===true})); return true; } catch{return false;}
}
export function trainingRoute(id){return ROUTES.find(r=>r.id===id)||ROUTES[0];}
export function allowExit({exit, speed, rightLane, collisions, offroadSeconds, speedSeconds}) {
  return exit===CDL_EXIT && Number.isFinite(speed) && speed<=2.24 && speed>=0 && rightLane===true && collisions===0 && offroadSeconds<0.5 && speedSeconds<0.5;
}
export const TRUCK_TRAINING = Object.freeze({name:'Blueback CDL tractor-trailer',kind:'semi',color:0x1b4778,accel:2.2,top:11.2,steer:0.36,wheelbase:6.5,brake:5.1,reverse:2.3,training:true});
export function rigCenters(p,length=21) {
  return [-0.42,-0.24,0,0.24,0.42].map(k=>({x:p.x+Math.sin(p.yaw)*length*k,z:p.z+Math.cos(p.yaw)*length*k}));
}

// A scenario instrument panel for the six cab brake checks. Each station starts with a
// secured virtual vehicle. Readings are intentionally scripted fault examples, NOT a brake model.
export const BRAKE_LABS=Object.freeze({
  'air-gauge':{initial:[70,70],actions:[['Secure and chock virtual rig',70,70,'Vehicle secured. Check the gauges.'],['Run compressor to simulated cutoff',95,94,'Pressure stalls below the example 125 psi cutoff.']]},
  'air-leak':{initial:[125,125],actions:[['Secure and chock virtual rig',125,125,'Vehicle secured.'],['Switch virtual engine off; power on',125,125,'Power on, engine off.'],['Release virtual parking and supply valves',125,125,'Brakes released in chocked simulation.'],['Apply and hold service brake; settle',125,125,'Settled. Start one-minute observation.'],['Observe simulated 60 seconds',119,119,'6 psi loss; compare to the example combination limit.']]},
  'air-warning':{initial:[125,125],actions:[['Secure virtual rig; engine off, power on',125,125,'Begin virtual check.'],['Pump simulated service brake',80,80,'No warning.'],['Continue pressure reduction',55,55,'No warning at example threshold.'],['Continue simulated check',40,40,'LOW AIR WARNING — late activation.']]},
  'air-emergency':{initial:[55,55],actions:[['Secure virtual rig and verify controls',55,55,'Controls pushed in for the virtual test.'],['Reduce pressure in virtual circuit',30,30,'Neither emergency control activates.'],['Continue simulated pressure loss',12,12,'Both emergency valves pop out — late activation.']]},
  'park-brake':{initial:[125,125],actions:[['Restore pressure in secured virtual test area',125,125,'Virtual normal pressure restored.'],['Test tractor parking brake',125,125,'Tractor holds.'],['Test trailer holding brake separately',125,125,'Trailer moves — holding brake fault.']]},
  'service-brake':{initial:[125,125],actions:[['Prepare controlled low-speed virtual test',125,125,'No public road; ready.'],['Apply virtual service brake',117,117,'Vehicle pulls sharply to one side.']]}
});
export function brakeState(id, index=0){
  const lab=BRAKE_LABS[id];if(!lab)return null;
  const n=Math.max(0,Math.min(lab.actions.length,Number.isInteger(index)?index:0)),last=lab.actions[n-1];
  return {index:n,done:n===lab.actions.length,primary:last?last[1]:lab.initial[0],secondary:last?last[2]:lab.initial[1],status:last?last[3]:'Review the secured simulation steps.',next:lab.actions[n]?.[0]||''};
}
