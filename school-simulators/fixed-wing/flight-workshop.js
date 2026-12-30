import * as THREE from './three.module.js';
import {solo} from './motor-pool.js';
import {create,start,pause,resume,advance,freeze,restore,attitude,record,horizonTransform,instrument} from './flight-workshop-core.js';
const $=id=>document.getElementById(id),canvas=$('view');
let c=create(),ready=false,pageAway=false,renderer,scene,camera,rig,panel,yoke,lever,displayCtx,displayTexture,statusLamp,lastLamp='',lastStamp=null,raf=0,observer,lastRead='',lastPanel='';
const held=new Map(),bindings=[['Power +','KeyR'],['Power −','KeyF'],['Pitch up','KeyS'],['Pitch down','KeyW'],['Roll left','KeyA'],['Roll right','KeyD'],['Yaw left','KeyQ'],['Yaw right','KeyE']];
const codes=new Set(bindings.map(x=>x[1]));
function refreshHeld(){for(const b of $('controls').children)b.classList.toggle('active',[...held.values()].includes(b.dataset.key));}
function clear(){held.clear();refreshHeld();}
function setHeld(token,code){if(ready&&!pageAway&&c.mode==='running'){held.set(token,code);refreshHeld();}}
function release(token,code){if(code!==undefined&&held.get(token)!==code)return;held.delete(token);refreshHeld();}
for(const [name,code] of bindings){const b=document.createElement('button');b.textContent=name;b.dataset.key=code;b.setAttribute('aria-label',name+' ('+code.slice(-1)+')');b.disabled=true;$('controls').append(b);
 // A continuous command belongs to one captured pointer or one physical key.
 // Multiple touch contacts are intentional; do not require isPrimary.
 b.addEventListener('pointerdown',e=>{const token='p'+e.pointerId;if(!ready||pageAway||c.mode!=='running'||e.button!==0||held.has(token))return;e.preventDefault();
  try{b.setPointerCapture(e.pointerId);}catch{return;}setHeld(token,code);});
 for(const event of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(event,e=>release('p'+e.pointerId,code));
 // The primary mouse/pen button can be released during a chord without pointerup.
 b.addEventListener('pointermove',e=>{if((e.buttons&1)===0)release('p'+e.pointerId,code);});
 const buttonKey=e=>e.code==='Space'||e.code==='Enter';
 b.addEventListener('keydown',e=>{if(buttonKey(e)){e.preventDefault();if(!e.repeat)setHeld('b'+code+':'+e.code,code);}});
 b.addEventListener('keyup',e=>{if(buttonKey(e)){e.preventDefault();release('b'+code+':'+e.code,code);}});
 b.addEventListener('blur',()=>{release('b'+code+':Space',code);release('b'+code+':Enter',code);});
}
function command(){const values=new Set(held.values()),axis=(a,b)=>+values.has(a)-+values.has(b);return {pitch:axis('KeyS','KeyW'),roll:axis('KeyD','KeyA'),rudder:axis('KeyE','KeyQ'),power:axis('KeyR','KeyF')};}
addEventListener('keydown',e=>{if(document.activeElement===canvas&&codes.has(e.code)){e.preventDefault();if(!e.repeat)setHeld('k'+e.code,e.code);}});
addEventListener('keyup',e=>release('k'+e.code));canvas.addEventListener('blur',clear);
function suspend(){clear();pause(c);lastStamp=null;metrics();}
addEventListener('blur',suspend);document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend();});
function controlStatus(){const blocked=!ready||pageAway;for(const b of $('controls').children)b.disabled=blocked||c.mode!=='running';
 $('start').disabled=blocked||c.mode!=='ready';$('pause').disabled=blocked||c.mode!=='running';$('resume').disabled=blocked||c.mode!=='paused';$('reset').disabled=blocked;$('freeze').disabled=blocked||c.mode!=='running'||!!c.frozen;$('restore').disabled=blocked||!c.frozen;$('export').disabled=blocked||c.tick===0;
}
function action(fn,focus=false){if(!ready||pageAway)return;clear();fn(c);lastStamp=null;metrics();if(focus)canvas.focus();}
$('start').onclick=()=>action(start,true);$('pause').onclick=()=>action(pause);$('resume').onclick=()=>action(resume,true);$('reset').onclick=()=>action(()=>{c=create();});$('freeze').onclick=()=>action(freeze);$('restore').onclick=()=>action(restore);
$('narrate').onclick=()=>{if('speechSynthesis'in window){speechSynthesis.cancel();speechSynthesis.speak(new SpeechSynthesisUtterance($('narration').textContent));}};
$('export').onclick=()=>{if(!ready||pageAway||!c.tick)return;const url=URL.createObjectURL(new Blob([JSON.stringify(record(c),null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='blueback-fixed-wing-session.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
const rad=180/Math.PI,deg=x=>Math.round(x*rad),pair=s=>deg(s.pitch)+'° / '+deg(s.roll)+'°';
function metrics(){const s=c.state,i=instrument(c),d=attitude(c),values=[c.tick,Math.round(s.speed*1.94384)+' kt',Math.round(s.y)+' m',Math.round(s.throttle*100)+'%',((deg(s.yaw)%360+360)%360)+'°',pair(s),pair(d),String(i.measurementTick),String(i.deliveryTick),Math.round(i.ageTicks*1000/60)+' ms'];
 const k=values.join('|')+c.mode+i.status+ready+pageAway;if(k===lastRead)return;lastRead=k;
 ['ticks','speed','height','power','heading','truth','display','sample-tick','delivery-tick','sample-age'].forEach((id,i)=>{$(id).textContent=values[i]});
 const status=({ready:'Ready · airborne setup',running:'Running · synthetic',paused:'Paused · resume explicitly',stopped:'Classroom envelope reached · reset'})[c.mode];if($('mode').textContent!==status)$('mode').textContent=status;
 const fault=i.status==='stale-held'?'SIMULATED STALE — held sample; reference continues.':i.status==='held'?'SIMULATED FREEZE — held sample; reference continues.':'Sampled attitude · synthetic 12 Hz, 3-tick delivery delay after initialization.';if($('fault').textContent!==fault)$('fault').textContent=fault;if(c.mode==='stopped')clear();controlStatus();
}
function material(color,roughness=.65,metalness=.05){return new THREE.MeshStandardMaterial({color,roughness,metalness});}
function box(parent,w,h,d,x,y,z,mat){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);parent.add(m);return m;}
function bar(parent,a,b,r,mat){const p=new THREE.Vector3(...a),q=new THREE.Vector3(...b),v=q.clone().sub(p);const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,v.length(),12),mat);m.position.copy(p.add(q).multiplyScalar(.5));m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize());parent.add(m);return m;}
function makePanel(){panel=new THREE.Group();panel.position.set(0,.21,-.25);camera.add(panel);const dark=material(0x38444c,.84),edge=material(0x697c81,.36,.5),grip=material(0x142025,.92),silver=material(0xa1b3b6,.45,.65);
 box(panel,2.7,.65,.23,0,-.75,-1.75,dark);box(panel,2.78,.095,.31,0,-.405,-1.73,edge);
 for(const x of [-1,1]){bar(panel,[x*1.18,-.37,-1.78],[x*.9,.9,-1.78],.034,dark);box(panel,.18,.16,.08,x*.88,-.62,-1.615,edge);}
 const fill=new THREE.PointLight(0xd8e8ff,1.3,4,1.5);fill.position.set(0,.25,-.8);panel.add(fill);const screen=document.createElement('canvas');screen.width=768;screen.height=256;displayCtx=screen.getContext('2d');displayTexture=new THREE.CanvasTexture(screen);displayTexture.colorSpace=THREE.SRGBColorSpace;box(panel,1.62,.52,.06,0,-.71,-1.60,edge);const mesh=new THREE.Mesh(new THREE.PlaneGeometry(1.54,.47),new THREE.MeshBasicMaterial({map:displayTexture}));mesh.position.set(0,-.71,-1.565);panel.add(mesh);
 // Original bezel and simulated sample-status annunciator, outside the attitude screen.
 box(panel,.20,.12,.055,.96,-.58,-1.59,edge);statusLamp=material(0x17443c,.32,.05);statusLamp.emissive.setHex(0x31c69c);statusLamp.emissiveIntensity=.75;
 box(panel,.145,.065,.028,.96,-.58,-1.548,statusLamp);
 yoke=new THREE.Group();yoke.position.set(-.15,-1.02,-1.28);panel.add(yoke);bar(yoke,[-.31,0,0],[.31,0,0],.036,silver);
 for(const x of [-.31,.31])bar(yoke,[x,-.08,0],[x,.15,0],.045,grip);box(yoke,.17,.12,.16,0,0,0,dark);
 // Stationary visual steering-column support; original yoke pivot and grip motion remain unchanged.
 bar(panel,[-.15,-1.02,-1.675],[-.15,-1.02,-1.28],.028,silver).name="yoke-steering-column";
 lever=new THREE.Group();lever.position.set(.87,-.97,-1.53);panel.add(lever);bar(lever,[0,0,0],[0,.24,0],.026,silver);box(lever,.13,.08,.12,0,.24,0,grip);
}
function paintPanel(){const s=c.state,d=attitude(c),i=instrument(c);if(lastLamp!==i.status){lastLamp=i.status;const color=i.status==='stale-held'?0xff775f:i.status==='held'?0xffbd5e:0x31c69c;statusLamp.emissive.setHex(color);statusLamp.color.setHex(color);}
 // Update label on sample/status changes, not on every tick solely to animate age.
 const key=[Math.round(s.speed*2),Math.round(s.y),Math.round(s.throttle*100),deg(s.yaw),i.sequence,i.status].join('|');if(key===lastPanel)return;lastPanel=key;
 const g=displayCtx;g.fillStyle='#0a1822';g.fillRect(0,0,768,256);g.save();g.beginPath();g.rect(276,18,216,220);g.clip();g.translate(384,128);const h=horizonTransform(d);g.rotate(h.clockwiseRad);g.translate(0,h.downPx);g.fillStyle='#347ca3';g.fillRect(-370,-390,740,390);g.fillStyle='#94633e';g.fillRect(-370,0,740,390);g.strokeStyle='#f5f2e6';g.lineWidth=3;g.beginPath();g.moveTo(-300,0);g.lineTo(300,0);g.stroke();for(let i=-3;i<=3;i++)if(i){g.beginPath();g.moveTo(-42,i*29);g.lineTo(42,i*29);g.stroke();}g.restore();g.strokeStyle='#e7f1ea';g.strokeRect(276,18,216,220);g.strokeStyle='#f3de85';g.lineWidth=5;g.beginPath();g.moveTo(330,128);g.lineTo(366,128);g.lineTo(384,144);g.lineTo(402,128);g.lineTo(438,128);g.stroke();
 function label(x,y,name,value){g.fillStyle='#a6c9d4';g.font='bold 17px system-ui';g.fillText(name,x,y);g.fillStyle='#f2f8f7';g.font='bold 36px monospace';g.fillText(value,x,y+43);}
 label(20,40,'MODEL SPEED',Math.round(s.speed*1.94384)+' kt');label(20,143,'POWER',Math.round(s.throttle*100)+'%');label(526,40,'MODEL HEIGHT',Math.round(s.y)+' m');label(526,143,'HEADING',String((deg(s.yaw)%360+360)%360).padStart(3,'0')+'°');
 if(d.frozen){g.fillStyle=i.status==='stale-held'?'#ff917d':'#ffcc74';g.font='bold 19px system-ui';g.fillText(i.status==='stale-held'?'SIM STALE':'SIM FREEZE',320,42);}
 g.fillStyle=i.status==='stale-held'?'#ff917d':i.status==='held'?'#ffcc74':'#8ee6ce';g.font='bold 12px monospace';g.textAlign='center';g.fillText('SIM SAMPLE '+i.measurementTick+'  /  DELIVERY '+i.deliveryTick,384,251);g.textAlign='start';displayTexture.needsUpdate=true;
}
const offset=new THREE.Vector3(),turn=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),Math.PI);
function pose(){const s=c.state;rig.position.set(s.x,s.y,s.z);rig.rotation.set(-s.pitch,s.yaw,-s.roll,'YXZ');const cockpit=$('camera').value==='cockpit';rig.visible=!cockpit;panel.visible=cockpit;
 if(cockpit){offset.set(0,1.5,1.05).applyQuaternion(rig.quaternion);camera.position.copy(rig.position).add(offset);camera.quaternion.copy(rig.quaternion).multiply(turn);camera.fov=canvas.clientWidth/canvas.clientHeight<1.45?78:61;}
 else{offset.set(-12*Math.sin(s.yaw),6,-12*Math.cos(s.yaw));camera.position.copy(rig.position).add(offset);camera.up.set(0,1,0);camera.lookAt(s.x,s.y+1.4,s.z);camera.fov=52;}
 camera.updateProjectionMatrix();yoke.rotation.z=-s.roll*.48;yoke.rotation.x=-s.pitch*.65;lever.rotation.x=(s.throttle-.5)*.9;paintPanel();
}
function resize(){if(!ready)return;const r=canvas.getBoundingClientRect();renderer.setSize(Math.max(1,r.width),Math.max(1,r.height),false);camera.aspect=r.width/Math.max(1,r.height);camera.updateProjectionMatrix();}
function unavailable(){ready=false;suspend();$('graphics').textContent='3D unavailable · reload to restart';$('graphics').setAttribute('aria-invalid','true');controlStatus();cancelAnimationFrame(raf);observer?.disconnect();}
function frame(now){if(!ready||pageAway)return;const stamp=Math.round(now*1000),u=command();if(lastStamp!==null&&!document.hidden)advance(c,stamp-lastStamp,u);lastStamp=stamp;pose();metrics();renderer.render(scene,camera);raf=requestAnimationFrame(frame);}
try{renderer=new THREE.WebGLRenderer({canvas,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.25));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;scene=new THREE.Scene();scene.background=new THREE.Color(0xa8c9df);scene.fog=new THREE.FogExp2(0xa8c9df,.00037);camera=new THREE.PerspectiveCamera(61,1,.05,2400);scene.add(camera);scene.add(new THREE.HemisphereLight(0xe4f5ff,0x59746a,2.05));const light=new THREE.DirectionalLight(0xfff0d6,2.2);light.position.set(-80,160,60);scene.add(light);
 const field=material(0x557b57),road=material(0x56616a),stripe=material(0xe8e0c6),roof=material(0x71828d),wall=material(0xa6b0ab),meadow=material(0x71915f);
 box(scene,2800,.3,2800,0,-.16,0,field);box(scene,34,.08,700,0,.02,280,road);for(let z=-30;z<620;z+=24)box(scene,.8,.035,12,0,.09,z,stripe);
 for(const x of [-16,16])box(scene,.3,.05,690,x,.07,280,stripe);box(scene,145,.07,95,95,.02,70,road);
 for(let i=0;i<5;i++){box(scene,25,12,30,102,6,-5+i*33,wall);box(scene,28,.7,32,102,12.3,-5+i*33,roof);}
 for(let i=0;i<12;i++){let x=(i%2?1:-1)*(240+(i*37)%430),z=-220+(i*103)%1000;box(scene,110,.06,93,x,.01,z,meadow);}
 rig=solo('plane',0x216c98,{detail:true,shadow:false});scene.add(rig);makePanel();ready=true;$('graphics').textContent='3D workspace ready';observer=new ResizeObserver(resize);observer.observe(canvas);resize();canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();unavailable();});metrics();raf=requestAnimationFrame(frame);
}catch(e){unavailable();}
// A cached history entry keeps its graphics resources, but not held input or elapsed time.
addEventListener('pagehide',e=>{if(pageAway)return;pageAway=true;suspend();cancelAnimationFrame(raf);observer?.disconnect();
 if('speechSynthesis'in window)speechSynthesis.cancel();
 if(!e.persisted){ready=false;renderer?.dispose();}});
addEventListener('pageshow',e=>{if(!e.persisted||!pageAway||!ready)return;pageAway=false;lastStamp=null;
 observer?.observe(canvas);resize();metrics();raf=requestAnimationFrame(frame);});
