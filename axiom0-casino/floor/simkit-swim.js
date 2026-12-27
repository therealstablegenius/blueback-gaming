// Virtual technique visualization, never a real swimming fitness or water-survival prescription.
// v2 adds season structure around the demonstration engine: session planning,
// a safety checklist with teeth (a missed critical check ends the session
// before it starts), and swimmer progression tracked across a fictional
// season. The engine below is unchanged; the season layer never presents its
// numbers as fitness measurement, coaching, or water-safety instruction.
export const LENGTH_YD=25, LENGTH_M=22.86;
export const SWIM_SETS=Object.freeze({demo:{label:'Single-length demonstration',lengths:1},recovery:{label:'Virtual 300-yard demonstration',lengths:12},intervals:{label:'Virtual 1,000-yard set',lengths:40},pull:{label:'Virtual 600-yard set',lengths:24}});
export const SWIM_DRILLS=Object.freeze([{id:'posture',name:'Body position',lesson:'Observe alignment in the animated demonstration. Real learners should practice only with qualified supervision and instruction.'},{id:'catch',name:'Arm motion and catch',lesson:'Watch the model’s alternating arm motion. The avatar is a simplified visual aid, not a biomechanical measurement.'},{id:'rotation',name:'Body rotation',lesson:'Compare the visible shoulder and hip rotation. Ask an instructor to assess technique and comfort.'},{id:'breathing',name:'Breathing awareness',lesson:'Never practice breath-holding or underwater endurance. Use comfortable breathing and qualified supervision in real water.'},{id:'equipment',name:'Equipment recognition',lesson:'Identify a pull buoy, short fins, a kickboard and snorkel in the demonstration. Equipment selection and safe use need instructor review.'}]);
export function swimStart(set='demo'){const goal=(SWIM_SETS[set]||SWIM_SETS.demo).lengths;return{set,goal,lengths:0,yards:0,z:-LENGTH_M/2,direction:1,elapsed:0,phase:0,speed:1.05,cycles:0,complete:false};}
export function swimStep(s,dt){if(s.complete)return s;const max=Number.isFinite(dt)?Math.max(0,Math.min(dt,.1)):0;let travel=s.speed*max;const remaining=s.goal*LENGTH_M-s.yards*.9144;if(travel>=remaining){travel=Math.max(0,remaining);s.elapsed+=travel/s.speed;}else s.elapsed+=max; s.yards=Math.min(s.goal*25,s.yards+travel/.9144);s.phase+=travel*3.4;s.cycles=Math.floor(s.phase/(2*Math.PI));while(travel>0){const edge=s.direction>0?LENGTH_M/2:-LENGTH_M/2,dist=Math.abs(edge-s.z);if(travel+1e-9>=dist){s.z=edge;travel=Math.max(0,travel-dist);s.lengths++;s.direction*=-1;if(s.lengths>=s.goal){s.complete=true;s.yards=s.goal*25;break;}}else{s.z+=s.direction*travel;travel=0;}}if(s.yards>=s.goal*25-1e-7){s.yards=s.goal*25;s.lengths=s.goal;s.complete=true;}return s;}
export function swimReadout(s){return{yards:s.yards,lengths:s.lengths,elapsed:s.elapsed,virtualCycleRate:s.elapsed>0?s.cycles/s.elapsed*60:0,virtualPace:s.yards>0?s.elapsed/s.yards*100:0};}

