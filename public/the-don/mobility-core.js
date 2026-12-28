// Original arcade mobility: abstract game units only, detached from real-world flight, weapons and navigation procedures.
const craft=(id,name,kind,style,speed,handling,paint,station='cockpit')=>Object.freeze({id,name,kind,style,speed,handling,paint,station});
export const FLEET=Object.freeze([
 craft('zephyr','Zephyr Escort Jet','air','jet',42,1.15,0x6e9bad),
 craft('aster','Aster Vanguard Fighter','air','jet',49,1,0x9a8775),
 craft('solstice','Solstice Dart Fighter','air','delta',52,.95,0x83a5c1),
 craft('wren','Wren Lift Helicopter','air','rotor',31,1.3,0x7cb09a),
 craft('orchid','Orchid Lift Helicopter','air','tandem',28,1.1,0x9b8ab6),
 craft('cloudline','Cloudline Airlift','air','cargo',36,.8,0xa8b4b0),
 craft('kite','Kite Surveyor UAV','air','delta',36,1.25,0x9baf91,'remote station'),
 craft('petal','Petal Wing','personal','wing',31,1.45,0x9fcca4,'open flight deck'),
 craft('spark','Spark Flight Bike','personal','bike',36,1.35,0xd8a95a,'open flight deck'),
 craft('veil','Veil Cloud Glider','personal','glider',29,1.6,0x738dbd,'open flight deck'),
 craft('humming','Humming Fan Board','personal','board',31,1.7,0x89cabd,'open flight deck'),
 craft('arc','Arc Halo Pod','personal','pod',34,1.3,0xc18aa1),
 craft('mistral','Mistral Twin Lift','personal','twin',30,1.45,0x85b4c7,'open flight deck'),
 craft('lark','Lark Sky Trike','personal','trike',30,1.5,0xe5bb7e,'open flight deck'),
 craft('comet','Comet Jet Sled','personal','sled',38,1.25,0xd1917b,'open flight deck'),
 craft('lumen','Lumen Ring Flyer','personal','ring',32,1.4,0xb7a9e4,'open flight deck'),
 craft('drift','Drift Canopy Flyer','personal','canopy',28,1.55,0x9ed1de,'open flight deck'),
 craft('tideglide','Tideglide Hovercraft','surface','hover',29,1.25,0x729b9b,'bridge'),
 craft('dustkart','Dustline Tactical Kart','land','kart',30,1.6,0x8e9472,'driver station'),
 craft('shieldkart','Shieldrunner Tactical Kart','land','kart',27,1.3,0x9d886e,'driver station'),
 craft('deepwatch','Deepwatch Explorer Submarine','sub','sub',24,1.1,0x496b80,'submarine control room'),
 // Fictional relief fleet: distinctive silhouettes and arcade handling, not real vehicle specs.
 craft('cairn','Cairn 6 Armored Transport','ground','armored',26,1.15,0x82958a,'driver station'),
 craft('bastion','Bastion Relief Carrier','ground','carrier',22,.95,0x8f9680,'driver station'),
 craft('apricot','Apricot Mobile Clinic','ground','clinic',27,1.25,0xe9dfcc,'driver station'),
 craft('stoneback','Stoneback Engineering Rover','ground','engineering',23,1.05,0xc4a16c,'driver station'),
 craft('mosaic','Mosaic Survey Crawler','ground','crawler',25,1.5,0x92b4b0,'remote station'),
 craft('silt','Silt Rescue Skiff','surface','skiff',31,1.45,0xd5a57d,'open bridge'),
 craft('puffer','Puffer Survey Catamaran','surface','catamaran',27,1.3,0x9abdc4,'remote station'),
 craft('albatross','Albatross Relief Ship','surface','reliefship',21,.85,0xe0ddd0,'bridge'),
 craft('bluehaven','Bluehaven Offshore Support','surface','offshore',24,1.05,0x527e88,'bridge'),
 craft('roadrunner','Roadrunner Survey Rover','ground','observation',30,1.48,0x9b8061,'driver station'),
 craft('breakwater','Breakwater Harbor Relief','surface','harbor-relief',23,1.2,0x546b82,'bridge'),
 craft('tideway','Tideway Shoreline Carrier','surface','shoreline-carrier',25,1.15,0x648b91,'bridge')
]);
export const CAVES=Object.freeze(Array.from({length:9},(_,i)=>Object.freeze({id:i+1,name:['Ember Vault','Cedar Hollow','Silver Atrium','Echo Nexus','Amber Grotto','Jade Hall','Meridian Cavern','Lantern Citadel','Garden Core'][i],color:[0x94694d,0x617b60,0x7a8796,0x6e7399,0xa78c58,0x537f75,0x8d7694,0x9a7458,0x61918b][i]})));
export const fleetFor=id=>FLEET.find(v=>v.id===id)||FLEET[0];
// Vehicle handoffs carry an explicit, validated role and chapter. A stale
// shared browser preference must not change an already selected campaign role.
const contextRole=role=>role==='don'?'don':'ally';
const contextEpisode=value=>{
 const chapter=Number(value);
 return Number.isInteger(chapter)&&chapter>=1&&chapter<=CAVES.length?chapter:1;
};
export function mobilityOperationHref({vehicle=null,role='ally',episode=1,embedded=false}={}){
 if(vehicle!==null&&!FLEET.some(c=>c.id===vehicle&&(!embedded||c.kind==='land')))return null;
 const params=new URLSearchParams();
 if(vehicle!==null)params.set('vehicle',vehicle);
 params.set('role',contextRole(role));
 params.set('episode',String(contextEpisode(episode)));
 if(embedded)params.set('embedded','1');
 return './mobility.html?'+params;
}
// The caller determines whether the document is actually embedded; the URL
// alone must not switch a standalone operation into a restricted cave menu.
export function resolveMobilityEntry(query,{embedded=false,savedRole='ally'}={}){
 const requested=query.get('vehicle'),role=query.get('role');
 const vehicle=FLEET.find(c=>c.id===requested&&(!embedded||c.kind==='land'));
 return {vehicle:vehicle?.id??(embedded?'dustkart':'zephyr'),
  role:['ally','don'].includes(role)?role:contextRole(savedRole),
  episode:contextEpisode(query.get('episode'))};
}
const relief=Object.freeze({
 cairn:['Escort signal','Protected relief transport with animated six-wheel running gear.','Escort check-ins'],
 bastion:['Supply relay','Heavy relief carrier with a modular cargo deck.','Supply deliveries'],
 apricot:['Aid beacon','Mobile clinic with a visible relief cabin.','Aid rendezvous'],
 stoneback:['Work light pulse','Engineering rover with an articulated inspection boom.','Inspection relays'],
 mosaic:['Survey signal','Remote survey crawler with an animated optical head.','Survey reports'],
 silt:['Rescue beacon','Open-deck rescue skiff with a visible rescue float.','Rescue check-ins'],
 puffer:['Survey signal','Remote twin-hull environmental survey craft.','Water surveys'],
 albatross:['Supply relay','Large fictional relief ship with a medical and cargo deck.','Supply deliveries'],
 bluehaven:['Support signal','Original offshore relief vessel with a forward bridge, aft work deck and rotating survey pennant.','Offshore check-ins'],
 roadrunner:['Survey signal','Open-frame environmental observation rover with original animated running gear and survey emblem.','Environment reports'],
 breakwater:['Harbor lantern','Wide-deck fictional harbor relief vessel with two cargo bays and a sweeping ceremonial lantern.','Harbor check-ins'],
 tideway:['Shoreline beacon','Original amphibious-design relief carrier configured for the fictional surface-water course only; no land/water transitions.','Shoreline relief relays']
});
for(const info of Object.values(relief))Object.freeze(info);
export const reliefInfo=id=>Object.hasOwn(relief,id)?relief[id]:null;
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const safe=(n)=>Number.isFinite(n)?n:0;
export function createMobility(id,role='ally',episode=1){
 const craft=fleetFor(id),cave=craft.kind==='land',sub=craft.kind==='sub',surface=craft.kind==='surface';
 const ground=craft.kind==='ground';
 const y=cave?2:sub?-30:ground ? .10 : surface ? (reliefInfo(craft.id) ? .20 : 3):65;
 const caveId=clamp(Math.floor(safe(episode)||1),1,9);
 const gates=Array.from({length:5},(_,i)=>({x:[0,18,-15,12,0][i],y:y+(cave||surface||ground?0:[0,5,-5,6,0][i]),z:-(i+1)*100,r:cave||ground?15:surface?17:22}));
 return {craft,role:role==='don'?'don':'ally',episode:caveId,cave:cave?CAVES[caveId-1]:null,player:{x:0,y,z:0},wing:{x:-12,y:y+(!cave&&!sub&&!surface&&!ground?2:0),z:-25},speed:craft.speed*.75,throttle:.55,bank:0,pitch:0,time:0,status:'ready',view:'station',gates,gate:0,cleared:0,missed:0,checkpoints:[],energy:100,auxCooldown:0,auxTime:0,auxUses:0,auxMode:'primary',lights:true,support:reliefInfo(craft.id)?{marked:-1,completed:0,held:false}:null};
}
export function begin(s){if(s.status==='ready')s.status='playing';return s;}
export function toggleMobilityPause(s){if(s.status==='playing')s.status='paused';else if(s.status==='paused')s.status='playing';return s;}
// The auxiliary availability contract is shared by all input paths and the HUD.
// Quantities refer only to the fictional arcade reserve and simulation clock.
const AUX_COST=10, AUX_COOLDOWN=2, RESERVE_RECOVERY=3;
export function auxiliaryAvailability(s){
 if(s?.status!=='playing')return {available:false,code:s?.status==='paused'?'paused':'inactive',seconds:0};
 const cooldown=Math.max(0,s.auxCooldown),reserveWait=Math.max(0,(AUX_COST-s.energy)/RESERVE_RECOVERY);
 if(cooldown>0||reserveWait>0)return {available:false,code:reserveWait>cooldown?'reserve':'cooldown',seconds:Math.ceil(Math.max(cooldown,reserveWait))};
 return {available:true,code:'ready',seconds:0};
}
// A support checkpoint is purely an abstract course-game interaction, not a rescue procedure.
export function supportStatus(s){
 if(!s.support)return null;
 const g=s.gates[s.gate],base={completed:s.support.completed,total:s.gates.length,label:reliefInfo(s.craft.id)[2]};
 if(!g)return {...base,phase:'complete'};
 if(s.status!=='playing')return {...base,phase:s.status==='paused'?'paused':'inactive'};
 if(s.support.marked===s.gate)return {...base,phase:'marked'};
 const distance=s.player.z-g.z;
 if(distance<0||distance>24)return {...base,phase:'approach'};
 if(Math.hypot(s.player.x-g.x,s.player.y-g.y)>g.r)return {...base,phase:'align'};
 if(!auxiliaryAvailability(s).available)return {...base,phase:'recharge'};
 return {...base,phase:'ready'};
}
export function useAux(s,mode='primary'){
 if(!auxiliaryAvailability(s).available)return false;
 if(s.support&&supportStatus(s).phase==='ready')s.support.marked=s.gate;
 s.energy-=AUX_COST;s.auxCooldown=AUX_COOLDOWN;s.auxTime=.8;s.auxUses++;s.auxMode=s.craft.kind==='sub'&&mode==='rescue'?'rescue':'primary';return true;
}
// Read-only guidance for the fictional checkpoint rings. The same radial
// tolerance is used by actual course clearance; the scope is not navigation data.
export function checkpointGuidance(s){
 const g=s.gates[s.gate];if(!g)return null;
 const dx=g.x-s.player.x,dy=g.y-s.player.y;
 const radialError=Math.hypot(dx,dy),radius=radialError/g.r,scale=radius>1.35?1.35/radius:1;
 const vertical=s.craft.kind==='sub'||s.craft.kind==='air'||s.craft.kind==='personal';
 const horizontalCue=Math.round(Math.abs(dx))? (dx>0?'Right ':'Left ')+Math.round(Math.abs(dx)):'';
 const verticalCue=vertical&&Math.round(Math.abs(dy))? (dy>0?(s.craft.kind==='sub'?'Ascend ':'Climb '):(s.craft.kind==='sub'?'Dive ':'Descend '))+Math.round(Math.abs(dy)):'';
 const aligned=radialError<=g.r,corrections=[horizontalCue,verticalCue].filter(Boolean);
 // Fit a target 1.35 radii from center into the square without changing bearing.
 const pct=n=>Math.round(n*10)/10;
 return {aligned,rangeLabel:'Ring '+(s.gate+1)+' / '+s.gates.length+' · '+Math.max(0,Math.round(s.player.z-g.z))+' units',
  alignmentLabel:(aligned?'Inside radius':'Outside radius')+(corrections.length?' · '+corrections.join(' · '):' · Centered'),
  markerX:pct(50+dx/g.r*scale*30),markerY:pct(50-dy/g.r*scale*30)};
}
export const auxiliaryName=s=>reliefInfo(s.craft.id)?.[0]??(s.craft.kind==='sub'?'Survey pulse':s.craft.kind==='land'?'Fictional rapid pulse':s.craft.kind==='surface'?'Rescue beacon':'Signal beacon');
export function auxiliaryControl(s,mode='primary'){
 const name=s.craft.kind==='sub'&&mode==='rescue'?'Rescue beacon':auxiliaryName(s);
 const {available,code,seconds}=auxiliaryAvailability(s);
 const suffix={ready:'',cooldown:' · '+seconds+'s',reserve:' · Reserve '+seconds+'s',paused:' · Paused',inactive:''}[code];
 const reason={ready:'',cooldown:'Auxiliary recharging.',reserve:'System reserve below '+AUX_COST+' units.',paused:'Resume the operation to activate.',inactive:'Operation is not active.'}[code];
 return {label:name+suffix,disabled:!available,reason};
}
export function stepMobility(s,dt,input={}){
 if(s.status!=='playing')return s;
 dt=clamp(safe(dt),0,.06);if(!dt)return s;
 const {craft,player:p}=s,air=craft.kind==='air'||craft.kind==='personal',sub=craft.kind==='sub';
 const dx=clamp(safe(input.x),-1,1),dy=clamp(safe(input.y),-1,1),power=clamp(safe(input.power),-1,1);
 // Relief controls are discrete edges. Resolve the sampled press against the
 // same pre-step state as the gamepad and the on-screen auxiliary button.
 if(s.support){
  if(input.aux&&!s.support.held)useAux(s);
  s.support.held=Boolean(input.aux);
 }
 s.time+=dt;s.throttle=clamp(s.throttle+power*dt*.65,.15,1);
 s.speed+=(craft.speed*(.45+.55*s.throttle)-s.speed)*Math.min(1,3*dt);
 s.bank+=((-dx*.26)-s.bank)*Math.min(1,5*dt);
 s.pitch+=((air||sub?dy*.18:0)-s.pitch)*Math.min(1,5*dt);
 const oldX=p.x,oldY=p.y,oldZ=p.z;
 p.x=clamp(p.x+dx*22*craft.handling*dt,-72,72);
 if(air)p.y=clamp(p.y+dy*17*craft.handling*dt,23,115);
 if(sub)p.y=clamp(p.y+dy*10*craft.handling*dt,-58,-12);
 p.z-=s.speed*dt;
 const wanted={x:p.x-12,y:p.y+(air?2:0),z:p.z-25};
 for(const k of ['x','y','z'])s.wing[k]+=(wanted[k]-s.wing[k])*Math.min(1,3*dt);
 s.auxCooldown=Math.max(0,s.auxCooldown-dt);s.auxTime=Math.max(0,s.auxTime-dt);s.energy=Math.min(100,s.energy+dt*RESERVE_RECOVERY);
 if(!s.support&&input.aux)useAux(s);
 while(s.gate<s.gates.length&&p.z<=s.gates[s.gate].z){
  const g=s.gates[s.gate],crossed=oldZ>=g.z;
  // Evaluate the actual game-space ring crossing, not the end of the frame.
  // A player can steer across the radius after passing the ring plane.
  const fraction=crossed&&oldZ!==p.z?clamp((oldZ-g.z)/(oldZ-p.z),0,1):0;
  const crossX=oldX+(p.x-oldX)*fraction,crossY=oldY+(p.y-oldY)*fraction;
  const cleared=crossed&&Math.hypot(crossX-g.x,crossY-g.y)<=g.r;
  const marked=s.support?.marked===s.gate;
  if(cleared){
   s.cleared++;
   if(marked)s.support.completed++;
  }else s.missed++;
  // Record the already-decided arcade outcome once, in course order. No second scoring pass.
  s.checkpoints.push({ring:s.gate+1,outcome:cleared?'cleared':crossed?'outside-radius':'skipped',
   support:s.support?(marked?(cleared?'completed':'signal-lost'):cleared?'no-signal':'not-completed'):null});
  s.gate++;
 }
 if(s.gate===s.gates.length){s.status='complete';}
 return s;
}
// Session-only debrief. Return fresh rows and readable text; never change or persist the score.
export function mobilityDebrief(s){
 const elapsed=Math.floor(s.time),minutes=Math.floor(elapsed/60),seconds=String(elapsed%60).padStart(2,'0');
 const outcomes={cleared:'Cleared','outside-radius':'Missed · outside radius',skipped:'Missed · ring skipped'};
 const support={completed:'Support credited','signal-lost':'Signal lost with missed ring','no-signal':'Support signal not marked','not-completed':'No support credit'};
 return {elapsed:minutes+':'+seconds,rows:s.checkpoints.map(r=>({ring:r.ring,cleared:r.outcome==='cleared',result:outcomes[r.outcome],support:r.support?support[r.support]:null}))};
}
// Replay only a completed arcade course. Rebuild the complete simulation state;
// retain just one previous attempt's summary, with no new persistent history.
export function replayMobility(s){
 if(s?.status!=='complete')return null;
 const previous={cleared:s.cleared,total:s.gates.length,supported:s.support?.completed??null};
 return {state:createMobility(s.craft.id,s.role,s.episode),previous};
}
export function previousAttemptLabel(previous){
 if(!previous)return '';
 return 'Previous attempt: '+previous.cleared+'/'+previous.total+' rings'+(previous.supported===null?'':' · '+previous.supported+'/'+previous.total+' support');
}
export const partnerName=s=>s.role==='ally'?'THE DON':'COALITION PARTNER';
export function mobilitySnapshot(s){return {id:s.craft.id,kind:s.craft.kind,station:s.craft.station,role:s.role,partner:partnerName(s),episode:s.episode,cave:s.cave?.name??null,status:s.status,view:s.view,player:{...s.player},wing:{...s.wing},speed:s.speed,throttle:s.throttle,gate:s.gate,cleared:s.cleared,missed:s.missed,checkpoints:s.checkpoints.map(row=>({...row})),energy:s.energy,auxUses:s.auxUses,auxMode:s.auxMode,lights:s.lights,support:supportStatus(s)}}

