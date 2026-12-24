import {activeGroup} from './action-group.js';
import {gardenStats,readGarden,updateGarden} from './garden-profile.js';
export const STATIONS=Object.freeze([
 {id:'globe',name:'The Living Garden',x:0,z:0,desc:'Explore the headquarters and watch the abstract mission globe.'},
 {id:'mess',name:'The Orchard Mess',x:-18,z:18,desc:'Share a meal at a table with the fictional Don.',color:0xe2b887},
 {id:'entertainment',name:'Blueback Cinema Tent',x:18,z:18,desc:'Read the rolling fictional bulletin or play a permitted nonmusical video.',color:0xb29be1},
 {id:'hangar',name:'Cloudline Hangar',x:-24,z:-3,desc:'Choose aircraft, personal flying machines and land vehicles.',href:'./mobility.html',color:0x8ab8c9},
 {id:'marine',name:'Deepwatch Dock',x:24,z:-3,desc:'Dive into the underwater exploration operation.',href:'./mobility.html?vehicle=deepwatch',color:0x65b9d0},
 {id:'clinic',name:'Lifeline Clinic',x:-20,z:-23,desc:'Review residents brought to safety and rest your team.',color:0x9be1c6},
 {id:'workshop',name:'Cipher Workshop',x:0,z:-28,desc:'Solve an original pattern puzzle and record a commendation.',color:0xe4cb8e},
 {id:'skyshield',name:'Skyshield Command',x:20,z:-23,desc:'Join the persistent action group in a ground or drone-pilot side operation.',href:'./skyshield.html',color:0xe5a17c},
 {id:'conservatory',name:'Remembrance Garden',x:-33,z:12,desc:'A place to reflect on relief accomplishments.',color:0x97c99a},
 {id:'archive',name:'Campaign Archive',x:33,z:12,desc:'Review progress and return to the nine original episodes.',href:'./index.html',color:0xbcbaa5},
 {id:'transit',name:'Expedition Portal',x:0,z:29,desc:'Return to the fleet and explore nine cave operations centers.',href:'./mobility.html?vehicle=dustkart',color:0x99d6c1}
]);
export const MENU=Object.freeze([
 {id:'harvest',name:'Garden Harvest Bowl',description:'Roasted grains, greens and colorful vegetables',morale:7,color:0x9dc16e},
 {id:'roast',name:'Coalition Roast Dinner',description:'Roasted chicken, potatoes and herbs',morale:10,color:0xc28c57},
 {id:'pasta',name:'Orchard Pasta',description:'Tomato sauce, basil and warm bread',morale:8,color:0xe6a462},
 {id:'fruit',name:'Fruit & Yogurt',description:'Fresh fruit and yogurt',morale:5,color:0xb896cf}
]);
const cap=(v,a,b)=>Math.max(a,Math.min(b,v));
export function createGarden(role='ally',seconds=0){return {role:role==='don'?'don':'ally',player:{x:0,z:10,heading:0},partner:{x:2,z:11},people:activeGroup(seconds,24).map((m,i)=>({...m,x:Math.sin(i*2.4)*27,z:Math.cos(i*2.4)*24,phase:i*2.4})),time:0,station:null,seated:false,meal:null,mealTimer:0}}
export function stepGarden(s,dt,input={}){
 dt=cap(Number.isFinite(dt)?dt:0,0,.06);s.time+=dt;
 if(!s.station){const x=cap(Number(input.x)||0,-1,1),z=cap(Number(input.z)||0,-1,1),l=Math.max(1,Math.hypot(x,z));s.player.x=cap(s.player.x+x/l*10*dt,-38,38);s.player.z=cap(s.player.z+z/l*10*dt,-35,35);if(x||z)s.player.heading=Math.atan2(x,z);const dx=s.player.x+1.8-s.partner.x,dz=s.player.z+1.5-s.partner.z,d=Math.hypot(dx,dz);if(d>2){s.partner.x+=dx/d*8*dt;s.partner.z+=dz/d*8*dt}}
 for(const p of s.people){const a=s.time*.045+p.phase;p.x=Math.sin(a)*27;p.z=Math.cos(a*1.12)*24}
 if(s.mealTimer>0)s.mealTimer=Math.max(0,s.mealTimer-dt);
 return s;
}
export const nearestStation=s=>STATIONS.reduce((a,b)=>Math.hypot(s.player.x-a.x,s.player.z-a.z)<Math.hypot(s.player.x-b.x,s.player.z-b.z)?a:b);
export function enterStation(s,id){const a=STATIONS.find(x=>x.id===id);if(!a||Math.hypot(s.player.x-a.x,s.player.z-a.z)>5.4)return false;s.station=id;s.seated=id==='mess';if(s.seated){s.player.x=a.x-1.6;s.player.z=a.z;s.partner.x=a.x+1.6;s.partner.z=a.z;s.player.heading=Math.PI/2}return true}
export function leaveStation(s){s.station=null;s.seated=false;s.mealTimer=0}
export function eatMeal(s,storage,id){
 const m=MENU.find(x=>x.id===id);if(!m||s.station!=='mess'||s.mealTimer>0)return null;
 s.meal=id;s.mealTimer=2.2;
 return updateGarden(storage,p=>{p.meals++;p.morale=Math.min(100,p.morale+m.morale);p.lastMeal=id});
}
const topics=['mission','team','future','meal'];
export const TOPICS=Object.freeze(topics);
export function tableConversation(topic,profile,completed=0,role='ally'){
 const st=gardenStats(profile),speaker=role==='don'?'Coalition partner':'The fictional Don';
 const lines={
 mission: completed>0?'We have completed '+completed+' campaign chapter'+(completed===1?'':'s')+'. Let’s remember the people behind the numbers.':'Our first responsibility is bringing people home. The next mission can wait until we finish this meal.',
 team:st.rescued+st.protected>0?'The Garden records '+(st.rescued+st.protected)+' protected residents across our operations. That’s the work worth remembering.':'A good team looks after one another. Every person in the Garden deserves respect.',
 future:'The Garden is for rebuilding. Whether we fly, dive or explore, let us return with something that helps the community.',
 meal:profile.lastMeal?'I see you chose '+MENU.find(m=>m.id===profile.lastMeal)?.name+'. It is good to sit down with the team.':'Let’s order something warm and catch our breath.'
 };
 return {speaker,text:lines[topic]||lines.team};
}
export function youtubeId(value){
 try{const u=new URL(String(value).trim());if(u.protocol!=='https:')return null;const host=u.hostname.toLowerCase();let id=null;
 if(host==='youtu.be')id=u.pathname.split('/')[1];
 if(['youtube.com','www.youtube.com','m.youtube.com'].includes(host)){if(u.pathname==='/watch')id=u.searchParams.get('v');else if(['/live/','/embed/'].some(p=>u.pathname.startsWith(p)))id=u.pathname.split('/')[2]}
 return /^[A-Za-z0-9_-]{11}$/.test(id||'')?id:null}catch{return null}
}
export function bulletins(profile,completed=0){const a=gardenStats(profile);return ['BLUEBACK GARDEN NEWS · Fictional internal bulletin','Campaign chapters completed: '+completed+' / 9','Relief reports: '+(a.rescued+a.protected)+' recorded protected residents','Fleet commendations: '+a.showcase+' vehicles','Action group: 20,000 fictional personnel on rotating duty','Garden stations visited: '+a.visits+' / '+STATIONS.length]}
export function gardenSnapshot(s,storage){return {player:{...s.player},role:s.role,station:s.station,seated:s.seated,meal:s.meal,mealTimer:s.mealTimer,people:s.people.map(p=>({name:p.name,tag:p.tag,x:p.x,z:p.z})),profile:readGarden(storage)}}