// ---------------------------------------------------------------------------
// v2 — the season. Eight fictional weeks. Planning is a decision, not a
// formality: the plan sets the drill focus, the set, and the recovery, and
// the checklist gates the water. Two checks are critical — lifeguard cover
// confirmed in the fiction, and the swimmer's own readiness declaration —
// and missing either ends the session on the deck, with the reason written
// into the season record. Progression is consistency made visible: levels
// rise on completed, well-read sessions, stall on chaos, and the season
// report says which.
// ---------------------------------------------------------------------------
export const SAFETY_CHECKS=Object.freeze([
 {id:'cover',label:'Lifeguard cover confirmed on deck (fiction)',critical:true},
 {id:'ready',label:'Swimmer declares themselves fit and willing today',critical:true},
 {id:'lane',label:'Lane clear, equipment staged, water entry agreed',critical:false},
 {id:'plan',label:'Session plan read aloud: set, drill focus, stopping signal',critical:false},
 {id:'buddy',label:'Buddy / deck observer knows the plan and the signal',critical:false}
]);
export const PROGRESSION=Object.freeze(['observer','lengths','sets','intervals','seasoned']);
export class SwimSeason{
 constructor({weeks=8}={}){this.weeks=weeks;this.week=0;this.sessions=[];this.levelIndex=0;this.streak=0;this.endedEarly=0}
 get level(){return PROGRESSION[this.levelIndex]}
 plan({set='recovery',drill='posture'}={}){
  if(!SWIM_SETS[set])throw Error('Unknown set '+set);
  if(!SWIM_DRILLS.some(d=>d.id===drill))throw Error('Unknown drill '+drill);
  return {week:this.week+1,set,drill,goalLengths:SWIM_SETS[set].lengths};
 }
 // Run a planned session: checks first (critical misses end it), then the
 // unchanged engine swims the set; drill observation quality is supplied by
 // the lab UI as a 0..1 reading from the drill mini-checks.
 runSession(plan,checks={},observation=0.5){
  const missedCritical=SAFETY_CHECKS.filter(c=>c.critical&&!checks[c.id]);
  const missedOther=SAFETY_CHECKS.filter(c=>!c.critical&&!checks[c.id]);
  if(missedCritical.length){
   this.endedEarly++;this.streak=0;
   const rec={week:plan.week,ended:'deck',reason:'Critical safety check missed: '+missedCritical.map(c=>c.label).join('; '),yards:0,level:this.level};
   this.sessions.push(rec);this.week++;
   return {...rec,lesson:'The session ended on the deck. In this fiction that is a success of the checklist, not a failure of the swimmer — the water keeps.'};
  }
  const s=swimStart(plan.set);let guard=0;while(!s.complete&&guard++<200000)swimStep(s,.1);
  const read=swimReadout(s);
  const discipline=1-missedOther.length*0.12;
  const quality=Math.max(0,Math.min(1,(observation*0.7+discipline*0.3)));
  if(quality>=0.62&&this.streak>=1&&this.levelIndex<PROGRESSION.length-1)this.levelIndex++;
  this.streak=quality>=0.5?this.streak+1:0;
  const rec={week:plan.week,ended:'complete',set:plan.set,drill:plan.drill,yards:read.yards,lengths:read.lengths,quality:Math.round(quality*100)/100,missedChecks:missedOther.map(c=>c.id),level:this.level};
  this.sessions.push(rec);this.week++;
  return {...rec,lesson:quality>=0.8?'A well-read session: plan, checks and observation all held.':quality>=0.5?'Completed, with named looseness — the missed checks are listed, and they are the next session’s plan.':'Completed in the water, ragged on the deck. Yardage is not the metric; the checklist is.'};
 }
 report(){
  const done=this.sessions.filter(s=>s.ended==='complete');
  const totalYards=done.reduce((a,s)=>a+s.yards,0);
  return {schema:'blueback-swim-season-2',educationalOnly:true,weeks:this.week,plannedWeeks:this.weeks,sessions:this.sessions.length,completed:done.length,endedOnDeck:this.endedEarly,totalVirtualYards:totalYards,finalLevel:this.level,
   band:this.endedEarly===0&&this.levelIndex>=3?'seasoned':done.length>=4?'building':'early',
   history:this.sessions,
   note:'Fictional season record for a visualization exercise. Yardage, pace and levels describe the animation only; they are not fitness measurement, coaching, or water-safety instruction. Real swimming requires qualified supervision.'};
 }
 serialize(){return JSON.stringify({weeks:this.weeks,week:this.week,sessions:this.sessions,levelIndex:this.levelIndex,streak:this.streak,endedEarly:this.endedEarly})}
 static restore(json){try{const d=JSON.parse(json);const s=new SwimSeason({weeks:d.weeks});Object.assign(s,{week:d.week,sessions:d.sessions,levelIndex:d.levelIndex,streak:d.streak,endedEarly:d.endedEarly});return s}catch{return new SwimSeason()}}
}
