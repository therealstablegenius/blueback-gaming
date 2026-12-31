import {MultiSpecialtyOrEngine,applyFulcrumKinematics,ZONE} from './or-procedures.js';
import {attachOrAddon,buildSuiteUrl,readSuiteHandoff,mountLedger} from './blueback-sim-addon.js';
import {noteFor} from './anatomy-landmark-patch.js';
import {liveVoice} from './lab-audio.js';
const $=id=>document.getElementById(id);
const names={trocar_scope:'Set up port',clutch:'Clutch',return_pack:'Return pack',verify:'Verify view',
  pack_clamp:'Pack clamp',hook_cautery:'Hook',needle_driver:'Needle driver',vascular_clamp:'Vascular clamp'};
const base={grasper:'retractor',hook_cautery:'cautery',vascular_clamp:'clip'};
const describe=tool=>names[tool]||tool[0].toUpperCase()+tool.slice(1);
export function setupRoom({THREE,scene,controls,toolChosen,log,toast}) {
  const speech=liveVoice($('speak'),$('announce')),handoff=readSuiteHandoff(),note=noteFor(new URLSearchParams(location.search));
  mountLedger($('transcript'));
  $('region').textContent=note;$('region').hidden=!note;
  const circle=(hole,r,color)=>{
    const dot=new THREE.Mesh(new THREE.RingGeometry(hole/20,r/20,42),new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide,transparent:true,opacity:.78,depthTest:false,depthWrite:false}));
    dot.rotation.x=-Math.PI/2;dot.renderOrder=4;scene.add(dot);return dot;
  };
  const zone=circle(0,ZONE.r,0xe33642),target=circle(4,5,0x45ffb2),port=circle(.6,2,0x9ee2ff);
  const arms=[circle(1,2,0xffce5e),circle(1,2,0x69b5ff)];
  let engine,field,selected,locked=false;
  const angle=()=>controls.getPolarAngle();
  function mark(obj,point){
    obj.visible=!!point;
    if(point){const x=point[0]/20,z=point[1]/20;obj.position.set(x,field.h(x,z)+.04,z);}
  }
  function refresh(msg){
    const s=engine.state;
    mark(target,engine.target);mark(arms[0],s.arms.left);mark(arms[1],s.arms.right);
    $('nextStep').textContent=engine.instruction;
    $('packs').textContent='Packs in field '+s.packs+' · Protected zone contacts '+s.noFlyBreaches;
    $('roll').value=s.roll;
    if(msg)speech.say(msg);
  }
  function button(el,label,fn){
    const b=document.createElement('button');b.className='b';b.textContent=label;b.type='button';b.onclick=fn;el.append(b);return b;
  }
  function tell(text){toast(text);speech.say(text);}
  function select(raw,b){
    if(locked)return;
    selected=raw;toolChosen(base[raw]||raw);
    for(const el of $('instruments').children){el.classList.toggle('on',el===b);el.setAttribute('aria-pressed',String(el===b));}
    speech.say(describe(raw)+' selected. '+engine.instruction);
  }
  function load(p,terrain){
    engine=attachOrAddon(new MultiSpecialtyOrEngine(p.id,handoff));field=terrain;locked=false;
    const profile=engine.profile,s=engine.state,g=profile.gates;
    $('choose').open=false;$('setup').replaceChildren();$('instruments').replaceChildren();
    $('training').hidden=!profile.steps;
    mark(zone,profile.steps?[ZONE.x,ZONE.y]:null);mark(port,g.fulcrumInverted?[0,0]:null);
    for(const [id,show] of Object.entries({pressure:g.requiresPneumo,hand:g.clutchRequired,roll:g.clutchRequired,
       tension:profile.steps?.some(t=>t==='suture'||t==='needle_driver')})){
      const input=$(id);input.parentElement.hidden=!show;input.value=s[id];
      const out=input.parentElement.querySelector('output');if(out)out.value=s[id];
      input.oninput=()=>{if(locked)return;s[id]=id==='hand'?input.value:+input.value;if(out)out.value=s[id];refresh();};
      input.onchange=()=>{log(id);speech.say(id+' '+s[id]+'. '+engine.instruction);};
    }
    const setup=$('setup');
    function setupButton(action){
      button(setup,describe(action),()=>{
        if(locked)return;
        const result=engine.setup(action,angle());log(action);
        if(!result.ok)tell(result.reason);
        refresh(result.ok?describe(action)+'. '+engine.instruction:null);
        if(action==='clutch')$('rollval').value=s.roll;
      });
    }
    for(const t of profile.tools){
      if(['trocar_scope','clutch'].includes(t)){setupButton(t);continue;}
      const b=button($('instruments'),describe(t),()=>select(t,b));b.dataset.tool=t;
    }
    if(p.id==='lap_chole')setupButton('verify');
    if(profile.steps?.includes('pack_clamp'))setupButton('return_pack');
    const initial=$('instruments').firstElementChild;select(initial.dataset.tool,initial);
    const context={from:'or',track:profile.track,procedure:p.id,proc:p.id===handoff.procedure?handoff.proc:null};
    for(const [id,page,hash] of [['bodyLink','anatomy',''],['monitorLink','ekg','monitor'],['leadsLink','ekg','leads']])
      $(id).href=buildSuiteUrl('./'+page+'.html',context,hash);
    $('cranialLink').href=buildSuiteUrl('./cranial.html',{from:'or',procedure:'craniotomy',track:'cranial',proc:null});
    try{history.replaceState(null,'',buildSuiteUrl('./operating-room.html',{procedure:p.id,track:profile.track,proc:context.proc}));}catch{}
    refresh(p.name+'. '+p.goal+' '+p.skills.join('. ')+'. '+(p.steps?'The green ring is your target. The red disk is protected. '+engine.instruction:'Drag on the simulated tissue to practice. ')+note);
  }
  function point(pt){
    if(!engine.profile.gates.fulcrumInverted)return pt;
    const [x,z]=applyFulcrumKinematics([0,0,0],[20*pt.x,20*pt.z,0],true);
    pt.set(x/20,field.h(x/20,z/20),z/20);return pt;
  }
  function contact(h,prior){
    const pos=p=>[p.x*20,p.z*20],res=engine.contact(selected,pos(h),prior?pos(prior):null,angle());
    if(!res.ok){log('blocked_'+selected);tell(res.reason);refresh();return false;}
    if(!prior){if(selected==='retractor'||selected==='grasper')engine.state.retracted=true;
      locked=true;refresh(engine.profile.steps?engine.instruction:null);}
    return true;
  }
  function finish(metrics,haptics){
    if(engine.report)return engine.report;
    engine.hapticConnected=haptics;
    const report=engine.finishAndScore({...metrics,retracted:engine.state.retracted});
    speech.say('Howard. '+report.osatsPct+' out of one hundred. '+report.feedback+
      (haptics?'':' Mouse or touch practice is marked assisted.')+' '+report.checks.map(c=>c.name+' '+c.earned+' of '+c.max).join('. '));
    return report;
  }
  return {load,contact,point,finish,get engine(){return engine;},get selected(){return selected;},
    unlock(){locked=false;},say:t=>speech.say(t)};
}
