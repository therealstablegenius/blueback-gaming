import * as THREE from './three.module.js';
import {model} from './practice3d-models.js';
import {DT,M,createRun,start,pause,throttle,turn,record,step,limbPose,report} from './swim-core.js';
const $=id=>document.querySelector('#'+id),canvas=$('view'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
const ids=['start','pause','drive','turn','record','reset','overview','detail','export'];
const instructions='Start the fictional model, toggle propulsion to coast, resume, stop at the far marker, turn, return and record. This is not swimming instruction.';
let s=createRun(),ready=false,active=!document.hidden,detail=false,dirty=true,raf=0,last=0,acc=0,lastUI=0,scene,renderer,camera,avatar,observer,limbs=[];
const material=(color,roughness=.65,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
function box(g,w,h,d,x,y,z,m){const a=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);a.position.set(x,y,z);g.add(a);return a;}
function limb(g,r,m){const o=new THREE.Mesh(new THREE.CapsuleGeometry(r,1,4,8),m);g.add(o);return o;}
const unit=new THREE.Vector3(0,1,0),a=new THREE.Vector3(),b=new THREE.Vector3(),v=new THREE.Vector3();
function connect(o,p,q){a.fromArray(p);b.fromArray(q);v.subVectors(b,a);o.position.copy(a).addScaledVector(v,.5);o.scale.y=v.length()/(1+o.geometry.parameters.radius*2);o.quaternion.setFromUnitVectors(unit,v.normalize());}
function msg(t){if($('feedback').textContent!==t)$('feedback').textContent=t;}
function ui(){
 for(const [id,value] of Object.entries({speed:s.v.toFixed(3),distance:s.distance.toFixed(3),lengths:s.lengths+' / 2',time:s.t.toFixed(2),position:s.x.toFixed(3),phase:s.phase}))$(id).textContent=value;
 $('start').disabled=!ready||!['ready','paused'].includes(s.phase);$('start').textContent=s.phase==='paused'?'Resume motion':'Start motion';
 $('pause').disabled=!ready||s.phase!=='travel';$('drive').disabled=!ready||!['ready','travel','paused'].includes(s.phase);$('drive').setAttribute('aria-pressed',String(s.drive));$('drive').textContent=s.drive?'Propulsion on':'Coasting';
 $('turn').disabled=!ready||s.phase!=='turn';$('record').disabled=!ready||s.phase!=='review';for(const id of ['reset','overview','detail','export'])$(id).disabled=!ready;
 $('objective').textContent=({ready:s.lengths?'Start the return length.':'Start propulsion, then travel to the far turn marker.',travel:'Toggle propulsion to observe fictional resistance.',paused:'Motion paused. Resume when ready.',turn:'Far marker reached. Turn the mannequin to return.',review:'Both lengths completed. Record the round trip.',complete:'Round trip recorded.',fault:'Model stopped. Reset to retry.'})[s.phase];
}
function build(){
 scene=new THREE.Scene();scene.background=new THREE.Color(0xb4cbd3);camera=new THREE.PerspectiveCamera(44,1,.1,60);renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'low-power'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;
 scene.add(new THREE.HemisphereLight(0xe4f8ff,0x43677b,2));const key=new THREE.DirectionalLight(0xffeed2,2.45);key.position.set(-4,9,5);scene.add(key);const fill=new THREE.DirectionalLight(0x9edcff,.8);fill.position.set(6,4,-3);scene.add(fill);
 const tile=material(0xe4e5df),basin=material(0x3297b3,.37),line=material(0x124b6c),edge=material(0x50747d),yellow=material(0xe5ba51);
 box(scene,10,.2,4.8,0,-.66,0,tile);box(scene,8,.18,2.8,0,-.49,0,basin);box(scene,8,.025,.09,0,-.385,0,line);
 for(const x of [-4.08,4.08])box(scene,.16,.65,3.1,x,-.23,0,edge);
 for(const z of [-1.48,1.48]){box(scene,8,.55,.16,0,-.24,z,edge);for(let x=-3.9;x<4;x+=.26)box(scene,.20,.10,.10,x,.05,z,yellow);}
 for(const x of [-M.maxX,M.maxX]){box(scene,.10,.025,2.72,x,-.38,0,yellow);box(scene,.12,.10,.52,x,.11,-1.82,yellow);}
 // Transparent uncalibrated surface plane; no hydrodynamic claim.
 const water=new THREE.Mesh(new THREE.PlaneGeometry(8,2.8),new THREE.MeshPhysicalMaterial({color:0x60c4df,roughness:.23,transparent:true,opacity:.22,depthWrite:false,side:THREE.DoubleSide}));water.rotation.x=-Math.PI/2;water.position.y=-.05;scene.add(water);
 avatar=model({model:'swimmer'});const old=avatar.children.slice(2,6);old.forEach(o=>avatar.remove(o));const skin=old[0].material,suit=old[1].material;
 for(const side of [-1,1])for(const leg of [false,true]){const m=leg?suit:skin;limbs.push({side,leg,upper:limb(avatar,.095,m),lower:limb(avatar,.08,m)});}
 avatar.scale.setScalar(M.scale);scene.add(avatar);observer=new ResizeObserver(()=>{if(ready)resize();});observer.observe(canvas);resize();
}
function resize(){const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();dirty=true;}
function draw(){avatar.position.set(s.x,-.08,0);avatar.rotation.y=s.dir>0?-Math.PI/2:Math.PI/2;for(const l of limbs){const p=limbPose(s.strokeDistance,l.side,l.leg);connect(l.upper,p.root,p.joint);connect(l.lower,p.joint,p.end);}
 const k=camera.aspect<.95?1.48:1;
 if(detail){camera.position.set(s.x+1.8*k,2.8*k,3.2*k);camera.lookAt(s.x,.05,0);}else{camera.position.set(1.7*k,7.4*k,9.1*k);camera.lookAt(0,-.15,0);}
 renderer.render(scene,camera);dirty=false;}
function loop(t){if(!ready)return;raf=requestAnimationFrame(loop);const elapsed=last?Math.min(.1,(t-last)/1000):0;last=t;
 if(active&&s.phase==='travel'){acc+=elapsed;let n=0;while(acc>=DT&&n++<6){step(s);acc-=DT;if(s.phase!=='travel'){dirty=true;break;}}if(!reduced.matches)dirty=true;}else acc=0;
 if(t-lastUI>100){ui();lastUI=t;if(reduced.matches&&active&&s.phase==='travel')dirty=true;}
 if(dirty)draw();}
function unavailable(){ready=false;cancelAnimationFrame(raf);observer?.disconnect();ids.forEach(id=>$(id).disabled=true);$('graphics').textContent='3D workspace unavailable';msg('Controls and export disabled. Reload to retry.');}
try{build();ready=true;resize();draw();$('graphics').textContent='3D workspace ready';ui();raf=requestAnimationFrame(loop);}catch{unavailable();}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();unavailable();});
function stopClock(){active=false;last=acc=0;}function resumeClock(){active=!document.hidden&&document.hasFocus();last=acc=0;}
window.addEventListener('blur',stopClock);window.addEventListener('focus',resumeClock);document.addEventListener('visibilitychange',()=>document.hidden?stopClock():resumeClock());reduced.addEventListener('change',()=>dirty=true);
function act(fn){if(ready&&fn()){dirty=true;last=acc=0;ui();}}
$('start').onclick=()=>act(()=>start(s));$('pause').onclick=()=>act(()=>pause(s));$('drive').onclick=()=>act(()=>throttle(s,!s.drive));$('turn').onclick=()=>act(()=>turn(s));$('record').onclick=()=>act(()=>record(s));
$('reset').onclick=()=>act(()=>{s=createRun();detail=false;return true;});$('overview').onclick=()=>{detail=false;dirty=true;};$('detail').onclick=()=>{detail=true;dirty=true;};
$('narrate').onclick=()=>{msg(instructions);if('speechSynthesis'in window){speechSynthesis.cancel();speechSynthesis.speak(new SpeechSynthesisUtterance(instructions));}};
$('export').onclick=()=>{if(!ready)return;const a=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify(report(s),null,2)],{type:'application/json'}));a.href=url;a.download='aquatic-motion.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
window.addEventListener('pagehide',()=>{cancelAnimationFrame(raf);observer?.disconnect();if('speechSynthesis'in window)speechSynthesis.cancel();renderer?.dispose();});window.addEventListener('pageshow',e=>{if(e.persisted)location.reload();});
