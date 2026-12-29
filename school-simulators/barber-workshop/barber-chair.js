import * as T from './three.module.js';
import {COLS,ROWS,ZONES,initial,latch,power,indexChair,liftChair,viewCrown,selectRow,zone,sweep,summary,totals,liftOffset,guardClearance} from './barber-chair-core.js';
import {createBarberScene} from './barber-chair-model.js';
const $=id=>document.getElementById(id),canvas=$('view'), low=matchMedia('(max-width:760px)').matches||matchMedia('(prefers-reduced-motion:reduce)').matches;
let s=initial(),renderer,world,camera,model,observer,paused=false,frame=0,lastW=0,lastH=0,message='Latch the virtual cape to begin.';
const lengths=['','Short','Medium','Long'],cellEls=[];
for(let i=0;i<COLS*ROWS;i++){const el=document.createElement('span');$('cells').append(el);cellEls.push(el);}
function draw(){
 if(!renderer||paused||!model)return;
 const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
 if(w!==lastW||h!==lastH){renderer.setSize(w,h,false);lastW=w;lastH=h;}
 const v=s.crown?3.3:3.8,aspect=w/h;
 camera.left=-v*aspect/2;camera.right=v*aspect/2;camera.top=v/2;camera.bottom=-v/2;
 if(s.crown){camera.position.set(0,6.5,.65);camera.lookAt(0,2.1+liftOffset(s),0);}
 else{camera.position.set(0,2.8+liftOffset(s)*.4,5.8);camera.lookAt(.13,1.8+liftOffset(s)*.5,0);}
 camera.updateProjectionMatrix();model.sync(s,Number($('grade').value));renderer.render(world,camera);
 Object.assign(canvas.dataset,{frames:String(++frame),drawCalls:String(renderer.info.render.calls),triangles:String(renderer.info.render.triangles),instances:String(model.hair.count),quality:low?'low':'standard'});
}
function sync(){
 const i=zone(s),z=summary(s),a=totals(s);
 $('viewlabel').textContent=ZONES[i]+' · band '+(s.row+1);$('target').textContent='Target: '+lengths[z.target];
 $('coverage').textContent=z.match+'/48 matching · '+z.long+' long · '+z.short+' too short';
 $('totals').textContent=a.match+'/240 matching patches';$('position').value=String(s.position);$('position-value').textContent=s.position+'%';
 $('cape').disabled=s.cape;$('cape').textContent=s.cape?'Cape latched':'Latch virtual cape';
 $('lift').value=String(s.height);$('lift-value').textContent=String(s.height)+' / 4';
 $('row').value=String(s.row);$('crown').setAttribute('aria-pressed',String(s.crown));
 $('power').disabled=!s.cape||paused;$('power').textContent=s.enabled?'Tool engaged':'Tool parked';$('power').setAttribute('aria-pressed',String(s.enabled));$('status').textContent=message;
 for(let j=0;j<cellEls.length;j++){const n=s.values[i][j],k=n===z.target?'match':n>z.target?'long':'short',el=cellEls[j],r=Math.floor(j/COLS);el.className='cell '+k+(r===s.row?' active-band':'');el.textContent=k==='match'?'✓':k==='long'?'+':'−';el.title='Band '+(r+1)+', patch '+(j%COLS+1)+': '+k;el.setAttribute('aria-label',el.title);}
 Object.assign(canvas.dataset,{zone:String(i),row:String(s.row),height:String(s.height),position:String(s.position),powered:String(s.enabled),grade:$('grade').value,guardClearance:String(guardClearance(Number($('grade').value))),match:String(a.match),short:String(a.short)});
 draw();
}
function dispose(){model?.dispose();if(renderer){renderer.dispose();}renderer=model=world=camera=null;lastW=lastH=0;}
function init(){
 try{
  renderer=new T.WebGLRenderer({canvas,antialias:!low,powerPreference:low?'low-power':'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,low?1:1.25));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.1;
  renderer.shadowMap.enabled=!low;renderer.shadowMap.type=T.PCFSoftShadowMap;
  world=new T.Scene();world.background=new T.Color(0x34474a);camera=new T.OrthographicCamera(-2,2,2,-2,.1,30);
  world.add(new T.HemisphereLight(0xddeff9,0x77726b,2.1));
  const key=new T.DirectionalLight(0xffedda,3);key.position.set(3,6,4);key.castShadow=!low;key.shadow.mapSize.set(1024,1024);Object.assign(key.shadow.camera,{left:-3,right:3,top:5,bottom:-2});world.add(key);
  const fill=new T.DirectionalLight(0xb7e0ef,1.5);fill.position.set(-4,4,-3);world.add(fill);
  model=createBarberScene(T,{low});world.add(model.root);$('fallback').hidden=true;$('render-status').textContent='3D · event-driven';paused=false;draw();
 }catch{dispose();$('fallback').hidden=false;$('render-status').textContent='3D unavailable · control model only';paused=false;}
}
function advance(value){const r=sweep(s,value,Number($('grade').value));message=r.rejected?'Large or invalid step rejected. Park tool to reposition.':r.changed?r.changed+' patch(es) shortened.':r.contact?'Contact · no further shortening.':s.enabled?'No patch crossed.':'Tool parked · repositioned.';sync();}
$('cape').onclick=()=>{latch(s);message='Cape latched. Set a band and engage tool.';sync();};
$('power').onclick=()=>{power(s,!s.enabled);message=s.enabled?'Tool engaged · sweep in small steps.':'Tool parked.';sync();};
$('turn-left').onclick=()=>{indexChair(s,(s.index+3)%4);message='Chair indexed · tool parked.';sync();};
$('turn-right').onclick=()=>{indexChair(s,(s.index+1)%4);message='Chair indexed · tool parked.';sync();};
$('crown').onclick=()=>{viewCrown(s,!s.crown);message='View changed · tool parked.';sync();};
$('lift').oninput=e=>{liftChair(s,Number(e.target.value));message='Chair lift set · tool parked.';sync();};
$('row').onchange=e=>{selectRow(s,Number(e.target.value));message='Band changed · tool parked.';sync();};
$('grade').onchange=()=>{power(s,false);message='Length selected · tool parked.';sync();};
$('position').oninput=e=>advance(Number(e.target.value));
$('left-step').onclick=()=>advance(Math.max(0,s.position-5));$('right-step').onclick=()=>advance(Math.min(100,s.position+5));
function reset(preset=s.preset){s=initial(preset);message='Mannequin reset. Latch the virtual cape.';sync();}
$('preset').onchange=e=>reset(e.target.value);$('reset').onclick=()=>reset();
$('narrate').onclick=()=>{if('speechSynthesis'in window){speechSynthesis.cancel();speechSynthesis.speak(new SpeechSynthesisUtterance(message+' '+$('target').textContent));}else{message='Device narration unavailable; read the status and target.';sync();}};
$('export').onclick=()=>{const u=URL.createObjectURL(new Blob([JSON.stringify({schema:'blueback-mannequin-chair-v1',fictional:true,preset:s.preset,patches:s.values,totals:totals(s)},null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=u;a.download='blueback-mannequin-practice.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);};
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();paused=true;power(s,false);message='Graphics interrupted · tool parked.';$('render-status').textContent='3D interrupted · awaiting recovery';sync();});
canvas.addEventListener('webglcontextrestored',()=>{dispose();init();message='Graphics recovered · tool parked.';sync();});
addEventListener('blur',()=>{if(s.enabled){power(s,false);message='Focus lost · tool parked.';sync();}});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&s.enabled){power(s,false);message='View hidden · tool parked.';sync();}});
addEventListener('pagehide',e=>{power(s,false);window.speechSynthesis?.cancel();if(!e.persisted){observer?.disconnect();dispose();}});
addEventListener('pageshow',e=>{if(e.persisted){message='Resumed · tool parked.';sync();}});
init();observer=new ResizeObserver(draw);observer.observe(canvas);sync();
