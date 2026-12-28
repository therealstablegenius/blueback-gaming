import {wardScreens} from './the-gay-area-screens.js';
import {buildRescueHelicopter} from './the-gay-area-rescue.js';
import {Drive,GARAGE} from './kc-drive.js';
import {loadCity,KC_CREDIT} from './the-gay-area-city.js';
import {buildHuman,animateHuman} from './truth-ave-humans.js';
import {solo,dusk} from './motor-pool.js';
import * as T from './three.module.js';
import {BOOK} from './the-gay-area-book.js';

// Each cut is the exclusive end of a slice in the original chapter.
const routes=[
 [[0,48,'Go home to Larry’s chair',11],[6,48,'Collect cassette and photographs',20],[0,29,'Call Nia'],[48,0,'Meet Nia and Avery',24]],
 [[-48,0,'Walk to the Pride crossing',9],[-48,96,'Get Nia to the café',15],[0,96,'Record the witness account',17]],
 [[96,48,'Hear Dr. Ellis out',25],[96,30,'Get into Nia’s car',28],[-96,-48,'Drive toward Prospect',34]],
 [[-144,-114,'Speak to the patient',13],[-132,-144,'Find Reggie',25],[-96,-124,'Save diary and consent evidence'],[-96,-96,'Take Reggie’s exit',28]],
 [[0,-96,'Check in with Darnell',15],[96,-48,'Escort witnesses to shelter'],[144,48,'Intercept the courier'],[48,96,'Deliver files to Holloway',19]],
 [[-96,144,'Enter the rescue basin',7],[-48,144,'Grab flotation ring'],[0,144,'Reach the witness'],[48,144,'Recover case and board rescue boat',15]],
 [[96,96,'Enter the limestone passage',10],[96,48,'Follow the real voice',14],[96,0,'Retrieve the cassette'],[96,-48,'Radio Avery at the exit',19]],
 [[144,-96,'Board with Captain Brooks',7],[0,0,'Cross the skyline',13],[-144,96,'Land with the witness',17]],
 [[-48,48,'Set testimony boundaries',11],[48,-48,'Escort the witness'],[-48,48,'Return to the hearing',38]]
];
const $=id=>document.getElementById(id), panel=$('panel'), canvas=$('map'), ctx=canvas.getContext('2d');
const renderer=new T.WebGLRenderer({antialias:true});
document.body.prepend(renderer.domElement);
const world=new T.Scene(),cam=new T.PerspectiveCamera(64,1,.08,550);
function size(){
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setSize(innerWidth,innerHeight);
 cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();
}
size();window.addEventListener('resize',size);
world.fog=new T.FogExp2(0xffbc94,.008);
const sky=new T.HemisphereLight(0xffefdf,0xa99eca,2),sun=new T.DirectionalLight(0xffdbac,2);
sun.position.set(-45,65,-34);world.add(sky,sun);
const cube=new T.BoxGeometry(),round=new T.SphereGeometry(1,12,8);
function shape(parent,x,y,z,w,h,d,color,geo=cube,lit=true){
 const mesh=new T.Mesh(geo,lit?new T.MeshLambertMaterial({color}):new T.MeshBasicMaterial({color}));
 mesh.position.set(x,y,z);mesh.scale.set(w,h,d);parent.add(mesh);return mesh;
}
const kc=await loadCity(world,cam),gold=0xffd475;
const {city,life}=kc;
const grass=shape(world,0,-.1,0,1200,1200,1,0x526249,new T.PlaneGeometry(1,1,64,64));grass.rotation.x=-Math.PI/2;
function person(coat){
 const g=buildHuman({height:1.78,skin:0x794329,top:coat,jacket:coat,hair:0x181319,legs:0x212037,shoes:0xfff3da,face:true});
 world.add(g);return g;
}
function car(color){
 const g=solo('sedan',color);world.add(g);return g;
}
const jordan=person(0xe48333),ally=person(0x31d6cb),enemy=person(0xaa183f),courier=car(0xf2af30);
// Presentation-only fictional rescue airframe; preserve all authored flight state.
const rescueQuality=new URLSearchParams(location.search).get('quality');
const {root:heli,rotor,tailRotor}=buildRescueHelicopter(T,{quality:rescueQuality==='low'||matchMedia('(pointer: coarse)').matches?'mobile':innerWidth<1100?'medium':'high'});
world.add(heli);
const ward=new T.Group(),cave=new T.Group();world.add(ward,cave);
shape(ward,-120,0,-120,66,.1,66,0x969ca7);
for(const x of [-152,-88]){
 shape(ward,x,3,-120,1,6,66,0x788699);
 shape(ward,-120,3,x,66,6,1,0x788699);
}
for(let j=0;j<7;j++){
 shape(ward,-120,2,-144+j*8,17,4,5,0x566173);
 shape(ward,-120,4,-144+j*8,17,.2,5,0xa1e8e2,cube,false);
}
for(let i=0;i<42;i++)for(let side of [-1,1])
 shape(cave,96+side*8,1,105-i*4,3+Math.sin(i),4,4,0x544859,new T.DodecahedronGeometry());
