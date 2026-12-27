// Bounded classroom kinematics. Not calibrated to any OEM truck or aircraft.
// v2 adds extended steps with environmental coupling (wind, surface, load,
// fatigue-style degradation). These remain illustrative classroom models:
// the numbers teach cause and effect inside the fiction, nothing more.
import {rigLayout} from './cdl-training-core.js';
import {seededPhase} from './simkit-replay.js';
import {rigDocumentFromYard,yardStateFromRig,parseDocument,serializeDocument,scenarioGraphFromDocument} from './simkit-interchange.js';
import {sampleAtmosphere,geopotential,ISA_CONST,kcDeclinationDeg,KC_MAGNETIC} from './simkit-environment.js';
import {createSensorBank} from './simkit-sensors.js';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const offset=(p,d)=>({x:p.x+Math.sin(p.yaw)*d,z:p.z+Math.cos(p.yaw)*d});
// Start geometry (Simulation Standards cycle 2026-12-26, 17th —
// multi-trailer start fix, physics): yardStart must hand yardStep a
// CONSISTENT initial condition — every follower placed exactly where
// yardStep's own hitch constraint puts it: at the previous part's hitch
// point, minus its drawbar along the chain direction (yaw 0, straight
// line). The previous construction placed each trailer at an absolute
// descriptor coordinate (z = tr.rear + 1.75) and each dolly at its
// descriptor axle coordinate. That is consistent only if the layout's
// absolute coordinates happen to satisfy the chain constraint, and in
// the staging layout (the cdl-training-core.js stub, whose trailer
// descriptors carry identical dimensions and no `n`) every trailer
// landed at the SAME z: the second trailer sat ahead of the first
// trailer's hitch point, yardStep's first yaw snap read the direction
// to that hitch as ~180 deg, and the rig tripped the 65 deg
// articulation limit on its first step without driving (the 16th
// cycle's refinement characterization). Fix: the locals are descriptor
// DIFFERENCES (front/hitch/drawbar are lengths, invariant under
// placement — algebraically the same values the old formulas produced),
// positions are built cumulatively down the chain, and the dolly after
// trailer i is dollies[i], indexed by loop position with the
// descriptor's `n` honoured when present (the real layout's n is i+1,
// so both name the same dolly; the stub's missing `n` previously meant
// NO dolly was ever placed in this tree). Single-trailer geometry is
// unchanged on the 1e-6 canonical quantum (same locals, same z), so
// single-rig replay hashes stand; doubles/triples hashes change
// because those rigs now actually drive — recorded in the audit.
export function yardStart(kind){
 const l=rigLayout(kind),parts=[{kind:'tractor',x:0,z:2.5,yaw:0,front:5.53,back:.8,hitch:.25}];
 let prev=parts[0];
 const place=(part)=>{part.z=prev.z+prev.hitch-part.drawbar;parts.push(part);prev=part;};
 for(let i=0;i<l.trailers.length;i++){const tr=l.trailers[i];place({kind:'trailer',x:0,z:0,yaw:0,front:(tr.front-tr.rear)-1.75,back:1.75,hitch:-1.89,drawbar:(tr.front-tr.rear)-2.3});const d=l.dollies[Number.isInteger(tr.n)?tr.n-1:i];if(d)place({kind:'dolly',x:0,z:0,yaw:0,front:d.hitch-d.axle,back:.8,hitch:0,drawbar:d.hitch-(.14)-d.axle});}
 return {kind,parts,speed:0,steer:0,psi:120,temp:140,distance:0,maxArt:0,collision:0,hit:[],stopped:false};
}
// Jackknife thresholds (Simulation Standards cycle 2026-12-26, 19th —
// jackknife-onset boundary battery, physics / Grade 3 envelope evidence):
// YARD_ART_LIMIT_DEG (65) is the enforced hard limit in yardStep below —
// a step whose max joint articulation exceeds it stops the rig. YARD_
// JACKKNIFE_ONSET_DEG (35) is NOT enforced in code; it is the measured
// onset the boundary battery (sim-jackknife.test.mjs) pins: in reverse,
// articulation crosses 35 deg before it trips 65 in every steered run,
// and braking to a halt begun at the 35 deg crossing still saves a
// doubles/triples rig (halted at 57.3 deg, not stopped) while braking
// begun at 40 deg does not — 35 is the last-recoverable onset for those
// rigs in this classroom model (single: recoverable at 30, not at 35).
// Counter-steering alone never recovers a seeded fold (battery-pinned
// characterization). Forward driving never reaches either number.
export const YARD_ART_LIMIT_DEG=65;
export const YARD_JACKKNIFE_ONSET_DEG=35;
export function yardStep(s,input,dt,cones=[]){
 if(s.stopped)return s;
 const cmd=clamp(input.throttle||0,-1,1),brake=!!input.brake;
 s.steer+= (clamp(input.steer||0,-1,1)*.42-s.steer)*Math.min(1,dt*6);
 const old=s.speed,acc=cmd*2.3;let speed=old+acc*dt;
 // Brake deceleration: 5.5/s baseline. Callers may pass input.brakeDecel to
 // state a different effective decel (the extended step does, from its grip /
 // load model of record); the default keeps every v1 caller unchanged.
 const brakeDecel=Number.isFinite(input.brakeDecel)?Math.max(0,input.brakeDecel):5.5;
 if(brake)speed=Math.sign(speed)*Math.max(0,Math.abs(speed)-brakeDecel*dt);
 speed*=Math.exp(-dt*.15);s.speed=clamp(speed,-2.8,11.2);
 if(cmd===0&&Math.abs(s.speed)<.07)s.speed=0;
 s.psi=clamp(s.psi+(brake&&Math.abs(old)>.3?-4:1.5)*dt,0,125);
 s.temp=clamp(s.temp+(brake&&Math.abs(old)>.3?Math.abs(old)*2.5:-3)*dt,120,600);
 const t=s.parts[0];t.yaw=wrap(t.yaw+Math.tan(s.steer)*s.speed/4.5*dt);
 Object.assign(t,offset(t,s.speed*dt));s.distance+=Math.abs(s.speed*dt);
 let max=0;
 for(let i=1;i<s.parts.length;i++){const prev=s.parts[i-1],p=s.parts[i],h=offset(prev,prev.hitch);const dx=h.x-p.x,dz=h.z-p.z;if(Math.hypot(dx,dz)>.01)p.yaw=Math.atan2(dx,dz);p.x=h.x-Math.sin(p.yaw)*p.drawbar;p.z=h.z-Math.cos(p.yaw)*p.drawbar;max=Math.max(max,Math.abs(wrap(p.yaw-prev.yaw))*180/Math.PI);}
 s.maxArt=Math.max(s.maxArt,max);s.art=max;
 for(let i=0;i<cones.length;i++){if(s.hit.includes(i))continue;const c=cones[i];const hit=s.parts.some(p=>{const dx=c.x-p.x,dz=c.z-p.z,along=dx*Math.sin(p.yaw)+dz*Math.cos(p.yaw),lat=dx*Math.cos(p.yaw)-dz*Math.sin(p.yaw);return Math.abs(lat)<1.54&&along>-p.back-.28&&along<p.front+.28;});if(hit){s.hit.push(i);s.collision++;}}
 if(max>YARD_ART_LIMIT_DEG||s.parts.some(p=>Math.abs(p.x)>85||Math.abs(p.z)>100)){s.stopped=true;s.speed=0;s.reason=max>YARD_ART_LIMIT_DEG?'Articulation limit — reset exercise.':'Yard boundary — reset exercise.'}
 return s;
}
export function flightStart(){return{x:0,y:130,z:0,yaw:0,pitch:0,roll:0,speed:39,vertical:0,throttle:.55,flaps:0,elapsed:0,stopped:false}}
export function flightStep(s,input,dt){
 if(s.stopped)return s;
 s.throttle=clamp(s.throttle+(input.power||0)*dt*.35,0,1);
 s.pitch=clamp(s.pitch+(input.pitch||0)*dt*.45,-.32,.32);s.roll=clamp(s.roll+(input.roll||0)*dt*.7,-.8,.8);
 if(!input.roll)s.roll*=Math.exp(-dt*.3);
 s.yaw=wrap(s.yaw+(Math.sin(s.roll)*.22+(input.rudder||0)*.18)*dt);
 const target=24+32*s.throttle-7*Math.sin(s.pitch)-s.flaps*.08;
 s.speed=clamp(s.speed+(target-s.speed)*dt*.3,14,68);
 const targetV=s.speed*Math.sin(s.pitch)*.7-(Math.abs(s.roll)*.7);s.vertical+=(targetV-s.vertical)*dt*.8;
 s.x+=Math.sin(s.yaw)*s.speed*dt;s.z+=Math.cos(s.yaw)*s.speed*dt;s.y=Math.max(0,s.y+s.vertical*dt);s.elapsed+=dt;
 if(s.y<12||s.y>650||Math.hypot(s.x,s.z)>1100){s.stopped=true;s.reason='Classroom envelope reached — reset practice.'}
 return s;
}

