import * as THREE from './three.module.js';
import {solo} from './motor-pool.js';
import {initial,step,pose,STATIONS,R} from './preflight-workshop-core.js';
import {createWorkshop} from './preflight-workshop-model.js';
const $=id=>document.getElementById(id),canvas=$('view'),buttons=[...document.querySelectorAll('[data-action]')];
const synth=window.speechSynthesis;
let voice=null;
function chooseVoice(){voice=synth?.getVoices?.().find(v=>v.localService&&v.lang.toLowerCase().startsWith('en'))||null;$('narrate').disabled=!voice;$('audio-state').textContent=voice?'Optional local device voice. No audio starts automatically.':'Written guidance is always available. Local voice unavailable.'}
if(synth&&'SpeechSynthesisUtterance' in window){chooseVoice();synth.addEventListener('voiceschanged',chooseVoice);}
$('narrate').addEventListener('click',()=>{if(!voice)return;synth.cancel();const u=new SpeechSynthesisUtterance(['Fictional inspection workshop.', 'Ring position '+$('angle').textContent,'Emitter height '+$('height').textContent,'Aim '+$('aim').textContent,$('board').textContent,$('bias').textContent,$('result').textContent].join('. '));u.voice=voice;u.onerror=()=>{$('audio-state').textContent='Voice failed. Written guidance remains available.'};synth.speak(u);});
let state=initial(),renderer,scene,camera,room,ready=false,resize,ground,disposed=false;
function text(){
 const p=pose(state),st=STATIONS.find(t=>t.index===state.index),r=state.result;
 $('angle').textContent=state.index*15+'°';$('height').textContent=p.height.toFixed(2)+' m';
 $('aim').textContent=(state.aim>0?'+':'')+state.aim+'°';
 $('board').textContent=st?st.name+' / '+st.height.toFixed(2)+' m':'Between boards';
 $('bias').textContent=state.bias?'+0.25 m injected':'Nominal';$('fault').setAttribute('aria-pressed',String(state.bias));
 $('result').textContent=r?.kind==='measured'?'SIM reading '+r.reading.toFixed(2)+' m · geometric reference '+r.truth.toFixed(2)+' m · reflector offset '+(r.offset*1000).toFixed(0)+' mm':r?.message||'Align at a board and capture.';
 $('records').textContent=Object.keys(state.records).length?Object.entries(state.records).map(([k,v])=>STATIONS.find(t=>t.index===v.station).name.split(' · ')[0]+' '+(k.endsWith(':biased')?'bias':'nominal')+': '+(v.kind==='missing'?'unavailable':v.reading.toFixed(2)+' m')).join(' | '):'None captured.';
}
function graphicsReady(){
 if(!ready)return false;
 try{if(renderer.getContext().isContextLost()){blocked('3D interrupted · reload');return false}}
 catch{blocked('3D unavailable');return false}
 return true;
}
function draw(){if(!graphicsReady())return;const start=performance.now();room.update(state);
 const p=pose(state),aspect=canvas.clientWidth/Math.max(1,canvas.clientHeight);
 renderer.setSize(canvas.clientWidth,canvas.clientHeight,false);camera.aspect=aspect;
 if($('camera').value==='wide'){
   const f=Math.max(1,1/aspect);camera.position.set(10*f,15*f,19*f);camera.lookAt(0,.8,0);
 }else if($('camera').value==='sensor'){const a=p.angle;camera.position.set((R+1.2)*Math.sin(a)+2.3*Math.cos(a),p.height+.48,(R+1.2)*Math.cos(a)-2.3*Math.sin(a));camera.lookAt((R-.85)*Math.sin(a),p.height,(R-.85)*Math.cos(a));
 }else{const a=p.angle;camera.position.set((R+4.7)*Math.sin(a)+2.1*Math.cos(a),3.1,(R+4.7)*Math.cos(a)-2.1*Math.sin(a));camera.lookAt((R-.65)*Math.sin(a),1.2,(R-.65)*Math.cos(a));}
 camera.updateProjectionMatrix();renderer.render(scene,camera);
 Object.assign(canvas.dataset,{drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles,submitMs:(performance.now()-start).toFixed(3),cartX:p.x,cartZ:p.z,mastHeight:p.height,aimDegrees:state.aim,beamEndX:room.beam.visible?state.result.hit.x:'',beamEndY:room.beam.visible?state.result.hit.y:'',beamEndZ:room.beam.visible?state.result.hit.z:'',inner:p.inner,outer:p.outer,beam:String(room.beam.visible)});
}
function command(action){if(!graphicsReady())return;state=step(state,action);text();draw()}
function blocked(message){ready=false;$('graphics').textContent=message;$('fallback').hidden=false;buttons.forEach(b=>b.disabled=true);$('camera').disabled=true;}
try{
 renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'low-power'});renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.6));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
 scene=new THREE.Scene();scene.background=new THREE.Color(0x233643);camera=new THREE.PerspectiveCamera(48,1,.1,250);
 scene.add(new THREE.HemisphereLight(0xe0f4ff,0x69706a,2.35));const sun=new THREE.DirectionalLight(0xffebd0,3.2);sun.position.set(6,12,9);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-15,right:15,top:15,bottom:-15,near:.1,far:35});sun.shadow.normalBias=.025;scene.add(sun);const fill=new THREE.DirectionalLight(0x98caff,1.2);fill.position.set(-7,5,-8);scene.add(fill);
 ground=new THREE.Mesh(new THREE.PlaneGeometry(60,60),new THREE.MeshStandardMaterial({color:0x58666b,roughness:.92}));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);const grid=new THREE.GridHelper(46,46,0x64767c,0x48585f);grid.position.y=.007;scene.add(grid);
 room=createWorkshop(THREE,solo);scene.add(room.root);ready=true;$('graphics').textContent='3D ready · indexed cart';text();draw();
 resize=new ResizeObserver(draw);resize.observe(canvas);
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();blocked('3D interrupted · reload')});
}catch(e){blocked('3D unavailable');console.warn('Workshop graphics unavailable',e.message)}
buttons.forEach(b=>b.addEventListener('click',()=>command(b.dataset.action)));$('camera').addEventListener('change',draw);
canvas.addEventListener('keydown',e=>{const action={KeyA:'ccw',KeyD:'cw',KeyW:'raise',KeyS:'lower',KeyQ:'aim-left',KeyE:'aim-right',Enter:'capture'}[e.code];if(action){e.preventDefault();if(!e.repeat)command(action)}});
addEventListener('pagehide',e=>{if(e.persisted||disposed)return;disposed=true;ready=false;synth?.cancel();synth?.removeEventListener?.('voiceschanged',chooseVoice);resize?.disconnect();room?.dispose();scene?.traverse(o=>{o.geometry?.dispose();o.material?.dispose?.()});renderer?.dispose()});
