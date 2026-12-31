// Procedure-specific tabletop drills on the existing tissue field. All targets are synthetic.
import {PROCEDURES as original} from './operating-room-core.js';
const foundation=['scalpel','retractor','suction','cautery','clip'];
const profiles={
  abdominal_open:{accessMode:'open',safeForceEnvelopeN:[.8,3.2],tools:[...foundation,'pack_clamp','suture']},
  abdominal_lap:{accessMode:'laparoscopic',safeForceEnvelopeN:[.3,1.8],tools:['trocar_scope','grasper','hook_cautery','clip','suction']},
  abdominal_robotic:{accessMode:'robotic',safeForceEnvelopeN:[.2,1.4],tools:['trocar_scope','clutch','grasper','needle_driver','suction']},
  thoracic:{accessMode:'open',safeForceEnvelopeN:[.6,2.2],tools:[...foundation,'vascular_clamp']},
  vascular:{accessMode:'open',safeForceEnvelopeN:[.5,1.8],tools:[...foundation,'vascular_clamp','suture']}
};
const open='abdominal_open',lap='abdominal_lap',robot='abdominal_robotic';
const drills=[
  ['open_laparotomy','Laparotomy and exposure',open,'Trace a short midline path. Retract for exposure, place a simulated pack, then reconcile the count.','scalpel retractor pack_clamp'],
  ['bowel_resection','Bowel resection · closure station',open,'Expose the marked plane, clear the field, then link the two markers at the requested tension.','retractor suction suture suture'],
  ['trauma_packing','Trauma packing · count check',open,'Expose the field. Account for two virtual packs and return both before the handoff.','retractor pack_clamp pack_clamp'],
  ['lap_chole','Laparoscopic cholecystectomy',lap,'Use the port, retract and verify the simulated view before touching the clip target. Keep clear of the red disk.','grasper clip'],
  ['lap_appendectomy','Laparoscopic appendix station',lap,'Expose the first marker, then clear the second before placing a clip. The port reverses both lateral axes.','grasper suction clip'],
  ['lap_hernia','Ventral hernia · alignment',lap,'Use the inverted grasper to align two markers. Secure the third with the clip tool.','grasper grasper clip'],
  ['robotic_suture','Robotic closure',robot,'Align the console. Use the left grasper, then drive the two marks with the right hand. Check tension.','grasper needle_driver needle_driver'],
  ['robotic_colectomy','Robotic colectomy · transfer',robot,'Use the left arm for exposure, clear the view, then transfer control to the right driver.','grasper suction needle_driver'],
  ['robotic_pelvic','Robotic pelvic workspace',robot,'Practice two-hand handoff under a wrist limit. Recenter when the tip leaves the workspace.','grasper needle_driver grasper needle_driver'],
  ['thoracotomy','Thoracotomy · rib clearance','thoracic','Retract to establish clearance, then clear the field and apply the simulated clamp. Watch the oxygen trend.','retractor suction vascular_clamp'],
  ['aortic_control','Aortic field · control drill','vascular','Clear the view, expose the marked field, then control the simulated loss at the last target.','suction retractor vascular_clamp'],
  ['renal_control','Renal vessel · clamp control','vascular','Expose the field, use the clamp, then maintain control while linking the final two marks.','retractor vascular_clamp suture suture']
];
const names={abdominal_open:'Open abdominal',abdominal_lap:'Laparoscopic',abdominal_robotic:'Robotic console',thoracic:'Thoracic',vascular:'Vascular'};
export const EXTRA_PROCEDURES=drills.map(([id,name,track,goal,steps])=>({id,name,track,group:names[track],goal,steps:steps.split(' '),
  skills:[track===lap?'Port inversion':track===robot?'Clutch and wrist control':'Exposure and controlled contact','Target accuracy','Protected zone avoidance'],
  shape:track==='vascular'?'vessel':track==='thoracic'?'heart':'abdomen',view:'optical',color:track==='vascular'?0xa96868:0xd9867c}));
