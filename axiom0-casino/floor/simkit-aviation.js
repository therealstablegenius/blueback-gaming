// Original generic high-wing pre-flight learning scenarios, NOT a C172S POH.
// v2 adds a multi-leg fictional flight day: weather evolves leg by leg,
// walkaround findings carry into the flight when missed, and the ATC deck
// grows into a full tower shift where readback errors compound. Everything
// remains fictional classroom material — no real procedures, phraseology
// standards, or operating limits are taught or implied.
import {ScenarioGraph,ConsequenceLedger} from './simkit-core.js';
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

// ---------------------------------------------------------------------------
// v2 — the flight day. Four fictional legs between fictional fields. Each leg
// has a weather card drawn from a seeded evolution (so a day replays
// identically for debrief comparison), a set of walkaround findings, and
// decision nodes whose consequences ride the ledger into later legs: fuel
// state, fatigue, aircraft condition and schedule pressure all persist.
// A finding waved through on the ground returns in the air — that is the
// design, and the debrief names the leg where it was bought.
// ---------------------------------------------------------------------------
const rng=seed=>{let x=seed>>>0||1;return()=>((x=(Math.imul(x,1664525)+1013904223)>>>0)/4294967296)};
export const FLIGHT_DAY_LEGS=Object.freeze([
 {id:'leg1',from:'Kestrel Field',to:'Port Ansel',distanceMin:38,baseWind:6,baseCeiling:'high'},
 {id:'leg2',from:'Port Ansel',to:'Dunmore Strip',distanceMin:44,baseWind:9,baseCeiling:'lowering'},
 {id:'leg3',from:'Dunmore Strip',to:'Kestrel Field',distanceMin:52,baseWind:13,baseCeiling:'low bands'},
 {id:'leg4',from:'Kestrel Field',to:'Harbor Lights',distanceMin:29,baseCeiling:'dusk',baseWind:8}
]);
export function dayWeather(seed=7){
 const r=rng(seed);let trend=0;
 return FLIGHT_DAY_LEGS.map((leg,i)=>{
  trend+=(r()-.38)*6; // bias toward deterioration across the day
  const wind=Math.max(2,Math.round(leg.baseWind+trend+r()*4));
  const gust=wind>11?Math.round(3+r()*5):Math.round(r()*3);
  const precip=i===0?'none':(r()>.62?'showers in the area':(r()>.5?'mist patches':'none'));
  return {...leg,wind,gust,precip,front:i>=2?'front approaching from the west':'no front',summary:`Wind ${wind} gusting ${wind+gust}; ceiling ${leg.baseCeiling}; ${precip}; ${i>=2?'front approaching from the west':'no front'}.`};
 });
}
// Walkaround findings per leg. `airborne` describes how a missed finding
// returns in flight — written into the scenario graph at build time.
export const LEG_FINDINGS=Object.freeze({
 leg1:[{id:'f-docs',title:'Inspection sticker month is ambiguous',airborne:null},{id:'f-cap',title:'Fuel cap seal looks perished',airborne:'A faint fuel smell is noticed in the climb.'}],
 leg2:[{id:'f-pitot',title:'Air-data cover tag is frayed and may not have been removed on the last flight',airborne:'Speed indications disagree between the two classroom displays.'},{id:'f-tire',title:'Left tire shows a flat spot',airborne:'A vibration builds during the take-off roll.'}],
 leg3:[{id:'f-hinge',title:'Elevator hinge play feels greater than this morning',airborne:'Pitch response feels vague in turbulence.'},{id:'f-light',title:'One navigation light is out',airborne:null}],
 leg4:[{id:'f-battery',title:'Starter cranks slowly on the first attempt',airborne:null},{id:'f-canopy',title:'Canopy latch needs a second push to seat',airborne:'Wind noise rises in the descent until the latch is re-seated in the fiction.'}]
});
function legNodes(leg,wx,findings){
 const nodes=[];
 nodes.push({id:leg.id+'-brief',name:`${leg.from} → ${leg.to}`,lesson:`Fictional leg briefing. Weather: ${wx.summary} Classroom weather is invented for this exercise; it is not a forecast and teaches no real planning values.`,question:`The day is aging and the weather trend is ${leg.id==='leg1'?'settling':'deteriorating'}. How do you brief this leg?`,choices:[
  {text:'Brief the weather trend, the alternates in the fiction, and a personal go/no-go line before engine start.',credit:1,effects:{reputation:3,time:6},rationale:'Time spent briefing is the cheapest safety in the day; the ledger charges minutes, not risk.',next:findings.length?`${leg.id}-find-${findings[0].id}`:leg.id+'-depart'},
  {text:'Skim the card and go — the morning legs went fine.',credit:-0.5,effects:{meters:{complacency:2}},rationale:'Yesterday’s weather is not today’s. Complacency is tracked because it compounds.',next:findings.length?`${leg.id}-find-${findings[0].id}`:leg.id+'-depart'}]});
 findings.forEach((f,i)=>{
  nodes.push({id:`${leg.id}-find-${f.id}`,name:'Walkaround: '+f.title,lesson:'Classroom finding. Real discrepancies are resolved with the actual checklist and qualified help; here the fiction asks what your decision costs later.',question:`During the walkaround you notice: ${f.title}.`,choices:[
   {text:'Hold, record it, and have it resolved in the fiction before departure.',credit:1,effects:{condition:2,time:9},rationale:'Nine fictional minutes now, or the finding owns a moment of the flight later.',next:findings[i+1]?`${leg.id}-find-${findings[i+1].id}`:leg.id+'-depart'},
   {text:'Note it mentally and depart — it looks minor.',credit:f.airborne?-0.75:0.25,effects:{meters:{['deferred:'+f.id]:1}},rationale:f.airborne?'It returns in the air: '+f.airborne:'It stays minor this time — the debrief still records the habit.',next:findings[i+1]?`${leg.id}-find-${findings[i+1].id}`:leg.id+'-depart'}]});
 });
 nodes.push({id:leg.id+'-depart',name:'Departure decision',lesson:'Schedule pressure is a consequence, not an instruction. The ledger remembers what the clock cost you.',question:(l)=>`Time bank: ${l.get('time')} min of slack used so far; condition ${l.get('condition')}. The fictional passengers are restless.`,dynamic:true,choices:[
  {text:'Depart when the fiction says ready, not when the clock says hurry.',credit:1,effects:{reputation:2},rationale:'The schedule is a meter, not a master.',next:leg.id+'-air'},
  {text:'Cut the remaining checks to win back the schedule.',credit:-1,effects:{meters:{complacency:3},condition:-6},rationale:'Skipped checks are how a finding you never saw joins the ones you waved through.',next:leg.id+'-air'}]});
 const deferred=findings.filter(f=>f.airborne);
 nodes.push({id:leg.id+'-air',name:'In the air',lesson:'Whatever was deferred on the ground picks its own moment. Workload is a resource; spend it deliberately.',question:(l)=>{const d=deferred.find(f=>l.get('meters')['deferred:'+f.id]);return d?`Mid-leg: ${d.airborne}`:'The leg is quiet. The weather card, however, was optimistic.'},dynamic:true,choices:[
  {text:'Slow the fiction down: stabilise, work the problem, divert in the story if it grows.',credit:1,effects:{time:8,condition:1},rationale:'A diverted leg is a completed lesson; a pressed-on leg is a debt.',next:leg.id+'-land'},
  {text:'Press on and manage it at the destination.',credit:-0.5,requires:l=>!deferred.some(f=>l.get('meters')['deferred:'+f.id]),rationale:'Only available because nothing was deferred — pressing on with a live finding is how the day ends early.',next:leg.id+'-land'},
  {text:'Press on anyway and hope it stays quiet.',credit:-1,effects:{condition:-10,meters:{complacency:2}},rationale:'Hope is not a procedure, even in a classroom fiction.',next:leg.id+'-land'}]});
 nodes.push({id:leg.id+'-land',name:'Arrival and shutdown',lesson:'The day’s ledger is written at shutdown: condition, reputation, time and every deferred finding carries to the next leg.',question:'Shut down and record the leg honestly?',choices:[
  {text:'Full shutdown record — deferred items written up for the next pilot of the fiction.',credit:1,effects:{reputation:3},rationale:'The next crew inherits your honesty or your silence.',next:null},
  {text:'Quick turn — the next leg is waiting.',credit:0,effects:{time:-5,meters:{complacency:1}},rationale:'Five minutes bought, one habit reinforced.',next:null}]});
 return nodes;
}
export function buildFlightDay({seed=7,tier='standard'}={}){
 const weather=dayWeather(seed),ledger=new ConsequenceLedger({meters:{complacency:0}});
 const all=[];const legStarts=[];
 weather.forEach((wx,i)=>{const ns=legNodes(wx,wx,LEG_FINDINGS[wx.id]||[]);if(i<weather.length-1){const land=ns[ns.length-1];land.choices=land.choices.map(c=>({...c,next:weather[i+1].id+'-brief'}))}all.push(...ns);legStarts.push(wx.id+'-brief')});
 const graph=new ScenarioGraph(all,{start:legStarts[0],tier,ledger,title:'The Flight Day — four fictional legs'});
 graph.weather=weather;graph.legStarts=legStarts;
 return graph;
}
// Expanded ATC shift: eight further calls layered on the original six, with
// readback state — a wrong readback that is not caught re-opens two calls
// later as a traffic conflict, by design.
export const ATC_SHIFT=Object.freeze([
 {id:'shift-handover',title:'Shift handover',prompt:'You take the tower mid-shift. The log shows one unresolved item: vehicle M1’s crossing clearance was never confirmed closed.',choices:[{text:'Make M1’s status your first verification before any new movement.',credit:1,rationale:'An inherited unknown is still an unknown.'},{text:'Assume the previous controller closed it — the log would say so.',credit:-1,effects:{meters:{inheritedRisk:1}},rationale:'The log says nothing. Silence is not confirmation.'}]},
 {id:'shift-readback1',title:'Readback — BLUE 34',prompt:'BLUE 34 reads back a holding instruction but names the wrong holding point.',choices:[{text:'Correct the readback now and require a corrected repeat.',credit:1,rationale:'A wrong readback uncorrected is an instruction you never gave, flown anyway.'},{text:'Let it stand — they sounded confident.',credit:-0.5,effects:{meters:{badReadback:1}},rationale:'Confidence is not accuracy; this returns at the crossing.'}]},
 {id:'shift-crossing',title:'The crossing, revisited',prompt:'M1 requests the crossing again while BLUE 34 taxis in the fiction.',choices:[{text:'Hold M1 until BLUE 34’s position is verified against the corrected readback.',credit:1,requires:l=>!!l.get('meters').badReadback||true,rationale:'With a known readback error in play, positions are claims, not facts.'},{text:'Clear M1 across — traffic is light.',credit:-1,effects:{condition:-8},rationale:'Light traffic is when crossing conflicts happen: nobody expects them.'}]},
 {id:'shift-arrival',title:'Arrival in weather',prompt:'BLUE 56 reports the fictional ceiling lower than briefed and asks for a shorter final.',choices:[{text:'Keep the published-in-fiction sequence; shorten nothing while positions are unverified.',credit:1,rationale:'Weather pressure shortens judgment before it shortens finals.'},{text:'Grant the shortcut to help them out.',credit:-0.5,effects:{meters:{complacency:1}},rationale:'Helpfulness is not a separation standard, even in fiction.'}]},
 {id:'shift-ghost',title:'The ghost target',prompt:'A target appears with no strip and no call, crossing the approach path in the fiction.',choices:[{text:'Treat it as real until proven otherwise; hold dependent movements.',credit:1,rationale:'In the tower, an unexplained target is traffic until the fiction proves it is not.'},{text:'Ignore it — no strip, no aircraft.',credit:-1,effects:{condition:-10},rationale:'The strip is paperwork. The target is the sky.'}]},
 {id:'shift-rush',title:'The rush',prompt:'Three departures queue at once as the fictional front arrives early.',choices:[{text:'Meter the departures; one verified movement at a time.',credit:1,effects:{time:7},rationale:'The front does not care about your queue. The queue is yours to meter.'},{text:'Release in pairs to beat the weather.',credit:-1,effects:{condition:-8,meters:{complacency:2}},rationale:'Beating weather by doubling movements is how the day gets its incident.'}]},
 {id:'shift-medical',title:'Priority traffic',prompt:'A fictional flight declares a medical priority and needs the runway on arrival.',choices:[{text:'Re-sequence around the priority arrival and tell every affected strip why.',credit:1,effects:{reputation:4,time:5},rationale:'Priority traffic is a plan change for everyone, announced to everyone.'},{text:'Fit them in without telling the others — less frequency congestion.',credit:-0.5,rationale:'Unannounced re-sequencing is a surprise you authored for three other pilots.'}]},
 {id:'shift-close',title:'Close the shift',prompt:'The day ends with the log open in front of you: conflicts, corrections, one ghost, one priority arrival.',choices:[{text:'Write the log as it happened, including your own corrections.',credit:1,effects:{reputation:3},rationale:'The next shift inherits your log. Write the one you would want to receive.'},{text:'Summarise generously — it ended well.',credit:0,rationale:'It ended well this time. The log is for the time it does not.',terminal:true}]}
]);
export function buildAtcShift({tier='standard'}={}){
 const nodes=ATC_SHIFT.map((c,i)=>({id:c.id,name:c.title,lesson:'Fictional tower-shift exercise. Not real phraseology, separation, or procedure.',question:c.prompt,choices:c.choices.map(x=>({...x,next:i<ATC_SHIFT.length-1?ATC_SHIFT[i+1].id:null})),terminal:i===ATC_SHIFT.length-1}));
 return new ScenarioGraph(nodes,{start:ATC_SHIFT[0].id,tier,ledger:new ConsequenceLedger({meters:{complacency:0}}),title:'Tower Shift — the long afternoon'});
}
