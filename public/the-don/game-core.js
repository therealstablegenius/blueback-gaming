// Deterministic, fictional sandbox simulation. Coordinates are arena units, not coordinates on Earth.
export const SIZE=42, EXIT={x:0,z:-34}, START={x:0,z:31};
export const COMPANION_RECOVERY_RANGE=3, COMPANION_RECOVERY_TARGET=40;
export const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export function rng(seed){let s=seed>>>0;return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}}
export function normalize(x,z){const d=Math.hypot(x,z);return d>1e-7?{x:x/d,z:z/d}:{x:0,z:0}}
export function createRun(ep,mode='ally',difficulty='runner'){
 const r=rng(ep.id*231+137), n=ep.mode==='rescue'||ep.mode==='collect'?ep.count:ep.mode==='escort'?1:0;
 const objectivePositions=Array.from({length:n},(_,i)=>({id:'o'+i,x:(i%2?1:-1)*(9+7*(Math.floor(i/2)%3)),z:14-i*7.4,kind:ep.mode==='collect'?'data':'civilian',state:'waiting'}));
 const state={episode:ep,mode:mode==='don'?'don':'ally',difficulty,status:'playing',time:0,score:0,kills:0,progress:0,extraction:false,shots:[],enemyShots:[],events:[],objects:objectivePositions,obstacles:[],shield:100,shieldActive:0,fireCd:0,companionCd:0,spawnCd:6,damageCd:0,lastCaption:'',player:{...START,hp:100,heading:Math.PI},ally:{x:3,z:33,hp:100,heading:Math.PI,reviveProgress:0},beacon:{x:0,z:4,hp:100},drones:[],rng:r,serial:0,boss:null};
 if(ep.mode==='boss'){state.boss={id:'boss',x:0,z:-16,hp:270,maxHp:270,cool:2,phase:1}}
 for(let i=0;i<ep.drones;i++)addDrone(state,false);
 return state;
}
export function addDrone(s,edge=true){const a=s.rng()*Math.PI*2,d=edge?SIZE-3:15+s.rng()*20;let x=Math.cos(a)*d,z=Math.sin(a)*d-7;x=clamp(x,-SIZE+3,SIZE-3);z=clamp(z,-SIZE+3,18);const hp=s.difficulty==='recruit'?34:s.difficulty==='killa'?58:43;const drone={id:'d'+s.serial++,x,z,hp,maxHp:hp,cool:1+s.rng()*2,kind:'drone',heading:0};s.drones.push(drone);return drone}
export function isBlocked(s,x,z,r=.7){return s.obstacles.some(o=>Math.abs(x-o.x)<o.w/2+r&&Math.abs(z-o.z)<o.d/2+r)}
function move(s,p,dx,dz,r=.7){const nx=clamp(p.x+dx,-SIZE+1,SIZE-1),nz=clamp(p.z+dz,-SIZE+1,SIZE-1);if(!isBlocked(s,nx,p.z,r))p.x=nx;if(!isBlocked(s,p.x,nz,r))p.z=nz;if(Math.hypot(dx,dz)>.001)p.heading=Math.atan2(dx,dz)}
// Existing multi-survivor rescue objectives use individual trailing slots when
// close to the player and at least two are following. Far-away followers,
// constrained slots and evacuation
// retain the original direct-follow behavior; the single escort is unchanged.
function followSurvivor(s,o,dt){
 const d=distance(o,s.player);
 const index=s.objects.indexOf(o),count=s.objects.length;
 if(s.episode.mode==='rescue'&&count>1&&s.objects.filter(p=>p.state==='following').length>1&&d<=4.2&&distance(s.player,EXIT)>=7){
  const angle=s.player.heading+Math.PI+(-Math.PI*.39+Math.PI*.78*index/(count-1));
  const target={x:s.player.x+2.45*Math.sin(angle),z:s.player.z+2.45*Math.cos(angle)};
  // Never aim for a slot outside the arena or inside existing solid geometry.
  if(Math.abs(target.x)<=SIZE-1&&Math.abs(target.z)<=SIZE-1&&!isBlocked(s,target.x,target.z,.45)){
   const gap=distance(o,target);
   if(gap>.02){const v=normalize(target.x-o.x,target.z-o.z),stride=Math.min(8*dt,gap);move(s,o,v.x*stride,v.z*stride,.45)}
   return;
  }
 }
 if(d>2.1){const v=normalize(s.player.x-o.x,s.player.z-o.z);move(s,o,v.x*8*dt,v.z*8*dt,.45)}
}
function nearEnemy(s,p){let best=null,d=Infinity;for(const e of [...s.drones,...(s.boss&&s.boss.hp>0?[s.boss]:[])]){if(e.hp<=0)continue;let z=distance(e,p);if(z<d){best=e;d=z}}return best}
function shot(s,from,target,by='player'){if(!target)return false;const v=normalize(target.x-from.x,target.z-from.z);if(!v.x&&!v.z)return false;s.shots.push({x:from.x,z:from.z,vx:v.x*33,vz:v.z*33,life:1.6,by,damage:by==='ally'?15:27});return true}
function enemyFire(s,e,target){const v=normalize(target.x-e.x,target.z-e.z);s.enemyShots.push({x:e.x,z:e.z,vx:v.x*14,vz:v.z*14,life:3,damage:e===s.boss?12:6,target:target===s.ally?'ally':target===s.beacon?'beacon':'player'});}
export function interact(s){if(s.status!=='playing')return false;let choices=s.objects.filter(o=>o.state==='waiting'&&distance(o,s.player)<4).sort((a,b)=>distance(a,s.player)-distance(b,s.player));if(!choices.length)return false;let o=choices[0];if(o.kind==='data'){o.state='secured';s.progress++;s.score+=150;s.events.push('Data module secured.')}else{o.state='following';s.events.push('Survivor located. Lead them to the blue evacuation zone.')}return true}
export function triggerShield(s){if(s.status==='playing'&&s.shield>=30){s.shield-=30;s.shieldActive=4;s.events.push('Protective field active.');return true}return false}
function fail(s,msg){if(s.status==='playing'){s.status='failed';s.events.push(msg)}}
function finish(s){if(s.status==='playing'){s.status='complete';s.score+=500;s.events.push('Mission complete.')}}
export function step(s,dt,input={}){
 if(s.status!=='playing')return s;dt=clamp(dt,0,.08);s.time+=dt;s.fireCd-=dt;s.companionCd-=dt;s.spawnCd-=dt;s.damageCd-=dt;s.shieldActive=Math.max(0,s.shieldActive-dt);s.shield=Math.min(100,s.shield+dt*(s.shieldActive?0:5));
 const dir=normalize(input.x||0,input.z||0); const speed=10;move(s,s.player,dir.x*speed*dt,dir.z*speed*dt);
 if(input.fire&&s.fireCd<=0){let target=input.aim||nearEnemy(s,s.player);if(shot(s,s.player,target))s.fireCd=.22}
 // Companion is an autonomous fictional squadmate: follows, engages machines, shields and revives.
 const allyTarget=nearEnemy(s,s.ally), toPlayer=distance(s.ally,s.player);
 if(s.ally.hp>0){
  s.ally.reviveProgress=0;
  if(toPlayer>3){
   const a=normalize(s.player.x-s.ally.x,s.player.z-s.ally.z);
   // Match sustained player travel without abandoning the ordinary 3-unit
   // conversational spacing. Smoothly increase pace as separation grows;
   // cap the actual stride so a stopped player is approached, not overshot.
   const followSpeed=8.5+Math.min(3.5,(toPlayer-3)*1.4);
   const stride=Math.min(followSpeed*dt,toPlayer-2.95);
   move(s,s.ally,a.x*stride,a.z*stride);
  }
  if(s.companionCd<=0&&allyTarget&&distance(s.ally,allyTarget)<32){shot(s,s.ally,allyTarget,'ally');s.companionCd=.65}
 }
 else if(toPlayer<COMPANION_RECOVERY_RANGE){
  // Keep the companion incapacitated while recovery accumulates. A positive
  // partial HP value previously re-enabled the active branch after one frame.
  s.ally.reviveProgress=Math.min(COMPANION_RECOVERY_TARGET,(s.ally.reviveProgress??0)+dt*11);
  if(s.ally.reviveProgress>=COMPANION_RECOVERY_TARGET){s.ally.hp=COMPANION_RECOVERY_TARGET;s.ally.reviveProgress=0;s.events.push('Companion recovered.')}
 }
 for(const o of s.objects){if(o.state==='following'){followSurvivor(s,o,dt);if(distance(o,EXIT)<5){o.state='secured';s.progress++;s.score+=250;s.events.push('Survivor safe.')}}}
 for(const d of s.drones){if(d.hp<=0)continue;let target=s.episode.mode==='defend'&&s.rng()<.7?s.beacon:s.ally.hp>0&&distance(d,s.ally)<distance(d,s.player)?s.ally:s.player;const v=normalize(target.x-d.x,target.z-d.z),dd=distance(d,target);if(dd>8)move(s,d,v.x*4.1*dt,v.z*4.1*dt,.5);d.heading=Math.atan2(v.x,v.z);d.cool-=dt;if(d.cool<=0&&dd<27){enemyFire(s,d,target);d.cool=2+s.rng()*1.5}}
 if(s.boss?.hp>0){const b=s.boss;b.phase=b.hp<135?2:1;b.cool-=dt;let v=normalize(s.player.x-b.x,s.player.z-b.z);if(distance(b,s.player)>12)move(s,b,v.x*2.4*dt,v.z*2.4*dt,1.7);if(b.cool<=0){enemyFire(s,b,s.player);b.cool=b.phase===2?1.25:2.15;if(b.phase===2&&s.drones.filter(x=>x.hp>0).length<5)addDrone(s,true)}}
 for(const p of s.shots){p.x+=p.vx*dt;p.z+=p.vz*dt;p.life-=dt;if(isBlocked(s,p.x,p.z,.1))p.life=0; if(p.life<=0)continue;const enemy=[...s.drones,...(s.boss&&s.boss.hp>0?[s.boss]:[])].find(e=>e.hp>0&&distance(p,e)<(e===s.boss?2.4:1.45));if(enemy){enemy.hp=Math.max(0,enemy.hp-p.damage);p.life=0;if(enemy.hp===0){s.kills++;s.score+=enemy===s.boss?1000:90;if(enemy===s.boss)s.events.push('The Dominion automaton is disabled. Reach extraction.')}}}
 for(const p of s.enemyShots){p.x+=p.vx*dt;p.z+=p.vz*dt;p.life-=dt;if(isBlocked(s,p.x,p.z,.1))p.life=0;if(p.life<=0)continue;const target=p.target==='ally'?s.ally:p.target==='beacon'?s.beacon:s.player;if(distance(p,target)<1.25){p.life=0;if(target===s.player&&s.shieldActive>0)continue;const mult=s.difficulty==='recruit'?.45:s.difficulty==='killa'?1:.7;target.hp=Math.max(0,target.hp-p.damage*mult);if(target===s.player&&s.damageCd<=0){s.damageCd=1;s.events.push('Stay near your partner. Use your protective field.')}}}
 s.shots=s.shots.filter(p=>p.life>0);s.enemyShots=s.enemyShots.filter(p=>p.life>0);
 if(s.spawnCd<=0&&s.drones.filter(x=>x.hp>0).length<Math.min(13,s.episode.drones+1)){addDrone(s,true);s.spawnCd=7}
 if(s.episode.mode==='defend'){if(distance(s.player,s.beacon)<11||distance(s.ally,s.beacon)<11)s.progress=Math.min(s.episode.count,s.progress+dt);if(s.beacon.hp<=0)fail(s,'The beacon has failed. Try again.');if(s.progress>=s.episode.count)finish(s)}
 else if(s.episode.mode==='boss'){s.progress=s.boss.maxHp-s.boss.hp;s.extraction=s.boss.hp<=0;if(s.extraction&&distance(s.player,EXIT)<5)finish(s)}
 else{s.extraction=s.progress>=s.episode.count;if(s.extraction&&distance(s.player,EXIT)<5)finish(s)}
 if(s.player.hp<=0)fail(s,'You are down. Replay this episode.');return s;
}
export function progressOf(s){return s.episode.mode==='boss'?s.progress/s.boss.maxHp:s.progress/s.episode.count}
export function goalOf(s){if(s.extraction)return 'Reach the blue evacuation zone';if(s.episode.mode==='defend')return 'Protect beacon · '+Math.floor(s.progress)+' / '+s.episode.count+' s';if(s.episode.mode==='boss')return 'Disable the Dominion automaton';if(s.episode.mode==='collect')return 'Recover data modules · '+s.progress+'/'+s.episode.count;return 'Evacuate survivors · '+s.progress+'/'+s.episode.count}
export function getSave(storage){try{const s=JSON.parse(storage.getItem('bb-the-don-v1')||'{}');return{mode:s.mode==='don'?'don':'ally',completed:Array.isArray(s.completed)?s.completed.filter(x=>Number.isInteger(x)&&x>=1&&x<=9):[],best:s.best&&typeof s.best==='object'?s.best:{},narration:s.narration!==false}}catch{return {mode:'ally',completed:[],best:{},narration:true}}}
export function putSave(storage,s){try{storage.setItem('bb-the-don-v1',JSON.stringify(s));return true}catch{return false}}
