import * as THREE from './three.module.js';
import {solo} from './motor-pool.js';
import {initial,command,advance,status,finished,IDS,TICK_HZ,MAX_TICKS} from './atc-crossing-core.js';
import {createBoard} from './atc-crossing-model.js';
const $=id=>document.getElementById(id),view=$('view'),motion=matchMedia('(prefers-reduced-motion: reduce)');
const controls=[$('run'),$('step'),$('reset'),$('camera'),...IDS.flatMap(id=>[$(id+'-request'),$(id+'-link')])];
let s=initial(),scene,camera,renderer,board,ready=false,running=false,raf=0,last=null,carry=0,disposed=false;
const ended=()=>finished(s)||s.tick>=MAX_TICKS;
const announce=t=>{$('result').textContent=t;};
let voice=null;const synth=window.speechSynthesis;
function voiceChange(){voice=synth?.getVoices?.().find(v=>v.localService&&v.lang.toLowerCase().startsWith('en'))||null;$('narrate').disabled=!voice;$('audio').textContent=voice?'Optional local voice. No autoplay.':'Local voice unavailable; written status remains.';}
if(synth&&'SpeechSynthesisUtterance' in window){voiceChange();synth.addEventListener('voiceschanged',voiceChange);$('narrate').addEventListener('click',()=>{if(!voice)return;synth.cancel();const u=new SpeechSynthesisUtterance(IDS.map(id=>id+' '+status(s,id)).join('. ')+'. Gate owner '+(s.owner||'none'));u.voice=voice;u.onerror=()=>{$('audio').textContent='Voice failed; written status remains.'};synth.speak(u);});}
function sync(){
 $('run').textContent=running?'Pause':'Start';$('run').disabled=!ready||motion.matches||ended();
 $('motion').textContent=motion.matches?'Reduced motion: use deliberate step controls.':'Start or advance in discrete 12-tick steps.';
 $('step').disabled=!ready||running||ended();$('owner').textContent=s.owner||'None';$('clock').textContent=s.tick+' ticks';
 for(const id of IDS){const t=s.tracks[id],req=$(id+'-request'),link=$(id+'-link');
  $(id+'-state').textContent=status(s,id)+' · '+(t.p/4).toFixed(2)+' board units';
  req.textContent=t.requested?'Hold':'Request';req.setAttribute('aria-pressed',String(t.requested));req.disabled=!ready||ended()||!t.link||t.done;
  link.textContent=t.link?'Disconnect sample':'Restore sample';link.disabled=!ready||ended()||t.done;
 }
}
function render(){if(!ready)return;board.update(s);renderer.render(scene,camera);Object.assign(view.dataset,{tick:String(s.tick),owner:s.owner||'',amber:String(s.tracks.amber.p),azure:String(s.tracks.azure.p),calls:String(renderer.info.render.calls),triangles:String(renderer.info.render.triangles)});}
function stop(){running=false;if(raf)cancelAnimationFrame(raf);raf=0;last=null;carry=0;sync();}
function draw(){if(ended()){stop();announce(finished(s)?'Both miniature aircraft reached the end. No operational qualification.':'Board time limit reached. Reset to begin again.');}sync();render();}
function tick(now){if(!running||!ready)return;if(last!==null)carry+=Math.min(100,now-last);last=now;const steps=Math.min(6,Math.floor(carry*TICK_HZ/1000));if(steps){advance(s,steps);carry-=steps*1000/TICK_HZ;draw();}if(running)raf=requestAnimationFrame(tick);}
function run(){if(!ready||motion.matches||ended())return;if(running){stop();announce('Board paused.');}else{running=true;sync();raf=requestAnimationFrame(tick);announce('Board running.');}}
function act(id,action){if(!ready)return;if(command(s,id,action)){announce(id+' · '+action+' · '+status(s,id));draw();}}
function toggle(id){act(id,s.tracks[id].requested?'hold':'request');}
function step(){if(!ready||running||ended())return;advance(s,12);draw();}
function resize(){if(!ready)return;const w=view.clientWidth,h=view.clientHeight;if(w<1||h<1)return;renderer.setSize(w,h,false);const a=w/h,span=67*Math.max(1,1.2/a);camera.left=-span*a/2;camera.right=span*a/2;camera.top=span/2;camera.bottom=-span/2;camera.position.set(...($('camera').value==='top'?[0,70,.01]:[46,53,57]));camera.lookAt(0,0,0);camera.updateProjectionMatrix();render();}
function fallback(text){ready=false;stop();controls.forEach(o=>o.disabled=true);$('graphics').textContent=text;announce('3D controls paused. Reload to restart; no hidden simulation.');}
$('run').addEventListener('click',run);$('step').addEventListener('click',step);$('reset').addEventListener('click',()=>{if(!ready)return;stop();s=initial();draw();announce('Both models reset and held.');});$('camera').addEventListener('change',resize);
for(const id of IDS){$(id+'-request').addEventListener('click',()=>toggle(id));$(id+'-link').addEventListener('click',()=>act(id,s.tracks[id].link?'drop':'restore'));}
view.addEventListener('keydown',e=>{if(e.repeat||!ready)return;const k=e.key.toLowerCase();if(!['a','d',' ','n'].includes(k))return;e.preventDefault();if(k==='a'||k==='d')toggle(k==='a'?'amber':'azure');else if(k===' ')run();else step();});
motion.addEventListener('change',()=>{if(motion.matches)stop();sync();});document.addEventListener('visibilitychange',()=>{if(document.hidden&&running){stop();announce('Paused when tab was hidden. Start to resume.');}});
view.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback('Graphics context lost · reload required');});
let observer;
try{renderer=new THREE.WebGLRenderer({canvas:view,antialias:!motion.matches});renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
 scene=new THREE.Scene();scene.background=new THREE.Color(0x253e4a);scene.add(new THREE.HemisphereLight(0xe6f0fc,0x484e40,2));const key=new THREE.DirectionalLight(0xffefd0,2.7);key.position.set(-18,35,16);scene.add(key);camera=new THREE.OrthographicCamera();board=createBoard(THREE,solo);scene.add(board.root);ready=true;$('graphics').textContent='3D board ready · fictional';observer=new ResizeObserver(resize);observer.observe(view);resize();sync();}
catch(e){fallback('3D unavailable');}
addEventListener('pagehide',()=>{if(disposed)return;disposed=true;stop();observer?.disconnect();board?.dispose();renderer?.dispose();if(voice)synth.cancel();},{once:true});
