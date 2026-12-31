// Playable fictional sets, located against a read-only Blueback KCMO map snapshot.
// Local x/z coordinates describe invented game objectives, never real-life interiors.
export const CAST = [
  {name:'Rell Cordova',role:'Musician and protagonist',identity:'Black'},
  {name:'Isaiah Dorsey',role:'Debt collector',identity:'Black'},
  {name:'Nia Brooks',role:'Printing plant witness',identity:'Black'},
  {name:'Calvin Reed',role:'Night dispatcher',identity:'Black'}
];
export const MISSIONS = [
 {name:'Back Door',district:'West Bottoms',anchor:7,kind:'stealth',look:'alley',goal:'Slip through the loading court and reach the river-side gate.',narrator:'Rell Cordova finished his last set at the Lantern Room. Then came the van, the cold, and the impossible debt. The night belongs to him now.',line:'Rell: Nobody gets to write the rest of my life.',objects:[{x:0,z:31,type:'exit',label:'Loading gate'}],cover:[[-5,3,3,2,8],[5,12,3,2,7],[-4,21,4,2,5]],foes:[[-4,9],[4,24]]},
 {name:'Printing Hall',district:'West Bottoms',anchor:2,kind:'investigate',look:'plant',goal:'Recover the cutter and ledger, then release the bay door.',narrator:'Inside the shuttered plant, a press still turns. Nia has hidden proof that the contracts were never legitimate.',line:'Nia: They kept copies. Find the ledger. Then get out.',objects:[{x:-7,z:6,type:'collect',label:'Cutter'},{x:7,z:19,type:'collect',label:'Contract ledger'},{x:0,z:31,type:'exit',label:'Bay door'}],cover:[[-2,6,3,2,5],[3,15,4,2,5],[-6,25,3,2,4]],foes:[[0,12],[3,26]]},
 {name:'Rooftop Signal',district:'River Market',anchor:0,kind:'climb',look:'roof',goal:'Climb the raised platforms and shut down the fictional signal relay.',narrator:'The winter sky opens above Rell. A red relay repeats the same warning. It is time to silence it.',line:'Calvin: Higher. Follow the amber markers, not the red light.',objects:[{x:0,z:22,y:3,type:'collect',label:'Signal relay'},{x:7,z:31,type:'exit',label:'Roof exit'}],cover:[[0,4,6,.9,4],[0,10,6,1.8,4],[0,16,6,2.7,4],[0,22,6,3,6]],foes:[]},
 {name:'Rail Yard',district:'West Bottoms',anchor:6,kind:'stealth',look:'rail',goal:'Pass the freight cars and avoid the moving searchlight.',narrator:'The old freight yard is iron, ice, and the sound of a distant engine. Calvin has found an opening.',line:'Rell: I can hear the river. Keep moving.',objects:[{x:0,z:32,type:'exit',label:'Trackside exit'}],cover:[[-6,4,5,3,10],[6,16,5,3,11],[-6,27,5,3,9]],foes:[[-2,15],[4,26]],light:true},
 {name:'Stairwell Ten',district:'West Bottoms',anchor:4,kind:'climb',look:'stairs',goal:'Ascend the garage platform route and find the upper landing.',narrator:'Ten levels of concrete. Every landing carries the echo of a choice Rell made before this night.',line:'Rell: One step. Then another. I am still here.',objects:[{x:0,z:27,y:5.5,type:'exit',label:'Upper landing'}],cover:[[0,0,5,1,4],[0,5,5,1.9,4],[0,10,5,2.8,4],[0,15,5,3.7,4],[0,20,5,4.6,4],[0,26,6,5.5,6]],foes:[]},
 {name:'The Lot',district:'River Market',anchor:3,kind:'drive',look:'garage',goal:'Enter the parked coupe and drive through the three ordered beacons.',narrator:'A cold engine turns over. The city ahead is empty for a moment. This is Rell’s chance to move.',line:'Calvin: Take the coupe. The amber gates show you the way.',vehicle:{x:0,z:0},objects:[{x:0,z:9,type:'gate',label:'Gate one'},{x:5,z:19,type:'gate',label:'Gate two'},{x:0,z:32,type:'gate',label:'Gate three'}],cover:[[-8,12,3,2,8],[10,26,3,2,6]],foes:[]},
 {name:'Market Street',district:'River Market',anchor:1,kind:'action',look:'market',goal:'Make your way through the fictional blockade and recover Nia’s radio.',narrator:'The market wakes slowly. Behind the illuminated shop windows, Rell recognizes the price of remaining silent.',line:'Nia: Keep the radio. We need your voice when the sun comes up.',objects:[{x:5,z:23,type:'collect',label:'Nia’s radio'},{x:0,z:33,type:'exit',label:'Safe passage'}],cover:[[-5,3,4,2,4],[5,10,4,2,4],[-6,19,5,2,3],[4,28,3,2,3]],foes:[[-3,10],[4,16],[0,26]]},
 {name:'Union Station Hall',district:'Fictional station interior',anchor:null,kind:'boss',look:'station',goal:'Defeat Dorsey’s fictional enforcer and take the train doors.',narrator:'A great hall of arches, light and shadow. The last enforcer is waiting in an invented concourse, far from the real public station.',line:'Rell: I did not come all this way to turn back.',objects:[{x:0,z:33,type:'exit',label:'Train doors'}],cover:[[-6,8,2,4,2],[6,8,2,4,2],[-6,19,2,4,2],[6,19,2,4,2]],foes:[[0,23,5]]},
 {name:'Dawn on the River',district:'River Market · fictional riverbank',anchor:8,kind:'choice',look:'river',goal:'Approach Dorsey and choose how the story ends.',narrator:'Dawn lifts from the Missouri River. Dorsey waits, holding the contract. Rell has the one thing money cannot buy: a choice.',line:'Dorsey: The paper is still yours to sign. Rell: So is my answer.',objects:[{x:0,z:25,type:'choice',label:'Dorsey'}],cover:[],foes:[]}
];
export const ENDINGS=[
 {id:'freedom',label:'Walk away',title:'THE RIVER RUNS FREE',body:'Rell tears the contract in half and drops it into the river. The ice breaks on the current. He walks toward the lights and does not look back.'},
 {id:'debt',label:'Sign the contract',title:'THE PRICE OF SILENCE',body:'Rell signs. Dorsey takes the pen. The bank goes quiet. The debt is still his, and so is the next show.'},
 {id:'testimony',label:'Confront Dorsey',title:'THE FIRST LIGHT',body:'Rell takes the contract and gives a statement to the authorities. Nia’s ledger and radio make it possible to tell the truth. The night ends with a statement, not a fight.'}
];
export const BOUNDS={minX:-13,maxX:13,minZ:-9,maxZ:36};
export const STORAGE='blueback.night-shift.cinematic.v1';
export const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export function checkpoint(storage){try{const n=JSON.parse(storage.getItem(STORAGE));if(n?.v===1&&Number.isInteger(n.chapter)&&n.chapter>=0&&n.chapter<MISSIONS.length)return n.chapter}catch{}return 0}
export function save(storage,chapter){try{storage.setItem(STORAGE,JSON.stringify({v:1,chapter}));return true}catch{return false}}
export function newState(chapter=0){
  chapter=clamp(Number.isInteger(chapter)?chapter:0,0,MISSIONS.length-1);
  const m=MISSIONS[chapter];
  return {chapter,status:'briefing',time:0,health:100,alert:0,cool:0,invuln:0,speed:0,player:{x:0,y:0,z:-6,vy:0,yaw:0},driving:false,vehicle:m.vehicle?{...m.vehicle,yaw:0,speed:0}:null,objects:m.objects.map(o=>({...o,done:false})),foes:m.foes.map(([x,z,hp],i)=>({x,z,homeX:x,homeZ:z,hp:hp||2,maxHp:hp||2,phase:i*2.2,stun:0})),hint:'',ending:null};
}
export function start(s){if(s.status==='briefing')s.status='playing'}
export function target(s){
  return s.objects.find(o=>!o.done)||null;
}
function blocked(m,x,z,y,r=.38){
  return m.cover.some(([cx,cz,w,h,d])=>Math.abs(x-cx)<w/2+r&&Math.abs(z-cz)<d/2+r&&y<h-.08);
}
function platform(m,x,z,y){
  return m.cover.reduce((best,[cx,cz,w,h,d])=>Math.abs(x-cx)<w/2-.04&&Math.abs(z-cz)<d/2-.04&&h<=y+.08?Math.max(best,h):best,0);
}
function move(m,p,dx,dz,r=.38){
  const x=clamp(p.x+dx,BOUNDS.minX+r,BOUNDS.maxX-r),z=clamp(p.z+dz,BOUNDS.minZ+r,BOUNDS.maxZ-r);
  if(!blocked(m,x,p.z,p.y||0,r))p.x=x;
  if(!blocked(m,p.x,z,p.y||0,r))p.z=z;
}
export function jump(s){if(s.status!=='playing'||s.driving)return false;const m=MISSIONS[s.chapter];if(Math.abs(s.player.y-platform(m,s.player.x,s.player.z,s.player.y))>.1)return false;s.player.vy=6.9;return true}
export function toggleVehicle(s){
  if(s.status!=='playing'||!s.vehicle)return false;
  if(s.driving){s.driving=false;s.player.x=clamp(s.vehicle.x+2,BOUNDS.minX,BOUNDS.maxX);s.player.z=s.vehicle.z;s.vehicle.speed=0;return true}
  if(dist(s.player,s.vehicle)>2.8)return false;s.driving=true;return true;
}
export function interact(s){
  if(s.status!=='playing'||s.driving)return 'unavailable';
  const m=MISSIONS[s.chapter],p=s.player,o=target(s);
  if(!o||dist(p,o)>2.15||Math.abs(p.y-(o.y||0))>1.25)return 'too-far';
  if(o.type==='gate')return 'vehicle-needed';
  if(o.type==='exit'&&m.kind==='boss'&&s.foes.some(f=>f.hp>0))return 'boss-active';
  o.done=true;
  if(o.type==='choice'){s.status='choice';return 'choice'}
  if(o.type==='exit'){s.status='complete';return 'complete'}
  return 'collected';
}
// Fictional game action; line-of-sight and range limited to the local set.
export function fire(s){
  if(s.status!=='playing'||s.driving||s.cool>0)return null;
  s.cool=.38;const m=MISSIONS[s.chapter],p=s.player;
  const f=s.foes.filter(e=>e.hp>0&&dist(p,e)<15&&Math.abs(p.y)<1.6).sort((a,b)=>dist(p,a)-dist(p,b)).find(e=>{
    const d=dist(p,e),facing=Math.sin(p.yaw)*(e.x-p.x)+Math.cos(p.yaw)*(e.z-p.z);
    return facing>=d*.48&&!Array.from({length:10},(_,i)=>(i+1)/11).some(t=>blocked(m,p.x+(e.x-p.x)*t,p.z+(e.z-p.z)*t,1.15,.02));
  });
  if(f){f.hp--;f.stun=.6}return {hit:!!f,foe:f||null};
}
export function choose(s,index){if(s.status!=='choice'||!ENDINGS[index])return false;s.ending=ENDINGS[index];s.status='ended';return true}
export function tick(s,dt,input={}){
  if(s.status!=='playing'||!Number.isFinite(dt)||dt<=0)return;
  dt=Math.min(dt,.05);s.time+=dt;s.cool=Math.max(0,s.cool-dt);s.invuln=Math.max(0,s.invuln-dt);
  const m=MISSIONS[s.chapter],p=s.player;
  const forward=clamp(input.forward||0,-1,1),side=clamp(input.side||0,-1,1);
  if(s.driving){
    const v=s.vehicle;v.speed+=(forward*13-v.speed)*Math.min(1,dt*3);v.yaw+=side*v.speed*.25*dt;
    const before={x:v.x,z:v.z};move(m,v,Math.sin(v.yaw)*v.speed*dt,Math.cos(v.yaw)*v.speed*dt,.9);if(dist(v,before)<Math.abs(v.speed*dt)*.25)v.speed*=.5;
    Object.assign(p,{x:v.x,y:0,z:v.z,yaw:v.yaw,vy:0});
    let o=target(s);if(o&&o.type==='gate'&&dist(v,o)<3){o.done=true;if(!target(s))s.status='complete'}
    if(s.status!=='playing')return;
  } else {
    const len=Math.hypot(side,forward),speed=input.crouch?2.2:input.sprint?7:4.1;s.speed=len?speed:0;
    if(len){const yaw=input.cameraYaw||0,dx=(Math.cos(yaw)*side+Math.sin(yaw)*forward)/Math.max(1,len),dz=(Math.cos(yaw)*forward-Math.sin(yaw)*side)/Math.max(1,len);p.yaw=Math.atan2(dx,dz);move(m,p,dx*speed*dt,dz*speed*dt)}
    const prev=p.y;p.vy-=12*dt;p.y+=p.vy*dt;const floor=platform(m,p.x,p.z,Math.max(prev,p.y));if(p.y<=floor&&p.vy<=0){p.y=floor;p.vy=0}
  }
  let noticed=false;
  for(const e of s.foes){
    if(e.hp<=0)continue;e.stun=Math.max(0,e.stun-dt);
    if(e.stun>0)continue;const d=dist(p,e);
    const exposed=!input.crouch||d<2.4;
    if(d<7&&exposed&&p.y<1.6){noticed=true;const a=Math.atan2(p.x-e.x,p.z-e.z);if(d>1.1)move(m,e,Math.sin(a)*1.8*dt,Math.cos(a)*1.8*dt)}
    else {const x=e.homeX+Math.sin(s.time*.65+e.phase)*1.9,z=e.homeZ;if(!blocked(m,x,z,0))e.x=x}
    if(d<1.5&&s.invuln===0&&p.y<1.6){s.health-=18;s.invuln=1.1}
  }
  if(m.light){const x=Math.sin(s.time*.8)*10;if(Math.abs(p.x-x)<1.7&&p.z>5&&p.z<29&&!input.crouch){noticed=true;s.health-=6*dt}}
  s.alert=clamp(s.alert+(noticed?22:-15)*dt,0,100);
  if(s.health<=0){s.health=0;s.status='failed'}
}
export function progress(s){return s.objects.filter(o=>o.done).length+'/'+s.objects.length}
