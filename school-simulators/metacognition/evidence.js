import * as THREE from './three.module.js';
import {box,model,environment} from './practice3d-models.js';
import * as C from './evidence-core.js';
const $=id=>document.getElementById(id),canvas=$('view'),reduce=matchMedia('(prefers-reduced-motion: reduce)');
const actions=['insert','close','read','open','remove','accept','pause','resume'];
const stageNames={reference:'Reference calibration',check:'Independent reference check',A:'Test block A',B:'Test block B',final:'Final reference check'};
const instructions='Seat the block. Close the jaw to contact. Wait for the ready reading key after each contact settling interval; capture three readings. Open the jaw and remove the block, then accept the evidence. Repeat with the reference for preliminary verification, then measure A and B. Re-seat and measure the reference once more. A failed final check discards the batch and requires recalibration.';
let s=C.create(),renderer,scene,camera,jaw,digitalDisplay,blocks={},keys={},hits=[],ready=false,dirty=true,last=0,acc=0,frame=0,active=!document.hidden;
const fixed=-.75,baseY=1.53,fmt=x=>x===null||x===undefined?'—':(x/1000).toFixed(3);
function label(g,title,x,y,z,w=1,h=.25){
 const c=document.createElement('canvas');c.width=512;c.height=128;const ctx=c.getContext('2d');ctx.fillStyle='#152d3b';ctx.fillRect(0,0,512,128);ctx.strokeStyle='#80a4b4';ctx.lineWidth=5;ctx.strokeRect(3,3,506,122);ctx.fillStyle='#e6f3f5';ctx.font='bold 44px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(title,256,64,474);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const mesh=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:t,side:THREE.DoubleSide}));mesh.position.set(x,y,z);g.add(mesh);return mesh;
}
function metal(g,w,h,d,x,y,z,col=0x8da1ac){const o=box(g,w,h,d,x,y,z,col);o.material.metalness=.55;o.material.roughness=.32;return o}
function make(){
 renderer=new THREE.WebGLRenderer({canvas,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
 scene=new THREE.Scene();scene.background=new THREE.Color(0x243644);camera=new THREE.PerspectiveCamera(40,1,.1,80);scene.add(environment('reasoning'));scene.add(new THREE.HemisphereLight(0xe6f2ff,0x64554a,1.3));
 const lamp=new THREE.DirectionalLight(0xffebcf,2.25);lamp.position.set(-3,7,5);lamp.castShadow=true;lamp.shadow.mapSize.set(1024,1024);Object.assign(lamp.shadow.camera,{left:-4,right:4,top:4,bottom:-4,near:.5,far:18});lamp.shadow.normalBias=.015;scene.add(lamp);
 const table=model({model:'table'});table.scale.x=2.1;table.scale.z=1.9;scene.add(table);
 box(scene,3.3,.12,1.34,0,1.43,-.23,0x304653);metal(scene,2.45,.13,.42,.1,1.55,-.52);metal(scene,.18,.55,.49,fixed-.09,baseY+.275,-.04);
 // Clamp geometry faces coincide with the authored block ends at exact contact.
 jaw=new THREE.Group();metal(jaw,.18,.55,.49,.09,.275,0);metal(jaw,.36,.16,.48,.09,.05,-.43);scene.add(jaw);
 for(let i=0;i<=15;i++){const w=i%5===0?.026:.012;box(scene,w,.012,i%5===0?.10:.055,fixed+i*.1,1.622,-.48,0x192c36);}
 box(scene,1.5,.04,.42,0,1.51,-.04,0x4c6270);
 box(scene,4.0,.07,.50,0,1.405,.85,0x304653);
 const colors={reference:0xc1a471,A:0x749db6,B:0x7ba993};
 for(const [id,x] of Object.entries({reference:-2.05,A:0,B:2.05})){
  const g=new THREE.Group(),width=C.MODEL[id]/1000;
  metal(g,width,.30,.41,width/2,.15,0,colors[id]);
  box(g,width*.66,.014,.25,width/2,.307,0,0x354e5e);
  label(g,id==='reference'?'REF 1.00':id,width/2,.19,.211,Math.min(.6,width*.75),.18);
  scene.add(g);blocks[id]=g;g.userData.storage=[x-width/2,1.37,-1.08];
 }
 label(scene,'SINGLE-AXIS GAUGE',0,2.54,-.84,2.25,.34);
 box(scene,2.30,.56,.12,0,2.10,-.91,0x263b45);
 digitalDisplay=label(scene,'READY',0,2.10,-.83,2.12,.49);
 const labels=['SEAT','CLOSE','READ','OPEN','REMOVE','ACCEPT'];
 for(let i=0;i<6;i++){const a=actions[i],x=(i-2.5)*.65,z=.85;const key=box(scene,.59,.16,.47,x,1.52,z,0x375866);key.userData.action=a;hits.push(key);keys[a]=key;label(scene,labels[i],x,1.73,z+.22,.60,.20);}
 scene.traverse(o=>{if(o.isMesh&&o.material.isMeshStandardMaterial){o.castShadow=true;o.receiveShadow=true}});
 new ResizeObserver(()=>{dirty=true;draw()}).observe(canvas);
}
function draw(){if(!ready||!dirty)return;const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;const k=Math.max(1,1.38/camera.aspect);camera.position.set(0,4.55*k,6.6*k);camera.lookAt(0,1.50,-.15);camera.updateProjectionMatrix();renderer.render(scene,camera);dirty=false;}
function visuals(){if(!ready)return;jaw.position.set(fixed+s.gap/1000,baseY,-.04);
 for(const [id,g] of Object.entries(blocks)){if(s.seated===id)g.position.set(fixed,baseY,-.04);else g.position.set(...g.userData.storage);}
 for(const [a,key] of Object.entries(keys)){const on=C.allowed(s,a);key.material.color.setHex(on?0x4ca594:0x364651);key.material.emissive.setHex(on?0x12372b:0);}
 const data=C.summary(s,s.stage),tex=digitalDisplay.material.map,c=tex.image,ctx=c.getContext('2d');
 ctx.fillStyle='#0e242d';ctx.fillRect(0,0,512,128);ctx.strokeStyle='#7496a4';ctx.lineWidth=4;ctx.strokeRect(2,2,508,124);
 ctx.fillStyle='#b2c8d1';ctx.textAlign='center';ctx.font='bold 21px system-ui';ctx.fillText(s.complete?'VERIFIED EVIDENCE':s.dwell>0?'CONTACT — SETTLING':stageNames[s.stage].toUpperCase(),256,30,480);
 ctx.fillStyle='#a9f5d4';ctx.font='bold 46px monospace';ctx.fillText(data?'RAW '+fmt(data.rawMean):'GAP '+fmt(s.gap),256,85,475);tex.needsUpdate=true;
 dirty=true;
}
function sync(){const data=C.summary(s,s.stage);$('gap').textContent=fmt(s.gap)+' units';$('raw').textContent=data?fmt(data.rawMean)+' / '+fmt(data.spread)+' ('+data.count+'/3)':'—';$('corrected').textContent=fmt(data?.corrected);$('offset').textContent=fmt(s.offset);$('check').textContent=s.finalVerified&&s.complete?'Final check passed (classroom tolerance)':s.verified?'Pre-check passed; final pending':'Pending';$('failure').textContent=s.lastFailure?'Batch rejected: '+(s.lastFailure.stage==='final'?'final':'preliminary')+' check residual '+fmt(s.lastFailure.residual)+' units; '+s.lastFailure.discardedSamples+' sample readings discarded. '+(s.complete?'Replacement batch verified.':'Recalibrate and repeat.'):'No rejected batches.';$('ticks').textContent=String(s.tick);
 const prompt=s.complete?'Verified synthetic evidence ready.':stageNames[s.stage]+': '+(s.target!==null?(s.paused?'Motion paused.':'Jaw moving.') : s.seated===null?(data?.count===3?'Accept evidence.':'Seat block.') : s.gap===C.MODEL.open?(data?.count===3?'Remove block.':'Close jaw.') : data?.count===3?'Open jaw.':s.dwell>0?'Contact settling. Wait for reading key.':'Capture reading.');
 if($('feedback').textContent!==prompt)$('feedback').textContent=prompt;
 for(const a of actions)$(a).disabled=!ready||!C.allowed(s,a);$('export').disabled=!ready||!s.complete;$('reset').disabled=!ready;$('scenario').disabled=!ready;
}
function perform(a){if(!ready||!C.act(s,a))return;visuals();sync();draw();}
function loop(t){frame=0;if(!ready||!active)return;
 if(!last)last=t;acc=Math.min(acc+Math.max(0,t-last),100);last=t;let count=0,changed=false;
 const priorGap=s.gap,priorTarget=s.target,priorDwell=s.dwell;
 while(acc>=1000/60&&count++<6){acc-=1000/60;changed=C.tick(s)||changed}
 if(changed){sync();if((priorGap!==s.gap&&!reduce.matches)||priorTarget!==s.target||(priorDwell>0&&s.dwell===0)){visuals();draw();}}
 frame=requestAnimationFrame(loop);
}
function fail(){ready=false;cancelAnimationFrame(frame);frame=0;$('graphics').textContent='3D unavailable — exercise disabled. Reload to recover.';sync();}
for(const a of actions)$(a).addEventListener('click',()=>perform(a));
$('reset').addEventListener('click',()=>{if(!ready)return;s=C.create($('scenario').value);acc=0;visuals();sync();draw();});
$('export').addEventListener('click',()=>{if(!ready)return;const data=C.outcome(s);if(!data)return;const u=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=u;a.download='blueback-fictional-evidence.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);});
$('narrate').addEventListener('click',()=>{if('speechSynthesis'in window){speechSynthesis.cancel();speechSynthesis.speak(new SpeechSynthesisUtterance(instructions));}else $('feedback').textContent=instructions;});
canvas.addEventListener('pointerup',e=>{if(!ready)return;const r=canvas.getBoundingClientRect(),ray=new THREE.Raycaster();ray.setFromCamera(new THREE.Vector2(2*(e.clientX-r.left)/r.width-1,1-2*(e.clientY-r.top)/r.height),camera);const hit=ray.intersectObjects(hits,false)[0];if(hit)perform(hit.object.userData.action);});
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fail();});document.addEventListener('visibilitychange',()=>{active=!document.hidden;if(!active){cancelAnimationFrame(frame);frame=0;last=0;acc=0;}else if(ready&&!frame){last=0;frame=requestAnimationFrame(loop)}});window.addEventListener('pagehide',()=>{cancelAnimationFrame(frame);if('speechSynthesis'in window)speechSynthesis.cancel();});
try{make();ready=true;$('graphics').textContent='3D workspace ready';visuals();sync();draw();frame=requestAnimationFrame(loop);}catch(e){console.warn('3D unavailable',e.message);fail();}
