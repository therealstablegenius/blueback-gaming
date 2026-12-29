import * as THREE from './three.module.js';
import {solo} from './motor-pool.js';
import {initial,command,advance,status,finished,IDS,TICK_HZ,MAX_TICKS} from './atc-crossing-core.js';
import {createBoard} from './atc-crossing-model.js';
const $=id=>document.getElementById(id),view=$('view'),motion=matchMedia('(prefers-reduced-motion: reduce)');
const controls=[$('run'),$('step'),$('reset'),$('camera'),...IDS.flatMap(id=>[$(id+'-request'),$(id+'-link')])];
let s=initial(),scene,camera,renderer,board,ready=false,running=false,raf=0,last=null,carry=0,disposed=false,suspended=false;
const interactive=()=>ready&&!disposed&&!suspended&&!document.hidden;
const ended=()=>finished(s)||s.tick>=MAX_TICKS;
const announce=t=>{$('result').textContent=t;};
let voice=null,voiceListening=false;const synth=window.speechSynthesis;
function voiceChange(){voice=synth?.getVoices?.().find(v=>v.localService&&v.lang.toLowerCase().startsWith('en'))||null;$('narrate').disabled=!voice||!interactive();$('audio').textContent=voice?'Optional local voice. No autoplay.':'Local voice unavailable; written status remains.';}
if(synth&&'SpeechSynthesisUtterance' in window){voiceChange();synth.addEventListener('voiceschanged',voiceChange);voiceListening=true;$('narrate').addEventListener('click',()=>{if(!voice||!interactive())return;synth.cancel();const u=new SpeechSynthesisUtterance(IDS.map(id=>id+' '+status(s,id)).join('. ')+'. Gate owner '+(s.owner||'none'));u.voice=voice;u.onerror=()=>{$('audio').textContent='Voice failed; written status remains.'};synth.speak(u);});}
function sync(){
 const enabled=interactive();
 $('reset').disabled=!enabled;$('camera').disabled=!enabled;$('narrate').disabled=!enabled||!voice;
 $('run').textContent=running?'Pause':'Start';$('run').disabled=!enabled||motion.matches||ended();
 $('motion').textContent=motion.matches?'Reduced motion: use deliberate step controls.':'Start or advance in discrete 12-tick steps.';
 $('step').disabled=!enabled||running||ended();$('owner').textContent=s.owner||'None';$('clock').textContent=s.tick+' ticks';
 for(const id of IDS){const t=s.tracks[id],req=$(id+'-request'),link=$(id+'-link');
  $(id+'-state').textContent=status(s,id)+' · '+(t.p/4).toFixed(2)+' board units';
  req.textContent=t.requested?'Hold':'Request';req.setAttribute('aria-pressed',String(t.requested));req.disabled=!enabled||ended()||!t.link||t.done;
  link.textContent=t.link?'Disconnect sample':'Restore sample';link.disabled=!enabled||ended()||t.done;
 }
}
function render(){if(!interactive())return;board.update(s);renderer.render(scene,camera);Object.assign(view.dataset,{tick:String(s.tick),owner:s.owner||'',amber:String(s.tracks.amber.p),azure:String(s.tracks.azure.p),calls:String(renderer.info.render.calls),triangles:String(renderer.info.render.triangles)});}
function stop(){running=false;if(raf)cancelAnimationFrame(raf);raf=0;last=null;carry=0;sync();}
function draw(){if(ended()){stop();announce(finished(s)?'Both miniature aircraft reached the end. No operational qualification.':'Board time limit reached. Reset to begin again.');}sync();render();}
function tick(now){if(!running||!interactive())return;if(last!==null)carry+=Math.min(100,now-last);last=now;const steps=Math.min(6,Math.floor(carry*TICK_HZ/1000));if(steps){advance(s,steps);carry-=steps*1000/TICK_HZ;draw();}if(running)raf=requestAnimationFrame(tick);}
function run(){if(!interactive()||motion.matches||ended())return;if(running){stop();announce('Board paused.');}else{running=true;sync();raf=requestAnimationFrame(tick);announce('Board running.');}}
function act(id,action){if(!interactive())return;if(command(s,id,action)){announce(id+' · '+action+' · '+status(s,id));draw();}}
function toggle(id){act(id,s.tracks[id].requested?'hold':'request');}
function step(){if(!interactive()||running||ended())return;advance(s,12);draw();}
function resize(){if(!interactive())return;const w=view.clientWidth,h=view.clientHeight;if(w<1||h<1)return;renderer.setSize(w,h,false);const a=w/h,span=67*Math.max(1,1.2/a);camera.left=-span*a/2;camera.right=span*a/2;camera.top=span/2;camera.bottom=-span/2;camera.position.set(...($('camera').value==='top'?[0,70,.01]:[46,53,57]));camera.lookAt(0,0,0);camera.updateProjectionMatrix();render();}
function fallback(text){ready=false;stop();controls.forEach(o=>o.disabled=true);$('graphics').textContent=text;announce('3D controls paused. Reload to restart; no hidden simulation.');}
$('run').addEventListener('click',run);$('step').addEventListener('click',step);$('reset').addEventListener('click',()=>{if(!interactive())return;stop();s=initial();draw();announce('Both models reset and held.');});$('camera').addEventListener('change',resize);
for(const id of IDS){$(id+'-request').addEventListener('click',()=>toggle(id));$(id+'-link').addEventListener('click',()=>act(id,s.tracks[id].link?'drop':'restore'));}
view.addEventListener('keydown',e=>{if(e.repeat||!interactive())return;const k=e.key.toLowerCase();if(!['a','d',' ','n'].includes(k))return;e.preventDefault();if(k==='a'||k==='d')toggle(k==='a'?'amber':'azure');else if(k===' ')run();else step();});
function stopVoice(){if(voiceListening)synth.cancel();}
function motionChange(){if(motion.matches)stop();sync();}
function redraw(){try{resize();}catch(e){fallback('3D unavailable · reload required');}}
function visibleChange(){
 if(disposed)return;
 if(document.hidden){
  const wasRunning=running;stop();stopVoice();if(wasRunning)announce('Paused when tab was hidden. Start to resume.');
 }else{sync();if(interactive())redraw();}
}
function contextLost(e){e.preventDefault();if(!disposed){stopVoice();fallback('Graphics context lost · reload required');}}
motion.addEventListener('change',motionChange);
document.addEventListener('visibilitychange',visibleChange);
view.addEventListener('webglcontextlost',contextLost);
let observer;
try{renderer=new THREE.WebGLRenderer({canvas:view,antialias:!motion.matches});renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
 scene=new THREE.Scene();scene.background=new THREE.Color(0x253e4a);scene.add(new THREE.HemisphereLight(0xe6f0fc,0x484e40,2));const key=new THREE.DirectionalLight(0xffefd0,2.7);key.position.set(-18,35,16);scene.add(key);camera=new THREE.OrthographicCamera();board=createBoard(THREE,solo);scene.add(board.root);ready=true;$('graphics').textContent='3D board ready · fictional';observer=new ResizeObserver(resize);observer.observe(view);resize();sync();}
catch(e){fallback('3D unavailable');}
// The same page may be restored from the browser history cache. Pause without
// tearing down the board; explicit Start (or Step) is required on return.
function pageHidden(e){
 if(disposed)return;
 suspended=true;stop();stopVoice();
 if(e.persisted)return;
 disposed=true;ready=false;sync();
 removeEventListener('pagehide',pageHidden);removeEventListener('pageshow',pageShown);
 motion.removeEventListener('change',motionChange);
 document.removeEventListener('visibilitychange',visibleChange);
 view.removeEventListener('webglcontextlost',contextLost);
 if(voiceListening){synth.removeEventListener('voiceschanged',voiceChange);voiceListening=false;}
 observer?.disconnect();
 try{board?.dispose();}finally{renderer?.dispose();}
}
function pageShown(e){
 if(disposed||!e.persisted||!suspended)return;
 suspended=false;stop();
 if(!ready)return; // a lost graphics context remains reload-only
 if(interactive())redraw();
 if(ready)announce('Board restored and paused. Start or step to continue.');
}
addEventListener('pagehide',pageHidden);
addEventListener('pageshow',pageShown);
