import * as THREE from './three.module.js';
import {model} from './practice3d-models.js';
import {DT,MODEL,createRun,toggle,injectFault,step,canRecord,record,report} from './metalwork-core.js';
const $=id=>document.getElementById(id),canvas=$('view');
let run=createRun(),scene,camera,renderer,zones,indicator,ready=false,visible=!document.hidden,raf=0,last=0,acc=0,lastUI=0,close=false,frozen=null,observer,dirty=true,utterance=null;
const feedback=s=>$('feedback').textContent=s;
const write=(id,text)=>{if($(id).textContent!==text)$(id).textContent=text;};
function ui(){
 const sample=frozen||run;
 for(const [id,key] of [['zoneA','a'],['zoneB','b'],['input','energyIn'],['loss','energyOut']])$(id).textContent=sample[key].toFixed(3);
 $('source').textContent=run.source?'Disable virtual source':'Enable virtual source';
 $('source').setAttribute('aria-pressed',String(run.source));
 $('source').disabled=!ready||run.fault||run.recorded||run.tick>=MODEL.maxTicks;
 $('record').disabled=!ready||!canRecord(run);
 $('fault').disabled=!ready||run.fault||run.recorded;
 for(const id of ['reset','export','camera','narrate'])$(id).disabled=!ready;
 write('objective',run.recorded?'Experiment recorded. Reset to repeat.':run.fault?'Sensor fault: readings frozen; reset required.':run.tick>=MODEL.maxTicks?'Experiment time limit reached. Reset to retry.':!run.gradientSeen?'Enable the virtual source until the two zones show a distinct gradient.':run.source?'Gradient observed. Disable the virtual source.':'Observe equalization and energy loss, then record the settled virtual state.');
}
const material=(color,roughness=.55,metalness=.12)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
function add(geo,mat,x,y,z){const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);scene.add(m);return m;}
function box(w,h,d,x,y,z,mat){return add(new THREE.BoxGeometry(w,h,d),mat,x,y,z);}
function ring(r,t,x,y,z,mat){const m=add(new THREE.TorusGeometry(r,t,10,48),mat,x,y,z);m.rotation.x=-Math.PI/2;return m;}
const low=new THREE.Color(0x246f96),high=new THREE.Color(0xffad52);
function zoneLabel(letter,x,z){const c=document.createElement('canvas');c.width=128;c.height=128;const g=c.getContext('2d');g.fillStyle='#16282d';g.fillRect(0,0,128,128);g.strokeStyle='#b6e6d9';g.lineWidth=8;g.strokeRect(8,8,112,112);g.font='bold 80px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle='#e8f8ef';g.fillText(letter,64,70);const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;const label=add(new THREE.PlaneGeometry(.22,.22),new THREE.MeshBasicMaterial({map:tex}),x,1.89,z);label.rotation.x=-Math.PI/2;}
function build(){
 scene=new THREE.Scene();scene.background=new THREE.Color(0x26363d);
 camera=new THREE.PerspectiveCamera(38,1,.05,80);
 renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'low-power'});
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
 scene.add(new THREE.HemisphereLight(0xe7f5ff,0x3c4543,2.0));let key=new THREE.DirectionalLight(0xffe3be,2.65);key.position.set(-4,7,6);scene.add(key);let fill=new THREE.DirectionalLight(0x9edffc,1.4);fill.position.set(5,4,-5);scene.add(fill);
 const floor=material(0x465453,.95),wall=material(0x637077,.94),steel=material(0x7e8e94,.34,.65),rubber=material(0x253238,.85),copper=material(0xc38b59,.36,.55);
 box(20,.12,20,0,-.06,0,floor);box(20,6,.16,0,3,-4.7,wall);
 for(let x=-8;x<=8;x+=2)box(.018,.008,16,x,.004,0,rubber);
 box(5.5,.24,2.75,0,1.27,0,steel);for(let x of [-2.35,2.35])for(let z of [-1.04,1.04])box(.20,1.2,.2,x,.64,z,rubber);
 box(3.2,.14,2.0,-.38,1.48,0,rubber);box(2.9,.15,1.76,-.38,1.62,0,steel);
 // Original decorative plate: circular medallion with rounded rim, paired virtual zones.
 const plate=add(new THREE.CylinderGeometry(.87,.87,.10,64),steel,-.38,1.78,0);ring(.79,.037,-.38,1.85,0,copper);
 zones=[];
 for(let i=0;i<2;i++){let m=material(0x246f96,.42,.36);let g=new THREE.CylinderGeometry(.72,.72,.028,48,1,false,i*Math.PI,Math.PI);let zone=add(g,m,-.38,1.85,0);zones.push(zone);ring(.17,.018,-.38+(i===0?.37:-.37),1.879,0,copper);}
 zoneLabel('A',-.38+.37,0);zoneLabel('B',-.38-.37,0);
 // Raised ornamental stud and center divider aid spatial orientation.
 add(new THREE.CylinderGeometry(.085,.085,.04,20),copper,-.38,1.905,0);
 box(.022,.035,1.42,-.38,1.875,0,copper);
 const anvil=model({model:'anvil'});anvil.scale.setScalar(.48);anvil.position.set(1.9,1.40,-.32);scene.add(anvil);
 box(.65,.30,.50,1.9,1.55,.83,rubber);indicator=add(new THREE.CylinderGeometry(.10,.10,.038,24),material(0x495a5f),1.9,1.72,.83);
 resize();view();
}
function view(){dirty=true;camera.position.set(...(close?[.8,4.7,2.0]:[4.9,5.7,7.3]));camera.lookAt(close?-.38:0,close?1.75:1.2,0);$('camera').setAttribute('aria-pressed',String(close));$('camera').textContent=close?'Wide view':'Close view';}
function resize(){if(!renderer)return;dirty=true;let w=canvas.clientWidth,h=canvas.clientHeight;if(w&&h){renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}}
function draw(){for(const [i,key] of [[0,'a'],[1,'b']]){const t=Math.min(1,run[key]/2);zones[i].material.color.copy(low).lerp(high,t);zones[i].material.emissive.copy(high).multiplyScalar(t*.25);}indicator.material.color.setHex(run.fault?0xd06345:run.source?0xa2eac3:0x495a5f);indicator.material.emissive.setHex(run.fault?0x411409:run.source?0x22553a:0);renderer.render(scene,camera);}
function loop(now){raf=0;if(!ready||!visible)return;if(last)acc+=Math.min(.1,Math.max(0,(now-last)/1000));last=now;for(let i=0;i<6&&acc>=DT;i++,acc-=DT){if((run.source||run.tick>0)&&step(run))dirty=true;}if(now-lastUI>=125){ui();lastUI=now;}if(dirty){draw();dirty=false;}raf=requestAnimationFrame(loop);}
function resume(){if(ready&&visible&&!raf){last=0;acc=0;raf=requestAnimationFrame(loop);}}
function pause(){cancelAnimationFrame(raf);raf=0;last=0;acc=0;}
$('source').onclick=()=>{if(toggle(run)){dirty=true;feedback(run.source?'Virtual source enabled.':'Virtual source disabled.');ui();}};
$('fault').onclick=()=>{if(injectFault(run)){dirty=true;frozen={...run};feedback('Sensor fault injected. Credit blocked until reset.');ui();}};
$('record').onclick=()=>{if(record(run)){feedback('Virtual experiment recorded.');ui();}};
$('reset').onclick=()=>{run=createRun();frozen=null;dirty=true;feedback('Bench reset.');ui();};
$('narrate').onclick=()=>{const speech=window.speechSynthesis;const voice=speech?.getVoices().find(v=>v.localService&&v.lang.startsWith('en'));if(!voice){feedback('No local English narration voice is available; read the objective above.');return;}if(utterance)speech.cancel();utterance=new SpeechSynthesisUtterance($('objective').textContent);utterance.voice=voice;utterance.onend=utterance.onerror=()=>{utterance=null;};speech.speak(utterance);};
$('camera').onclick=()=>{close=!close;view();};
$('export').onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(report(run),null,2)],{type:'application/json'}));let a=document.createElement('a');a.href=url;a.download='metalwork-virtual-evidence.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
document.addEventListener('visibilitychange',()=>{visible=!document.hidden;if(visible)resume();else pause();});
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();ready=false;pause();run.source=false;feedback('Graphics context lost. Virtual source disabled; awaiting recovery.');ui();});
canvas.addEventListener('webglcontextrestored',()=>{ready=true;dirty=true;feedback('Graphics restored; source remains disabled.');ui();resume();});
addEventListener('pagehide',e=>{pause();if(utterance)window.speechSynthesis?.cancel();if(e.persisted)return;observer?.disconnect();scene?.traverse(o=>{if(o.isMesh){o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material]){m.map?.dispose();m.dispose();}}});renderer?.dispose();});
addEventListener('pageshow',e=>{if(e.persisted){visible=!document.hidden;resize();resume();}});
try{build();observer=new ResizeObserver(resize);observer.observe(canvas);ready=true;feedback('Bench ready.');ui();resume();}catch(e){feedback('3D graphics unavailable. Reload with WebGL enabled.');console.error(e);ui();}
