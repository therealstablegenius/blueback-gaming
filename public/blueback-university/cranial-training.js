// Deliberately synthetic case modifiers. The same seven access tasks run on every case.
export const CASES={
  standard:{label:'Standard parietotemporal',bone:6.5,adhesion:1,flow:1},
  subdural:{label:'Subdural hematoma · access exercise',bone:6.2,adhesion:1.15,flow:1.35},
  meningioma:{label:'Meningioma · access exercise',bone:6.9,adhesion:1.45,flow:1.2},
  pediatric:{label:'Pediatric thin-skull model',bone:3.6,adhesion:.9,flow:.8}
};
export const ZONES=[
  {name:'Meningeal branch',u:3.65,v:1.1,r:.51,phase:1},
  {name:'Transverse sinus',u:-3.5,v:-2.5,r:.55,phase:2},
  {name:'Sigmoid sinus',u:-4,v:-1.65,r:.46,phase:2},
  {name:'Eloquent cortex margin',u:-1.9,v:1.7,r:.53,phase:5}
];
export const FAULTS={none:'No timed event',sinus:'Simulated venous tear',swelling:'Simulated swelling alert',dura:'Simulated dura nick'};
const clamp=(x,min,max)=>Math.max(min,Math.min(x,max));
export function parseAssignment(search){
  const q=new URLSearchParams(search);
  return {key:Object.hasOwn(CASES,q.get('case'))?q.get('case'):'standard',seed:cohortSeed(q.get('seed')),
    fault:Object.hasOwn(FAULTS,q.get('fault'))?q.get('fault'):'none',after:clamp(Math.floor(Number(q.get('after'))||25),5,600)};
}
export function pressureFraction(type,value){
  return ['pen','touch'].includes(type)&&Number.isFinite(value)&&value>0&&value<=1&&!(type==='touch'&&value===.5)?value:null;
}
export class CaseRun{
  constructor(assignment){
    this.config=assignment;this.preset=CASES[assignment.key];this.events=[];this.last={};
    this.force=createForceGuardKit();this.hemo=createHemostasisKit();this.penalty=0;this.breaches=0;this.late=0;this.distress=0;this.hold=null;this.triggered=false;this.activeTime=0;
  }
  note(s,kind,text,quiet=0){
    if(s.time-(this.last[kind]??-Infinity)<quiet)return false;
    this.last[kind]=s.time;this.events.push({t:+s.time.toFixed(4),kind,text,u:+s.pos[0].toFixed(3),v:+s.pos[1].toFixed(3)});
    if(this.events.length>350)this.events.shift();return true;
  }
  inject(s,type){
    if(!Object.hasOwn(FAULTS,type)||type==='none'||this.hold||s.mode===3)return false;
    s.auto=false;s.cmd.engage=false;
    this.hold={type,start:s.time,deadline:s.time+12};
    if(type==='sinus')s.tissue.addBleeder(-1.45,.5,9,false);
    if(type==='dura')s.tissue.addBleeder(.5,-.35,4,true);
    if(type==='swelling')s.patient.s[4]=1;
    this.note(s,'crisis',FAULTS[type]);
    s.say('warn',FAULTS[type]+'. Pause the exercise and alert the simulation team.');
    return true;
  }
  respond(s){
    const a=this.hold;
    if(!a||s.mode===3)return false;
    if(a.type!=='swelling'&&![2,3].includes(s.tool)){s.say('warn','Select a simulation field-control tool before the team call.');return false;}
    s.cmd.engage=false;
    if(a.type==='swelling')s.patient.s[4]=0;
    this.note(s,'response','Team call after '+(s.time-a.start).toFixed(2)+' s');
    this.hold=null;s.say('info','Simulation team called. Review the field before proceeding.');return true;
  }
  step(s,T,A,lim,dt){
    if(s.phase||s.engaged||s.marks[0])this.activeTime+=dt;
    if(!this.triggered&&this.config.fault!=='none'&&this.activeTime>=this.config.after){
      if(this.inject(s,this.config.fault))this.triggered=true;
    }
    if(this.hold && !this.hold.late && s.time>this.hold.deadline){
      this.hold.late=true;this.late++;this.note(s,'delay','Response window missed');s.say('warn','Simulation response window missed. Call the team.');
    }
    const tool=s.tool===T.suction&&s.engaged?'suction':'';
    const nearPool=tool&&s.tissue.at(s.tissue.blood,s.pos[0],s.pos[1])>.001;
    const state=this.hemo.tick({dt,forceN:s.fn,drilling:s.tool===T.drill&&s.engaged&&s.assist.clutch,
      activeTool:tool,bleedRateMlPerSec:s.tissue.flow()/60,nearPool});
    if(state.clutchTripped&&!s.auto){
      s.needRelease=true;s.engaged=false;this.note(s,'clutch','Drill clutch disengaged',.6);
      s.say('warn','The simulation clutch tripped. Release the control before resuming.');
    }
    if(!s.engaged){this.inZone=false;this.guard=null;this.force.reset();return;}
    this.guard=this.force.evaluate(lim.unit==='N'?s.fn:s.cmd.level,lim.unit==='N'?s.fs:0,lim.lo,lim.hi);
    if(s.cmd.level>lim.hi*1.02 || (s.fn>lim.hi*1.02&&lim.unit==='N'))this.note(s,'force','Above the model input band',1);
    if(s.m.trem>1.6)this.note(s,'tremor','Tremor burst',1);
    if(s.frame%4||s.fn<.05||![T.scalpel,T.cautery,T.saw,T.drill,T.retractor].includes(s.tool))return;
    const [u,v]=s.pos;
    const zone=ZONES.find(z=>s.phase>=z.phase&&Math.hypot(u-z.u,v-z.v)<z.r);
    if(zone&&!this.inZone){
      this.breaches++;this.penalty+=zone===ZONES[0]?1.8:zone===ZONES[3]?1.5:2.5;this.note(s,'zone',zone.name+' proximity');s.say('warn','Teaching overlay. '+zone.name+' proximity recorded.');
    }
    this.inZone=!!zone;
    const cutting=s.tool===T.scalpel||s.tool===T.saw;
    let off=false;
    if(cutting){A.nearest(s.tool===T.scalpel?A.INCISION:A.KERF,u,v);off=A.nearest.d>.64;}
    if(cutting||s.tool===T.retractor){
      const risk=off||s.fs>.5||s.m.tear>45||s.tension>3.4;
      this.distress=clamp(this.distress+(risk?1:-1)*dt*4,0,2);
      if(this.distress>.22&&Math.abs(u)<4.8&&Math.abs(v)<4.8&&
        !s.tissue.bleeders.some(b=>b.on&&Math.hypot(b.u-u,b.v-v)<.8)&&
        s.tissue.bleeders.length<32&&this.note(s,'shear','High strain or corridor deviation',2)){
        this.distress=0;s.tissue.addBleeder(u,v,4+s.fs,s.phase>=5);
        s.tissue.bleeders.at(-1).injury=true;s.tissue.stamp(s.tissue.blood,u,v,.5,()=>.95);
        s.say('warn','Simulated surface injury. Clear the pool and control the marked source before advancing.');
      }
    }
  }
}
export function domains(s,result){
  const m=s.m,run=s.training,stage=s.manualEnd?s.stopAt:s.done?7:Math.min(s.phase,6),clip=v=>clamp(v,0,5);
  return [
    ['Respect for tissue',clip(result.rows[0][1]-run.breaches)],
    ['Time and motion',result.rows[4][1]],
    ['Instrument handling',clip((result.rows[1][1]+result.rows[2][1])/2-.12*m.wrong)],
    ['Flow of operation',clip(5*stage/7-run.late-(run.hold?1:0))],
    ['Knowledge of procedure',clip(5*stage/7-.25*m.wrong)]
  ];
}
export function assessmentHistory(row){
  return new Promise((resolve,reject)=>{
    if(!globalThis.indexedDB){reject(Error('No local database'));return;}
    const req=indexedDB.open('blueback_cranial_practice_v1',1);
    req.onupgradeneeded=()=>req.result.createObjectStore('runs',{autoIncrement:true});
    req.onerror=req.onblocked=()=>reject(Error('Local history unavailable'));
    req.onsuccess=()=>{
      const db=req.result,tx=db.transaction('runs','readwrite'),store=tx.objectStore('runs');
      const rows=store.getAll();store.add(row);
      tx.oncomplete=()=>{db.close();resolve(rows.result.filter(r=>r.key===row.key&&r.assisted===row.assisted));};
      tx.onabort=()=>{db.close();reject(Error('Local history unavailable'));};
    };
  });
}
export function deviceControls({ui,get,update}){
  let device=null,listener=null,signal=null,when=0;
  function unlink(){
    if(device){device.removeEventListener('inputreport',listener);device.close().catch(()=>{});}
    signal=null;device=null;ui('deviceState').textContent='Pointer and slider available.';
  }
  ui('linkHid').onclick=async()=>{
    if(device){unlink();return;}
    if(!navigator.hid){ui('deviceState').textContent='WebHID unavailable. Use the slider, pen or gamepad.';return;}
    try{
      const [chosen]=await navigator.hid.requestDevice({filters:[{usagePage:1,usage:8},{usagePage:1,usage:4},{usagePage:1,usage:5}]});
      if(!chosen)return;
      await chosen.open();device=chosen;
      listener=e=>{
        const offset=Number(ui('hidByte').value);
        if(!Number.isInteger(offset)||offset<0||offset>=e.data.byteLength || e.reportId!==Number(ui('hidReport').value))return;
        signal=e.data.getUint8(offset)/255;when=performance.now();
      };
      device.addEventListener('inputreport',listener);
      ui('deviceState').textContent='Controller connected. Press Connect again to disconnect.';
    }catch{ui('deviceState').textContent='No compatible controller connected.';}
  };
  navigator.hid?.addEventListener('disconnect',e=>{if(e.device===device)unlink();});
  addEventListener('pagehide',unlink);
  return ()=>{
    const sim=get();if(!sim?.cmd.engage || sim.auto||document.hidden)return;
    if(device&&signal!==null&&performance.now()-when<400){update(signal,'WebHID');return;}
    if(!ui('pad').checked)return;
    try{
      const pad=Array.from(navigator.getGamepads?.()||[]).find(p=>p?.connected&&p.mapping==='standard');
      if(pad?.buttons[7])update(clamp(pad.buttons[7].value,0,1),'Gamepad');
    }catch{ui('pad').checked=false;ui('deviceState').textContent='Gamepad access unavailable.';}
  };
}
export function createForceGuardKit({minN=1.5,maxN=4.5,windowSize=24}={}){
  const ring=new Float32Array(clamp(Math.round(windowSize),2,512));let n=0,idx=0;
  const value={};
  return {reset(){n=idx=0;},evaluate(force,shear=0,lo=minN,hi=maxN){
    ring[idx]=force;idx=(idx+1)%ring.length;n=Math.min(n+1,ring.length);
    let sum=0;
    for(let i=1;i<n;i++)sum+=Math.abs(ring[(idx+ring.length-i)%ring.length]-ring[(idx+ring.length-i-1)%ring.length]);
    value.instability=sum/Math.max(n-1,1);
    value.outOfBand=force<lo||force>hi;
    value.tearRisk=clamp(Math.max(0,force-hi)*.22+Math.abs(shear)*.14+value.instability*.4,0,1);
    return value;
  }};
}
export function createHemostasisKit({maxSafeBleedMl=180,autoClutchForceN=7.5}={}){
  const state={};
  function reset(){Object.assign(state,{pool:0,bleedMl:0,criticalBleed:false,clutchTripped:false});}
  reset();
  return {state,reset,tick({dt,forceN,drilling,activeTool,bleedRateMlPerSec,nearPool=false}){
    const added=Math.max(0,bleedRateMlPerSec*dt);
    // Suction changes the visible pool, never the cumulative loss.
    state.bleedMl+=added;
    state.pool=Math.max(0,state.pool+added-(activeTool==='suction'&&nearPool?18*dt:0));
    state.clutchTripped=drilling&&forceN>=autoClutchForceN;
    state.criticalBleed=state.pool>=maxSafeBleedMl;
    return state;
  }};
}
export function createRadarHazardKit(svg,project){
  const ns='http://www.w3.org/2000/svg';
  function mount(){
    if(!svg||svg.querySelector('[data-bb-hazards]'))return;
    const g=document.createElementNS(ns,'g');g.dataset.bbHazards='1';
    for(const [i,z] of ZONES.entries()){
      const c=document.createElementNS(ns,'circle'),[x,y]=project(z.u,z.v).split(' ');
      const attrs={cx:x,cy:y,r:z.r,fill:'#f5495a55',stroke:'#ff7e87','stroke-width':'.12','stroke-dasharray':'.25 .1'};
      for(const [k,val] of Object.entries(attrs))c.setAttribute(k,val);
      const title=document.createElementNS(ns,'title');title.textContent=z.name;c.append(title);g.append(c);
      const label=document.createElementNS(ns,'text');label.setAttribute('x',x);label.setAttribute('y',y);
      label.setAttribute('font-size','.68');label.setAttribute('fill','#fff');label.textContent=['MMA','TS','SS','EC'][i];g.append(label);
    }
    const dot=document.createElementNS(ns,'circle');dot.id='radarTip';dot.setAttribute('r','.20');dot.setAttribute('fill','#55ffd0');g.append(dot);
    svg.append(g);
  }
  return {mount,checkProximity:(u,v)=>ZONES.filter(z=>Math.hypot(u-z.u,v-z.v)<=z.r),hazards:ZONES};
}
export function cohortSeed(value){
  const s=String(value||'1989').slice(0,64);
  if(/^\d+$/.test(s)&&Number(s)>0&&Number(s)<=2147483647)return Number(s);
  let v=2166136261;
  for(const ch of s)v=Math.imul(v^ch.charCodeAt(0),16777619);
  return (v&0x7fffffff)||1989;
}