// ---------------------------------------------------------------------------
// v2 extended dynamics. Environment is explicit data so scenarios can script
// it and the debrief can name it: wind (direction the air moves toward, and
// speed), gust phase, surface grip, payload fraction, and a fatigue-style
// responsiveness decay that models a long duty day inside the fiction.
// None of this is calibrated to real equipment; it exists so that choices
// made early (departing into weather, skipping rest, overloading) are felt
// later in the controls — coupled cause and effect, not decoration.
// ---------------------------------------------------------------------------
export const ENV_DEFAULTS=Object.freeze({windDir:0,windSpeed:0,gust:0,surface:1,load:0,fatigue:0});
// Density model of record (Simulation Standards cycle 2026-12-26, 8th —
// environment adoption, charter §6): the extended flight core now reads the
// shared ISA atmosphere in simkit-environment.js instead of flying in a
// density-free world. sigma(y) = rho(geopotential(y)) / rho0, sampled from
// the environment service's own functions, so the flight sim and any other
// adopter agree on the number at the same altitude exactly.
// Stated coupling (classroom simplification, named as such): the pitch-lift
// climb term scales with sigma — at fixed speed, lift and therefore climb
// gradient fall as density falls. Everything else (speed target, roll sink,
// gust, fatigue, load drag) is unchanged. Scenarios may pass
// env.density:false to disable the coupling (sigma = 1 exactly), which
// reproduces the pre-adoption dynamics bit-for-bit — the adoption battery
// proves that against the pre-adoption replay hash. At the start altitude
// (130 m) sigma = 0.9876, so default behaviour moves ~1%; at the envelope
// ceiling (650 m) sigma = 0.9391.
export function flightDensitySigma(y){return sampleAtmosphere(geopotential(clamp(y,0,32000))).rho/ISA_CONST.RHO0}
// Sensor adoption (Simulation Standards cycle 2026-12-26, 14th — sensors
// adoption, charter §4): the extended flight core is the first sim in this
// tree whose instrument view runs through the stated sensor model of
// record (simkit-sensors.js, 3rd cycle). Opt-in via env.sensors:
//   env.sensors === true  -> the stated default bank below
//   env.sensors === {...} -> per-channel specs in the sensors module's form
//   absent / false        -> no readings; dynamics and every prior replay
//                            hash are unchanged (the adoption battery pins
//                            this against the density-on hash).
// Separation rule (charter §4, OSI as design guide): flightStepEx writes
// ground truth to the state fields exactly as before and derives
// s.readings FROM that truth through the bank; nothing in the dynamics
// ever reads s.readings back, so the instrument view cannot steer the
// machine — the battery proves the ground-truth trajectory is identical
// with sensors on and off. The bank itself is a runtime handle (seeded
// PRNG + delay lines live in closures), held on a NON-enumerable field so
// the canonical state hash sees only the readings data, never the handle.
// A state cloned through JSON loses the handle; the step lazily rebuilds
// it from env.sensors, which restarts that clone's sensor streams — a
// cloned state is a new instrument session, recorded here, not hidden.
// Stated default model (classroom numbers, not a real sensor's datasheet):
// airspeed lags nothing but carries bias/noise/quantization; altitude is
// the lagging channel (2 steps at 60 Hz); vertical speed sits between.
export function flightSensorSpec(seed=1){
 const b=(Number.isFinite(seed)?Math.trunc(seed):1)>>>0;
 return {
  speed:{seed:b*31+11,bias:0.2,sigma:0.3,quantize:0.1},
  y:{seed:b*31+12,sigma:1.5,latencySteps:2},
  vertical:{seed:b*31+13,sigma:0.15,quantize:0.05,latencySteps:1},
 };
}
export function flightSensorBankOf(s){return s._sensorBank||null}
function ensureFlightSensorBank(s){
 if(s._sensorBank)return s._sensorBank;
 const spec=s.env&&s.env.sensors;
 if(!spec)return null;
 const bank=createSensorBank(spec===true?flightSensorSpec(s.env.seed??1):spec);
 Object.defineProperty(s,'_sensorBank',{value:bank,enumerable:false,configurable:true});
 return bank;
}
// Compass adoption (Simulation Standards cycle 2026-12-26, 21st —
// WMM-pinned KC declination, charter §6): opt-in via env.compass === true.
// Each step derives s.magHeadingDeg — the magnetic heading a KC compass
// would show — FROM the ground-truth yaw through the WMM2025-pinned KC
// declination (simkit-environment.js KC_MAGNETIC, +1.038° E at the pin
// date, secular −0.065°/yr; env.compassYear overrides the decimal year,
// default the pin date). Same separation rule as the sensor adoption:
// the dynamics never read s.magHeadingDeg back, so the compass cannot
// steer the machine — the battery proves the ground-truth trajectory is
// identical with compass on and off, and every prior replay hash stands
// when env.compass is absent/false. Yaw convention in this core: yaw 0
// flies toward +z (the frame's north), heading grows toward +x (east),
// so true heading deg = normalized yaw in degrees, and
// magnetic = true − declination (east declination).
export function flightMagHeadingDeg(s,decimalYear){const trueDeg=((s.yaw*180/Math.PI)%360+360)%360;return ((trueDeg-kcDeclinationDeg(decimalYear??KC_MAGNETIC.pinnedAtDecimalYear))%360+360)%360}
export function flightStartEx(env={}){const s={...flightStart(),env:{...ENV_DEFAULTS,...env},gustPhase:seededPhase(env.seed??1),fatigue:env.fatigue||0,load:env.load||0,drift:0,workload:0};s.sigma=env.density===false?1:flightDensitySigma(s.y);if(env.sensors){ensureFlightSensorBank(s);s.readings=null;}if(env.compass)s.magHeadingDeg=flightMagHeadingDeg(s,env.compassYear);return s}
export function flightStepEx(s,input,dt){
 if(s.stopped)return s;
 const e=s.env||ENV_DEFAULTS;
 s.gustPhase+=dt*.7;
 const gustNow=e.windSpeed*(1+e.gust*Math.sin(s.gustPhase)*.5);
 // Fatigue dulls control authority and slows correction — a long fictional
 // duty day is felt in the hands, which is the lesson the scenario teaches.
 const authority=1-0.35*clamp(s.fatigue,0,1);
 s.throttle=clamp(s.throttle+(input.power||0)*dt*.35,0,1);
 s.pitch=clamp(s.pitch+(input.pitch||0)*dt*.45*authority,-.32,.32);
 s.roll=clamp(s.roll+(input.roll||0)*dt*.7*authority,-.8,.8);
 if(!input.roll)s.roll*=Math.exp(-dt*.3);
 // Wind pushes the airframe toward windDir; a crosswind component rolls and
 // yaws the aircraft so the learner must actively correct, not trim and forget.
 const cross=Math.sin(e.windDir-s.yaw)*gustNow;
 s.roll=clamp(s.roll+cross*.0016*dt*60*.016,-.85,.85);
 s.yaw=wrap(s.yaw+(Math.sin(s.roll)*.22+(input.rudder||0)*.18)*dt+cross*.00004*dt*60);
 const loadDrag=1+0.35*clamp(s.load,0,1);
 const target=(24+32*s.throttle-7*Math.sin(s.pitch)-s.flaps*.08)/loadDrag;
 s.speed=clamp(s.speed+(target-s.speed)*dt*.3,13,68);
 // Density coupling (model of record above): sigma is recomputed from the
 // current altitude every step — a pure function of state, no hidden state,
 // so replay determinism is untouched.
 const sigma=e.density===false?1:flightDensitySigma(s.y);s.sigma=sigma;
 const targetV=s.speed*Math.sin(s.pitch)*.7*sigma-(Math.abs(s.roll)*.7)-gustNow*.012*Math.sin(s.gustPhase*1.7);
 s.vertical+=(targetV-s.vertical)*dt*.8;
 s.x+=Math.sin(s.yaw)*s.speed*dt+Math.sin(e.windDir)*gustNow*dt;
 s.z+=Math.cos(s.yaw)*s.speed*dt+Math.cos(e.windDir)*gustNow*dt;
 s.y=Math.max(0,s.y+s.vertical*dt);s.elapsed+=dt;
 s.drift=Math.hypot(Math.sin(e.windDir)*gustNow,Math.cos(e.windDir)*gustNow);
 s.workload=clamp(Math.abs(cross)*.06+Math.abs(s.roll)*.5+s.fatigue*.4,0,1);
 s.fatigue=clamp(s.fatigue+dt*(s.workload>.65?.004:.0008),0,1); // hard flying tires; easy flying barely does
 // Sensor view (adoption note at flightSensorSpec): derived from the
 // ground truth just computed, never fed back into it.
 const bank=ensureFlightSensorBank(s);
 if(bank)s.readings=bank.sense({speed:s.speed,y:s.y,vertical:s.vertical});
 // Compass view (adoption note at flightMagHeadingDeg): derived from
 // the ground-truth yaw just computed, never fed back into it.
 if(e.compass)s.magHeadingDeg=flightMagHeadingDeg(s,e.compassYear);
 if(s.y<12||s.y>650||Math.hypot(s.x,s.z)>1400){s.stopped=true;s.reason='Classroom envelope reached — reset practice.'}
 return s;
}
// Sensor adoption, second customer (Simulation Standards cycle
// 2026-12-26, 15th — sensors adoption, charter §4): the extended yard
// core is the second sim in this tree whose instrument view runs
// through the stated sensor model of record (simkit-sensors.js, 3rd
// cycle; first customer was the flight core, 14th cycle). Opt-in via
// env.sensors, exactly as flight: true -> the stated default bank
// below; an object -> per-channel specs; absent/false -> no readings
// and every prior yard replay hash is unchanged (the adoption battery
// pins the sensors-off trajectory against sensors-on, stripped).
// Separation rule (charter §4): yardStepEx lets yardStep write ground
// truth (psi, temp) exactly as before and derives s.readings FROM
// that truth through the bank; nothing reads s.readings back, so the
// gauges cannot steer the rig — proven by the same stripped-hash
// separation test the flight adoption uses. The bank handle lives on
// a NON-enumerable field (hash sees only readings data); a JSON clone
// loses it and the step lazily rebuilds it — a clone is a new
// instrument session, same recorded rule as flight.
// Stated default model (classroom numbers, not a real gauge's
// datasheet): air pressure (psi) is the quick channel — small noise,
// half-psi quantization, no lag; coolant temperature is the lagging
// channel (2 steps at 60 Hz) with coarser 1-degree quantization.
export function yardSensorSpec(seed=1){
 const b=(Number.isFinite(seed)?Math.trunc(seed):1)>>>0;
 return {
  psi:{seed:b*41+21,sigma:0.8,quantize:0.5},
  temp:{seed:b*41+22,sigma:2,quantize:1,latencySteps:2},
 };
}
export function yardSensorBankOf(s){return s._yardSensorBank||null}
function ensureYardSensorBank(s){
 if(s._yardSensorBank)return s._yardSensorBank;
 const spec=s.env&&s.env.sensors;
 if(!spec)return null;
 const bank=createSensorBank(spec===true?yardSensorSpec(s.env.seed??1):spec);
 Object.defineProperty(s,'_yardSensorBank',{value:bank,enumerable:false,configurable:true});
 return bank;
}
export function yardStartEx(kind,env={}){const s=yardStart(kind);s.env={...ENV_DEFAULTS,...env};s.fatigue=env.fatigue||0;s.slip=0;s.nearMiss=0;if(env.sensors){ensureYardSensorBank(s);s.readings=null;}return s}
// Interchange adoption (Simulation Standards cycle 2026-12-26, 11th —
// spatial interchange adoption, charter §2): the extended yard sim is the
// first sim in this tree to save and load through the interchange format
// of record (simkit-interchange.js, 6th cycle). yardSaveRig exports the
// rig layout + env of a yardStartEx state as a validated document (or its
// canonical serialized string); yardLoadRig rebuilds a full extended
// state — layout, env, and the zeroed run counters yardStepEx expects —
// from a document or string. The 6th cycle's yardStateFromRig alone was
// NOT sufficient for this: it returns a v1 skeleton with no env, so an
// extended rig loaded through it would silently lose its grip/load/wind
// (the adoption battery pins that loss by name). Layout values pass
// through the format's 1e-6 canonical quantum, so a saved rig is the
// document's rig exactly, not the pre-save floats beyond 1e-6.
export function yardSaveRig(state,{id='yard-rig',serialize=false,scenario}={}){
 let doc=rigDocumentFromYard(state,{id});
 if(scenario!==undefined){doc={...doc,scenario};doc=parseDocument(doc);}
 return serialize?serializeDocument(doc):doc;
}
export function yardLoadRig(input){
 const doc=parseDocument(input);
 const s=yardStateFromRig(doc);
 s.env={...ENV_DEFAULTS,...doc.env};
 s.fatigue=doc.env.fatigue||0;s.slip=0;s.nearMiss=0;
 return s;
}
// Scenario-document adoption (Simulation Standards cycle 2026-12-26, 13th —
// spatial interchange adoption, charter §2): the yard sim is now the first
// sim in this tree to CONSUME a scenario document in its own run path.
// yardLoadSession loads one interchange document as a whole session: the
// rig+env through yardLoadRig, and — when the document carries a scenario —
// the scenario through scenarioGraphFromDocument, played with the caller's
// choice log. The yard brief below is the sim's own data-only scenario,
// stated in exactly the fields the format carries (string routing, credits,
// effects); it has no `requires`, no function routing and no outcome
// function, because the format rejects those by name — the code-built
// scenarios that need them (law arcs' outcome functions, Flight Day's
// stateful routing) stay code-built, and this adoption does not pretend
// otherwise. A document without a scenario loads as a rig-only session
// (graph null), so every pre-adoption document still loads unchanged.
export const yardBriefScenario=Object.freeze({
 id:'yard-brief',title:'Yard Brief',tier:'standard',start:'check',
 nodes:[
  {id:'check',name:'Pre-trip check',choices:[
   {text:'Walk the rig',credit:1,effects:{reputation:2,time:5},next:'couple'},
   {text:'Skip it',credit:-0.5,effects:{condition:-10},next:'couple'}]},
  {id:'couple',name:'Couple the trailers',terminal:true,choices:[
   {text:'Couple in order',credit:1,effects:{budget:-250},next:'end'},
   {text:'Couple out of order',credit:-0.5,effects:{condition:-5,meters:{rework:1}},next:'end'}]}]});