const oldTrack={incision:'cranial',hemostasis:'foundations',craniotomy:'cranial',laparotomy:open,cardiac:'cardiac',endovascular:'image_guided',ultrasound:'image_guided'};
export const PROCEDURE_PROFILES=Object.freeze(Object.fromEntries([...original,...EXTRA_PROCEDURES].map(p=>{
  const track=p.track||oldTrack[p.id],def=p.steps?profiles[track]:{accessMode:'open',tools:foundation,safeForceEnvelopeN:[.5,2]};
  const gates={requiresPneumo:!!p.steps&&[lap,robot].includes(track),fulcrumInverted:track===lap,clutchRequired:track===robot};
  return [p.id,{...p,...def,label:p.name,track,gates,defaultStep:gates.requiresPneumo?'insufflation_ports':p.steps?.[0]||p.id}];
})));
export function applyFulcrumKinematics(portMm,rawInputMm,enabled){
  if(!enabled)return [...rawInputMm];
  const [x,y,z]=portMm,[a,b,c]=rawInputMm;return [2*x-a,2*y-b,Math.max(z,c)];
}
const risky=t=>['scalpel','clip','hook_cautery','cautery','suture','vascular_clamp','needle_driver'].includes(t);
function deny(reason,hard=false){return {ok:false,reason,hard};}
export function validateProcedureAction(profile,s,t){
  if(!profile.tools.includes(t))return deny('Choose an instrument available for this exercise.');
  if(profile.gates.requiresPneumo&&t!=='trocar_scope'){
    if(!s.pneumoEstablished)return deny('Set up the training port first.');
    if(s.pressure!=null&&Math.abs(s.pressure-10)>2)return deny('Return the training pressure dial to the green range.');
  }
  if(profile.gates.clutchRequired&&s.outOfWorkspace&&t!=='clutch')return deny('Use the clutch to recenter the console.');
  if(profile.gates.clutchRequired&&Math.abs(s.roll)>60&&t!=='clutch')return deny('Wrist limit exceeded. Recenter the wrist.');
  if(profile.id==='lap_chole'&&risky(t)&&(!s.exposed||!s.viewVerified))return deny('The simulated view is unconfirmed. Expose the marker and verify the view.',true);
  if(profile.gates.clutchRequired&&(t==='needle_driver'&&s.hand!=='right'||t==='grasper'&&s.hand!=='left'))return deny('Use the left grasper or the right needle driver.');
  if(['suture','needle_driver'].includes(t)&&Math.abs(s.tension-5)>1)return deny('Match the simulated tension band before contact.');
  return {ok:true,reason:null};
}
export const ZONE={x:14,y:5,r:6};
export function crossesZone(a,b) {
  const dx=b[0]-a[0],dy=b[1]-a[1];
  const t=Math.max(0,Math.min(1,((ZONE.x-a[0])*dx+(ZONE.y-a[1])*dy)/(dx*dx+dy*dy||1)));
  return Math.hypot(a[0]+t*dx-ZONE.x,a[1]+t*dy-ZONE.y)<=ZONE.r;
}
export class MultiSpecialtyOrEngine {
  constructor(id,handoff={}){
    this.profile=PROCEDURE_PROFILES[id];if(!this.profile)throw Error('Unknown exercise');
    this.handoff={...handoff,procedure:id,track:this.profile.track};
    this.hapticConnected=false;
    const g=this.profile.gates;
    this.state={step:0,pneumoEstablished:false,pressure:10,roll:0,hand:'left',tension:5,
      outOfWorkspace:g.clutchRequired,exposed:false,viewVerified:false,packs:0,clamped:false,
      clock:0,noFlyBreaches:0,faults:0,overloads:0,contacts:0,started:false,arms:{left:null,right:null}};
  }
  get expected(){return this.profile.steps?.[this.state.step];}
  get target(){
    if(!this.expected)return null;
    return this.profile.id==='open_laparotomy'&&this.state.step===0?[0,-15]:
    [[-12,-8],[-8,12],[9,-10],[-15,4]][this.state.step%4];
  }
  get instruction(){
    const p=this.profile,s=this.state,g=p.gates;
    if(!p.steps)return p.goal;
    if(g.requiresPneumo&&!s.pneumoEstablished)return 'Select Set up port. The training dial should read 8 to 12 units.';
    if(g.clutchRequired&&s.outOfWorkspace)return 'Use Clutch to align the console.';
    if(g.requiresPneumo&&Math.abs(s.pressure-10)>2)return 'Set the pressure dial between 8 and 12 training units.';
    if(p.id==='lap_chole'&&s.exposed&&!s.viewVerified)return 'Face the field from above and verify the simulated view.';
    if(this.expected)return 'Step '+(s.step+1)+' of '+p.steps.length+'. '+this.expected.replaceAll('_',' ')+
      (g.clutchRequired&&this.expected==='needle_driver'?' with the right hand':g.clutchRequired&&this.expected==='grasper'?' with the left hand':'')+
      ' at the green marker.'+(g.fulcrumInverted?' Move the handle opposite the tip.':'')+(this.expected==='scalpel'?' Drag along the center line.':'');
    return s.packs?'Return '+s.packs+' remaining pack(s) before finishing.':'Targets complete. Select Finish for Howard’s review.';
  }
  problem(result){if(result.hard)this.state.noFlyBreaches++;else this.state.faults++;return result;}
  setup(action,angle=0){
    const s=this.state,p=this.profile;
    if(this.report)return deny('Reset to start a new attempt.');
    if(action==='trocar_scope'&&p.gates.requiresPneumo)s.pneumoEstablished=true;
    else if(action==='clutch'&&p.gates.clutchRequired&&s.pneumoEstablished){s.outOfWorkspace=false;s.roll=0;}
    else if(action==='return_pack'&&s.packs>0)s.packs--;
    else if(action==='verify'&&p.id==='lap_chole'&&s.exposed&&angle<=.9)s.viewVerified=true;
    else return this.problem(deny(action==='verify'?'Expose the field, then orbit closer to an overhead view.':'Complete the preceding setup step.'));
    return {ok:true};
  }
  contact(tool,point,from=null,angle=0){
    const p=this.profile,s=this.state;
    if(this.report)return deny('Reset before another attempt.');
    if(p.steps&&p.gates.clutchRequired&&Math.hypot(...point)>32)s.outOfWorkspace=true;
    const ok=validateProcedureAction(p,s,tool);if(!ok.ok)return this.problem(ok);
    if(p.steps&&crossesZone(from||point,point))return this.problem(deny('Protected zone. Contact blocked and recorded.',true));
    if(p.id==='lap_chole'&&risky(tool)&&angle>.9){s.viewVerified=false;return this.problem(deny('The viewing angle changed. Verify the view again.',true));}
    if(from)return {ok:true};
    if(p.steps){
      if(!this.expected)return deny(this.instruction);
      if(tool!==this.expected)return this.problem(deny('Check your sequence. '+this.instruction,risky(tool)&&!s.exposed&&this.expected!=='scalpel'));
      if(Math.hypot(point[0]-this.target[0],point[1]-this.target[1])>5)return this.problem(deny('The tip missed the green marker. Reposition it.'));
      if(tool==='grasper'||tool==='retractor')s.exposed=true;
      if(tool==='pack_clamp')s.packs++;
      if(tool==='vascular_clamp')s.clamped=true;
      if(p.gates.clutchRequired)s.arms[s.hand]=[...point];
      s.step++;
    }
    s.contacts++;s.started=true;return {ok:true};
  }
  update(dt,patient,force=0){
    const s=this.state,p=this.profile;if(this.report||!p.steps)return;
    if(s.started||s.pneumoEstablished)s.clock+=dt;
    if(force>p.safeForceEnvelopeN[1])s.overloads+=dt;
    if(s.started&&p.track==='vascular'&&!s.clamped)patient.loss+=dt*5;
    if(s.started&&p.track==='thoracic')patient.spo2-=Math.min(8,Math.floor(s.clock/5));
    const dip=(s.pneumoEstablished?Math.max(0,s.pressure-12)*2:0)+s.packs*2;
    patient.sys-=dip;patient.dia-=Math.floor(dip/2);
  }
  finishAndScore(m={}){
    if(this.report)return this.report;
    const s=this.state,p=this.profile;
    const goals={incision:m.cuts>0&&m.retracted,hemostasis:m.stopped>0,
      craniotomy:m.layersOpen&&m.cuts>0,laparotomy:m.cuts>0&&m.retracted,cardiac:m.cuts>0,
      endovascular:m.clips>0&&!m.cuts,ultrasound:m.retracted&&m.clips===1&&!m.offTarget};
    const done=p.steps?s.step===p.steps.length&&s.packs===0&&(p.id!=='open_laparotomy'||m.cuts>0):goals[p.id];
    const completed=!!(s.contacts&&done&&!m.bleeds&&!m.midline&&!m.offTarget&&!s.outOfWorkspace);
    const safe=!s.noFlyBreaches&&!m.blocked&&!m.midline;
    const checks=[
      {name:'Procedure goals',earned:completed?45:0,max:45},
      {name:'Protected areas',earned:s.contacts&&safe?25:0,max:25},
      {name:'Instrument control',earned:s.contacts?Math.max(0,15-5*s.faults-5*(m.burns||0)-Math.ceil(s.overloads)):0,max:15},
      {name:'Field and count',earned:s.contacts&&!m.bleeds&&!s.packs&&!m.offTarget?15:0,max:15}
    ];
    const osatsPct=checks.reduce((sum,r)=>sum+r.earned,0);
    const feedback=!safe?'Review protected areas and exposure before the next attempt.':!completed?'The task is incomplete. Review the required actions, count and remaining targets.':
      osatsPct<100?'Review the instrument controls and avoid extra contacts.':'You completed the simulated objectives.';
    return this.report={osatsPct,completed,noFlyBreaches:s.noFlyBreaches,checks,feedback};
  }
}
