import * as T from '../three.module.js';
import {initial,prepare,power,select,move,summary,allSummary,ZONES,PRESETS,createBarberScene} from './simkit-barber-sweep-model.js';
const $=id=>document.getElementById(id),canvas=$('view');
let s=initial(),renderer,world,camera,model,frame=0,observer,paused=false;
const low=matchMedia('(max-width:760px)').matches||matchMedia('(prefers-reduced-motion:reduce)').matches;
const lengths=['','Short','Medium','Long'];
let message='Prepare the virtual station to begin.';
function render(){
  if(!renderer||paused||!model)return;
  model.sync(s);const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
  renderer.setSize(w,h,false);const v=3.65;camera.left=-v*w/h/2;camera.right=v*w/h/2;camera.top=v/2;camera.bottom=-v/2;
  const theta=s.zone*Math.PI/2;
  if(s.zone===4){camera.position.set(0,6,.8);camera.lookAt(0,2.1,0);}
  else {camera.position.set(Math.sin(theta)*5,3.05,Math.cos(theta)*5);camera.lookAt(0,1.65,0);}
  camera.updateProjectionMatrix();renderer.render(world,camera);
  const d=canvas.dataset;d.frames=String(++frame);d.drawCalls=String(renderer.info.render.calls);d.triangles=String(renderer.info.render.triangles);d.instances=String(model.hair.count);d.quality=low?'low':'standard';
}
function sync(){
  const z=summary(s),a=allSummary(s);$('viewlabel').textContent=ZONES[s.zone]+' view';$('target').textContent='Target: '+lengths[z.target];
  $('coverage').textContent=z.match+'/12 matching · '+z.long+' long · '+z.short+' too short';
  $('totals').textContent=a.match+'/60 matching across all areas';$('position').value=String(s.position);$('position-value').textContent=s.position+'%';
  $('prepare').disabled=s.ready;$('prepare').textContent=s.ready?'Station prepared':'Prepare virtual station';$('power').disabled=!s.ready||paused;$('power').textContent=s.enabled?'Tool on':'Tool off';$('power').setAttribute('aria-pressed',String(s.enabled));$('status').textContent=message;
  for(const [i,b] of Array.from($('zones').children).entries())b.setAttribute('aria-pressed',String(i===s.zone));
  $('cells').replaceChildren(...s.values[s.zone].map((n,i)=>{const el=document.createElement('span');const k=n===z.target?'match':n>z.target?'long':'short';el.className='cell '+k;el.textContent=k==='match'?'✓':k==='long'?'+':'−';el.setAttribute('aria-label','Segment '+(i+1)+': '+k);el.title='Segment '+(i+1)+': '+k;return el;}));
  canvas.dataset.zone=String(s.zone);canvas.dataset.position=String(s.position);render();
}
function dispose(){if(model)model.dispose();if(renderer)renderer.dispose();model=renderer=null;world=null;}
function init(){
  try{
    renderer=new T.WebGLRenderer({canvas,antialias:!low,powerPreference:low?'low-power':'high-performance'});
    renderer.setPixelRatio(Math.min(devicePixelRatio,low?1:1.5));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
    renderer.shadowMap.enabled=!low;renderer.shadowMap.type=T.PCFSoftShadowMap;
    world=new T.Scene();world.background=new T.Color(0x293c40);camera=new T.OrthographicCamera(-2,2,2,-2,.1,30);
    world.add(new T.HemisphereLight(0xc7e4ed,0x6c4f3d,2.1));
    const key=new T.DirectionalLight(0xffe5ce,3.2);key.position.set(3,6,4);key.castShadow=!low;key.shadow.mapSize.set(1024,1024);key.shadow.camera.left=-2;key.shadow.camera.right=2;key.shadow.camera.top=4;key.shadow.camera.bottom=-2;world.add(key);
    const fill=new T.DirectionalLight(0xb3dbf0,1.5);fill.position.set(-3,4,-4);world.add(fill);
    model=createBarberScene(T,{low});world.add(model.root);$('fallback').hidden=true;$('render-status').textContent='3D · event-driven';paused=false;render();
  }catch(e){dispose();$('fallback').hidden=false;$('render-status').textContent='Written exercise · no WebGL';paused=false;}
}
for (const [i,name] of ZONES.entries()){const b=document.createElement('button');b.textContent=name;b.addEventListener('click',()=>{select(s,i);message='Area selected · tool off.';sync();});$('zones').append(b);}
function advance(value){const r=move(s,value,Number($('grade').value));message=r.changed?r.changed+' segment(s) shortened.':r.contact?'Contact · no further shortening.':s.enabled?'Repositioned · no segment contact.':'Tool off · repositioned.';sync();}
$('prepare').onclick=()=>{prepare(s);message='Virtual station ready. Select length and turn on the tool.';sync();};
$('power').onclick=()=>{power(s,!s.enabled);message=s.enabled?'Tool on. Sweep across segment centers.':'Tool off.';sync();};
$('position').oninput=e=>advance(Number(e.target.value));$('left-step').onclick=()=>advance(Math.max(0,s.position-5));$('right-step').onclick=()=>advance(Math.min(100,s.position+5));
$('preset').onchange=e=>{s=initial(e.target.value);message='New pattern · station reset.';sync();};
$('reset').onclick=()=>{s=initial(s.preset);message='Mannequin reset.';sync();};
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();paused=true;power(s,false);message='3D context lost. Tool stopped; local state retained.';$('render-status').textContent='3D interrupted';$('fallback').hidden=false;sync();});
canvas.addEventListener('webglcontextrestored',()=>{paused=false;$('fallback').hidden=true;$('render-status').textContent='3D restored · event-driven';message='3D restored; tool remains off.';sync();});
document.addEventListener('visibilitychange',()=>{if(document.hidden){power(s,false);message='Tool stopped when page hidden.';sync();}});
window.addEventListener('pagehide',()=>{power(s,false);dispose();observer?.disconnect();});
window.addEventListener('pageshow',e=>{if(e.persisted){init();observer?.observe(canvas);sync();}});
init();observer=new ResizeObserver(()=>render());observer.observe(canvas);sync();