export function yardLoadSession(input,choices=[]){
 const doc=parseDocument(input);
 const state=yardLoadRig(doc);
 let graph=null;
 if(doc.scenario){graph=scenarioGraphFromDocument(doc);for(const c of choices){if(graph.done)break;graph.choose(c);}}
 return {state,graph};
}
// Braking model of record (Simulation Standards cycle 2026-12-26, physics
// tolerance battery): effective brake deceleration, in speed-units/s, is
//   a = 5.5 * grip / (1 + 0.5 * load)
// grip = surface clamped to [0.35, 1.15], load = payload fraction [0, 1].
// At grip 1 / load 0 this is the v1 baseline 5.5, so unloaded dry-yard
// behaviour is unchanged. Full load states +50% stopping distance and
// grip 0.4 states 2.5x, before the core's rolling drag (exp(-0.15*dt) per
// step, c = 0.15/s) shortens both — the battery checks the integrated
// distance against the closed form of dv/dt = -(a + c*v) within +/-5%.
// Before this cycle load had NO effect on stopping distance and low grip
// SHORTENED it (an extra speed decay applied while braking) — both inverted
// vs the stated model; that decay is removed.
export function yardBrakeDecel(env={}){
 const grip=clamp(env.surface??1,0.35,1.15),load=clamp(env.load??0,0,1);
 return 5.5*grip/(1+0.5*load);
}
export function yardStepEx(s,input,dt,cones=[]){
 if(s.stopped)return s;
 const e=s.env||ENV_DEFAULTS;
 // Surface grip scales steering bite and braking; load stretches stopping
 // distance and articulation lag; fatigue slows steering response.
 const grip=clamp(e.surface,0.35,1.15),lag=1+0.5*clamp(e.load,0,1),resp=(1-0.3*clamp(s.fatigue,0,1));
 const before={x:s.parts[0].x,z:s.parts[0].z};
 const mod={throttle:(input.throttle||0)/(1+0.3*clamp(e.load,0,1)),steer:(input.steer||0)*grip*resp,brake:input.brake,brakeDecel:yardBrakeDecel(e)};
 const steerBefore=s.steer;
 yardStep(s,mod,dt,cones);
 s.steer=steerBefore+(s.steer-steerBefore)/lag; // articulation responds later when loaded
 s.slip=Math.max(0,(1-grip))*Math.abs(s.speed);
 const moved=Math.hypot(s.parts[0].x-before.x,s.parts[0].z-before.z);
 if(moved>0&&cones.length&&s.collision===0){for(const c of cones){const d=Math.hypot(c.x-s.parts[0].x,c.z-s.parts[0].z);if(d<2.1)s.nearMiss++}}
 s.fatigue=clamp(s.fatigue+dt*(Math.abs(s.speed)>6?.0035:.001),0,1);
 // Sensor view (adoption note at yardSensorSpec): derived from the
 // ground truth just computed, never fed back into it.
 const bank=ensureYardSensorBank(s);
 if(bank)s.readings=bank.sense({psi:s.psi,temp:s.temp});
 return s;
}