const beacon=shape(world,0,2,0,1,1,1,gold,new T.TorusGeometry(2.7,.1,8,48),false);
beacon.rotation.x=Math.PI/2;
const arrow=shape(world,0,3,0,1,1,1,gold,new T.ConeGeometry(.6,1.3,5),false);arrow.rotation.z=Math.PI;
const screens=wardScreens(ward,$("screen-audio"));
const water=shape(world,-22,.35,144,158,.6,12,0x237692);
const tunnel=shape(world,96,5,24,16,1,142,0x544957);
const debris=shape(world,0,.65,144,1,.7,3,0x704034);
const key='blueback.gayArea.kc2.'+(kc.offline?'compact':'stream'),keys=new Set();
let state={c:0,i:0,x:kc.start[0],z:kc.start[1],a:0,carX:kc.start[0]-3,carZ:kc.start[1]-2,driving:false,finds:[],captures:0,voice:true,skip:false};
try{const saved=JSON.parse(localStorage.getItem(key));if(routes[saved?.c]?.[saved.i])Object.assign(state,saved)}catch{}
const s=state;
const drive=new Drive(world,{ground:()=>0,blocked:(x,z,r)=>!kc.clear(x,z,r),cars:()=>life.traffic?.cars||[]});
drive.choose(s.vehicle||0);
let ride=drive.enter(s.carX,s.carZ,Math.PI);
function changeVehicle(){
 drive.choose((drive.pick+1)%GARAGE.length);
 ride=drive.car;s.vehicle=drive.pick;speed=0;save();phone();
}
let speed=0,clock=0,guard=0,jump=0,stamina=100,paused=true,threat=null,notice='',until=0;
const dist=(x,z)=>Math.hypot(x-s.x,z-s.z);
const flying=()=>s.c===7&&s.i>0&&!s.done, swimming=()=>s.c===5&&s.i>0;
const escort=()=>!s.done&&((s.c===1&&s.i===1)||(s.c===4&&s.i===1)||(s.c===8&&s.i===1)||(s.c===5&&s.i>=3));
const chase=()=>escort()&&!swimming()||s.c===2&&s.i===2;
const staged=()=>s.c===3||swimming()||s.c===6&&s.i>0;
const memories=[[-144,0,'A spare belt for Larry’s tape deck'],[48,-144,'A family snapshot'],[144,144,'A blank tape for Jordan’s own story']];
memories.forEach((m,i)=>m.splice(0,2,...kc.finds[i]));
function target(){
 const [x,z,label]=routes[s.c][s.i];
 if(s.c===4&&s.i===2)return [...kc.prospect(9200+360*Math.sin(clock*.32)),label];
 if(s.detour&&escort())return [...kc.snap(s.c===1?kc.backup:kc.points[s.c][0]),'Meet the backup crew'];
 if(staged())return [x,z,label];
 return [...kc.snap(kc.points[s.c][s.i]),label];
}
function save(){try{localStorage.setItem(key,JSON.stringify(s))}catch{flash('Storage unavailable · session only')}}
function flash(msg){notice=msg;until=clock+3}
function resume(){screens.start(s.c===3,s.skip);document.activeElement?.blur();paused=false;panel.hidden=true;keys.clear();window.speechSynthesis?.cancel()}
function dialog(title,copy,actions,tag='Misfits Theater   /   Kansas City',say=false){
 screens.pause();paused=true;keys.clear();panel.hidden=false;
 const box=panel.firstElementChild;box.replaceChildren();
 for(const [type,value] of [['small',tag],['h1',title],['p',copy]]){
  const node=document.createElement(type);node.textContent=value;box.append(node);
 }
 actions.forEach(([label,fn],i)=>{
  const b=document.createElement('button');b.textContent=label;b.onclick=fn;
  if(!i)b.className='primary';box.append(b);
 });
 box.scrollTop=0;window.speechSynthesis?.cancel();
 if(say&&s.voice&&window.speechSynthesis) speechSynthesis.speak(new SpeechSynthesisUtterance(copy));
}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&!paused)phone()});
function phone(){
 const ch=BOOK.chapters[s.c];
 dialog(s.done?'After the hearing':ch.title,
 (s.done?'Explore the city.':target()[2])+(s.call?'\nNia · '+s.call:'')+'\nGold • story    Mint • car    Blue • keepsakes\n'+
 'Keepsakes '+s.finds.length+'/3   ·   Rescues '+s.captures+'\n'+KC_CREDIT+'\n'+s.finds.map(i=>memories[i][2]).join('\n')+
 (s.boundary?'\nTestimony · '+s.boundary:'')+'\nWalk or drive to the ring. Turn with left and right. Interact inside the ring. Guard when the pursuer closes in.',
 [['Resume',resume],['Recall vehicle',()=>{if(!flying()&&!swimming()&&!s.driving){s.carX=s.x+2.3*Math.cos(s.a);s.carZ=s.z+2.3*Math.sin(s.a);if(!valid(s.carX,s.carZ)){s.carX=s.x;s.carZ=s.z}save()}resume()}],
 ['Garage · '+drive.spec.name+' →',changeVehicle],
 ['Voice '+(s.voice?'on':'off'),()=>{s.voice=!s.voice;save();phone()}],
 ['Ward scenes '+(s.skip?'off':'on'),()=>{s.skip=!s.skip;save();phone()}],
 ['Restart chapter',()=>dialog('Restart chapter?','Keepsakes carry over.',[['Cancel',phone],['Restart',()=>{s.done=false;s.i=0;startChapter()}]])],
 ['New game',()=>dialog('Start over?','This resets this device’s progress.',[['Cancel',phone],['Start over',()=>{localStorage.removeItem(key);location.reload()}]])]],
 'Jordan   /   Act '+ch.act+'   /   '+(s.c+1)+' of 9');
}
$('pause').onclick=phone;
function scenes(beats,next){
 const lines=beats.filter(b=>['stage','line','place'].includes(b.k)&&b.text!=='---'&&!b.text.startsWith('**CLERK')&&!b.text.startsWith('The player '));
 let i=0;
 function show(){
  if(i>=lines.length)return next();
  const b=lines[i++],words=b.text.replaceAll('**','').replace(/^> /,'');
  dialog(b.who|| (b.k==='place'?'Scene':'The Clerk'),words,[['Continue',show],['Skip scene',next]],BOOK.chapters[s.c].title,true);
 }
 show();
}
function checkpoint(){
 s.safe=[s.x,s.z];guard=0;threat=null;speed=0;stamina=100;save();resume();
}
function startChapter(){
 s.driving=false;s.detour=false;s.arriving=false;
 [s.x,s.z]=s.c===0?kc.start:kc.points[s.c][0]||kc.start;
 if(s.c!==0&&s.c!==3){s.z+=35;s.arriving=true}
 if(s.c===3){s.x=-144;s.z=-90}
 s.carX=s.x+3;s.carZ=s.z;
 const [x,z]=target();s.a=Math.atan2(x-s.x,s.z-z);checkpoint();
}
function capture(){
 s.captures++;speed=0;threat=null;
 function escape(detour){
  [s.x,s.z]=s.safe||[0,83];s.detour=detour&&escort();
  guard=7;save();resume();flash(detour?'Backup is waiting at the marker':'You have a head start');
 }
 function help(){dialog('Reach out',s.captures>1?'Your allies kept the line open. Your evidence is safe.':'Your evidence is safe. Choose your way back.',
 [['Call '+(s.c>=4?'Reggie':'Nia'),()=>escape(true)],['Set a boundary and leave',()=>escape(false)]])}
 if(s.skip)return help();
 dialog('The ward','“Until you give us the answer we want, you’re staying.”\n\nJordan   “Then you haven’t asked me a real question.”',[['Reach out',help]],'A memory of coercion');
}
function advance(){
 const current=BOOK.chapters[s.c],route=routes[s.c];
 const from=route.slice(0,s.i).reduce((n,t)=>t[3]||n,0),end=route[s.i][3]||from;
 function finish(){
  if(s.i+1<route.length){
   s.i++;
   if(swimming()||flying()||s.c===6)s.driving=false;
   s.arriving=false;
   if(s.c===6&&s.i===1){s.x=96;s.z=96;s.a=0}
   if(swimming()){if(s.i===1)s.x=-96;s.z=144;s.a=Math.PI/2}
   if(flying()){const [x,z]=target();s.a=Math.atan2(x-s.x,s.z-z)}
   if(s.c===2&&s.i===1){[s.carX,s.carZ]=target();s.driving=false}
   checkpoint();return;
  }
  if(s.c===8){
   return scenes(BOOK.finale,()=>{s.done=true;checkpoint();phone()});
  }
  s.c++;s.i=0;startChapter();
 }
 function choice(){
  if(s.c===8&&s.i===0)return dialog('Your testimony','Choose how to enter the evidence.',
   ['Speak with Nia beside me','File a written statement'].map(v=>[v,()=>{s.boundary=v;dialog('Family contact','Jordan decides who can approach him.',
    ['Keep my distance','Only with Avery present'].map(t=>[t,()=>{s.boundary+=' · '+t;finish()}]))}]));
  if(s.c===1&&s.i===0)return dialog('Nia is with you','Take her straight to safety or meet an ally along the way.',
   [['Escort Nia',finish],['Call for help',()=>{s.detour=true;finish()}]]);
  if(s.c===0&&s.i===2)return dialog('Call Nia','How much does Jordan want to share?',
   ['Tell her about Larry','Ask her to meet me'].map(v=>[v,()=>{s.call=v;finish()}]));
  finish();
 }
 scenes(current.beats.slice(from,end),choice);
}
function interact(){
 if(!s.done&&dist(...target().slice(0,2))<6){
  if(s.detour&&escort()){s.detour=false;guard=12;save();return flash('Backup arrived · 12 seconds clear')}
  if(s.c===2&&s.i>0&&!s.driving)return flash('Use Car / F to get in first');
  if(s.c===4&&s.i===2&&!s.driving)return flash('Intercept the courier by car');
  return advance();
 }
 const i=memories.findIndex(([x,z],i)=>!s.finds.includes(i)&&dist(x,z)<7);
 if(i>=0){s.finds.push(i);save();return dialog('Keepsake',memories[i][2],[['Keep exploring',resume]])}
 flash('Move closer to a marker');
}
function action(k){
 if($('opening-film'))return;
 if(paused)return;
 if(k==='p'||k==='escape')return phone();
 if(k==='e')return interact();
 if(k==='f'&&s.c!==3&&!swimming()&&!flying()&&!(s.c===6&&s.i)){
  if(!s.driving&&dist(s.carX,s.carZ)>7)return flash('Move to the mint dot or recall car on phone');
  if(s.driving){
   s.carX=s.x;s.carZ=s.z;
   for(let side of [1,-1]){const x=s.x+side*2*Math.cos(s.a),z=s.z+side*2*Math.sin(s.a);if(valid(x,z)){s.x=x;s.z=z;break}}
  }else{ s.x=s.carX;s.z=s.carZ }
  s.driving=!s.driving;speed=0;save();
 }
 if(k===' '&&guard<=0&&!s.driving&&!flying()&&!swimming()){
  jump=.7;guard=2.5;
  if(threat&&dist(threat.x,threat.z)<6){threat=null;flash('Deflected · get clear')}
 }
 keys.add(k);
}
onkeydown=e=>{if(!e.repeat&&e.target.tagName!=='INPUT'){if(e.key===' '&&!paused)e.preventDefault();action(e.key.toLowerCase())}};
onkeyup=e=>keys.delete(e.key.toLowerCase());
onblur=()=>{keys.clear();if(!paused)phone()};
for(const b of document.querySelectorAll('[data-k]')){
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);action(b.dataset.k)};
 b.onlostpointercapture=()=>keys.delete(b.dataset.k);
}
function valid(x,z){
 if(flying())return dist(...kc.points[7][1])<3500||Math.hypot(x-kc.points[7][1][0],z-kc.points[7][1][1])<dist(...kc.points[7][1]);
 if(swimming())return Math.abs(z-144)<5&&x>-101&&x<54;
 if(s.c===6&&s.i)return Math.abs(x-96)<5&&z>-55&&z<100;
 if(s.c===3)return x>-151&&x<-89&&z>-151&&z<-88&&!(x>-129&&x<-111&&z>-147&&z<-93&&Math.abs(z-8*Math.round(z/8))<3);
 return kc.clear(x,z,s.driving?1:.33);
}
function step(dt){
 clock+=dt;guard=Math.max(0,guard-dt);jump=Math.max(0,jump-dt);
 const held=(a,b)=>Number(keys.has(a)||keys.has(b));
 let turn=held('d','arrowright')-held('a','arrowleft'),gas=held('w','arrowup')-held('s','arrowdown');
 const running=keys.has('shift')&&stamina>1;
 if(swimming()||(!s.driving&&!flying()))stamina=Math.min(100,Math.max(0,stamina+dt*(gas&&running?-10:6)));
 if(s.driving){
  Object.assign(drive.state,{x:s.x,z:s.z,v:speed,yaw:Math.PI-s.a});
  const next=drive.update(dt,{ahead:gas,turn:-turn,brake:keys.has(' ')});
  s.x=next.x;s.z=next.z;s.a=Math.PI-next.yaw;speed=next.v;
 }else{
  const max=flying()?39:swimming()?(running?8:4):running?11:5.8;
  speed+=(max*gas-speed)*Math.min(1,dt*8);
  s.a+=turn*dt*(flying()?1.5:2.45);
  const dx=Math.sin(s.a)*speed*dt,dz=-Math.cos(s.a)*speed*dt;
  if(valid(s.x+dx,s.z))s.x+=dx;
  if(valid(s.x,s.z+dz))s.z+=dz;
 }
 if(swimming()&&dist(debris.position.x,debris.position.z)<2){speed*=.45;flash('Debris · swim around it')}
 if(chase()){
  if(!threat)threat={x:s.x-Math.sin(s.a)*17,z:s.z+Math.cos(s.a)*17};
  const len=dist(threat.x,threat.z),v=Math.min(len,(s.driving?12:4.7)*dt)/Math.max(len,.01);
  const nx=threat.x+(s.x-threat.x)*v,nz=threat.z+(s.z-threat.z)*v;
  if(kc.clear(nx,threat.z,.2))threat.x=nx;
  if(kc.clear(threat.x,nz,.2))threat.z=nz;
  if(len<1.5&&!guard)return capture();
 }else threat=null;
}
function radar(x,z){
 ctx.clearRect(0,0,300,300);ctx.save();ctx.translate(150,150);const zoom=staged()?1.6:flying()?.16:.68;
 if(!staged()){
  ctx.strokeStyle='#9693a8';
  for(const tile of city.near(s.x,s.z,155/zoom))for(const road of tile.streets){
   ctx.lineWidth=Math.max(1,road.width*zoom*.7);ctx.beginPath();
   for(const p of road.pts)ctx.lineTo((p.x-s.x)*zoom,(p.z-s.z)*zoom);
   ctx.stroke();
  }
 }
 function dot(x,z,color,r=7){
  x=(x-s.x)*zoom;z=(z-s.z)*zoom;
  const f=Math.min(1,137/Math.hypot(x,z));ctx.fillStyle=color;ctx.beginPath();ctx.arc(x*f,z*f,r,0,7);ctx.fill();
 }
 if(!staged())memories.forEach(([x,z],i)=>{if(!s.finds.includes(i))dot(x,z,'#64adff')});
 if(!s.driving&&!staged()&&!flying())dot(s.carX,s.carZ,'#3afcd6');
 if(!s.done)dot(x,z,'#ffd475',10);
 if(threat)dot(threat.x,threat.z,'#ff3355');
 ctx.rotate(s.a);ctx.fillStyle='white';ctx.strokeStyle='black';ctx.lineWidth=2;
 ctx.beginPath();ctx.moveTo(0,-15);ctx.lineTo(10,10);ctx.lineTo(0,6);ctx.lineTo(-10,10);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
}
const pins=memories.map(([x,z])=>shape(world,x,1.5,z,.55,.55,.55,0x66afff,new T.OctahedronGeometry(),false));
function draw(dt){
 grass.position.set(s.x,-.1,s.z);
 const outdoors=!staged();
 city.group.visible=outdoors;
 if(life.on!==outdoors)life.show(outdoors);
 if(outdoors){
  city.update(s.x,s.z);
  if(s.arriving){
   const t=city.tileOf(s.x,s.z);
   if(city.store.rest.has(t.c+','+t.r)&&!paused){
    dialog('Street unavailable','The map tile did not load. Your progress is saved.',[['Retry',()=>{city.store.rest.delete(t.c+','+t.r);city.at=null;resume()}],['Reload map',()=>location.reload()]]);
   }
   if(city.live.has(t.c+','+t.r)){
    [s.x,s.z]=kc.snap([s.x,s.z]);s.carX=s.x+3;s.carZ=s.z;
    s.arriving=false;s.safe=[s.x,s.z];save();
   }
  }
  if(!paused)life.update(dt,s.x,s.z);
 }
 ward.visible=s.c===3;cave.visible=s.c===6&&s.i>0;
 const [x,z,label]=target(),air=flying(),wet=swimming(),night=s.c>=4&&s.c<=6;
 const sn=Math.sin(s.a),cs=Math.cos(s.a),height=air?42:wet?-.8:jump?Math.sin(jump*Math.PI/.7)*1.6:0;
 world.background=world.fog.color;world.background.set(night?0x292947:s.c===1?0xba7990:0xffbf98);
 kc.night.value=night?1:.18;dusk(kc.night.value);sky.intensity=night?.84:2.1;sun.intensity=night?.4:2;
 pins.forEach((m,i)=>{m.visible=outdoors&&!s.finds.includes(i);m.rotation.y=clock});
 water.visible=debris.visible=wet;debris.position.x=-28+Math.sin(clock)*6;debris.position.z=144+Math.cos(clock)*3;
 tunnel.visible=cave.visible;
 jordan.visible=!s.driving&&!air;jordan.position.set(s.x,height,s.z);jordan.rotation.y=-s.a;
 if(!paused){animateHuman(jordan,dt,Math.abs(speed),threat?1:0);animateHuman(ally,dt,Math.abs(speed));animateHuman(enemy,dt,5)}
 ride.visible=outdoors&&!air;ride.position.set(s.driving?s.x:s.carX,0,s.driving?s.z:s.carZ);
 if(s.driving)ride.rotation.y=Math.PI-s.a;
 heli.visible=air;heli.position.set(s.x,height,s.z);heli.rotation.y=-s.a;rotor.rotation.y=clock*32;tailRotor.rotation.x=clock*58;
 ally.visible=escort()&&!s.driving;ally.position.set(s.x-1.4*cs,height,s.z-1.4*sn);ally.rotation.y=-s.a;
 enemy.visible=!!threat;if(threat){enemy.position.set(threat.x,0,threat.z);enemy.lookAt(s.x,0,s.z)}
 courier.visible=s.c===4&&s.i===2;courier.position.set(x,0,z);
 beacon.visible=arrow.visible=!s.done;
 beacon.position.set(x,air?40:.7,z);arrow.position.set(x,(air?45:3.3)+Math.sin(clock*3)*.28,z);
 let back=air?13:s.driving?8:4.7;
 if(!air&&!wet&&valid(s.x,s.z))while(back>1&&!valid(s.x-sn*back,s.z+cs*back))back-=.3;
 cam.position.set(s.x-sn*back,(air?49:s.driving?4:2.65),s.z+cs*back);
 cam.lookAt(s.x+sn*3,air?40:1.25,s.z-cs*3);
 renderer.render(world,cam);radar(x,z);
 const d=dist(x,z),a=Math.atan2(x-s.x,s.z-z)-s.a;
 $('street').textContent=outdoors?(kc.compactAt(s.x,s.z)?'KC · Compact TIGER map':'KC · Living City')+'   /   '+(city.locate(s.x,s.z).street||'Loading…'):'Story set';
 $('chapter').textContent=s.done?'Kansas City · Free roam':'Act '+BOOK.chapters[s.c].act+'  /  '+(s.c+1)+' of 9   •   '+BOOK.chapters[s.c].title;
 $('goal').textContent=s.done?'Find Larry’s keepsakes':label+'  '+(d<6?'· Interact':(Math.cos(a)>.97?'↑':Math.sin(a)>0?'↱':'↰')+' '+Math.round(d)+' m');
 $('info').textContent=clock<until?notice:(threat?(guard?'Protected · ':'Pursuit · '+Math.round(dist(threat.x,threat.z))+' m   '):'')+
 (air?'Rescue flight':s.driving?Math.round(Math.abs(speed)*2.237)+' mph':(wet?'Swim':'Stamina')+' '+Math.floor(stamina)+'%');
}
let last=performance.now();
function frame(now){
 if($('opening-film')){last=now;requestAnimationFrame(frame);return}
 const dt=Math.min(.08,(now-last)/1000);last=now;
 if(!paused&&!s.arriving)step(dt);
 draw(dt);requestAnimationFrame(frame);
}
dialog('THE GAY AREA','A story by Howard Steven Rice Sr.\n\nExplore Kansas City as Jordan. Story venues are fictional. Follow the gold marker or take a side trip. This story includes grief, suicide loss and coercion.',
 [[s.safe||s.i||s.c?'Continue':'Play as Jordan',resume],['Controls & options',phone]],'Misfits Theater   /   Blueback Gaming');
requestAnimationFrame(frame);
